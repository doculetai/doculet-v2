/**
 * Get Combined Verification Query
 *
 * Retrieves combined verification status for a student.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
// UserId unused - kept for future reference
// import { UserId } from '@/domain/shared/value-objects/user-id'
import { VerificationMode } from '@/domain/verification/value-objects/verification-mode'
import type { ICombinedVerificationRepository } from '@/domain/verification/repositories/combined-verification-repository'
import type { IDocumentRepository } from '@/domain/document/repositories/document-repository'
import type { ISponsorshipRepository } from '@/domain/sponsorship/repositories/sponsorship-repository'
import type { IBankAccountRepository } from '@/domain/banking/repositories/bank-account-repository'
import { CombinedVerificationService } from '../services/combined-verification-service'
import type { CombinedVerificationDTO } from '../dto/combined-verification-dto'

/**
 * Query options
 */
export interface GetCombinedVerificationOptions {
  includeMono?: boolean
  compareWithIPEDS?: boolean
  ipedsId?: string
  verificationMode?: 'requirement_based' | 'quality_based'
}

/**
 * Query to get combined verification for a student
 */
export class GetCombinedVerificationQuery extends BaseQuery<CombinedVerificationDTO> {
  readonly queryType = 'verification.getCombined'

  constructor(
    readonly studentId: string,
    readonly options: GetCombinedVerificationOptions = {},
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetCombinedVerificationQuery
 */
export class GetCombinedVerificationHandler
  implements IQueryHandler<GetCombinedVerificationQuery, CombinedVerificationDTO>
{
  readonly handlesQuery = 'verification.getCombined'

  private verificationService: CombinedVerificationService

  constructor(
    combinedVerificationRepository: ICombinedVerificationRepository,
    documentRepository: IDocumentRepository,
    sponsorshipRepository: ISponsorshipRepository,
    bankAccountRepository: IBankAccountRepository,
    ipedsService?: CombinedVerificationService['ipedsService']
  ) {
    this.verificationService = new CombinedVerificationService(
      combinedVerificationRepository,
      documentRepository,
      sponsorshipRepository,
      bankAccountRepository,
      ipedsService
    )
  }

  async execute(
    query: GetCombinedVerificationQuery
  ): Promise<Result<CombinedVerificationDTO, ApplicationError>> {
    // 1. Validate student ID
    if (!query.studentId || typeof query.studentId !== 'string') {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Student ID is required'
        )
      )
    }

    // 2. Determine verification mode
    const verificationMode = query.options.verificationMode
      ? VerificationMode.fromString(query.options.verificationMode)
      : VerificationMode.QUALITY_BASED

    // 3. Get or create combined verification
    const verificationResult = await this.verificationService.getOrCreateCombinedVerification(
      query.studentId,
      verificationMode,
      query.options.ipedsId
    )

    if (Result.isErr(verificationResult)) {
      return Result.fail(verificationResult.error)
    }

    const verification = verificationResult.value

    // 4. Aggregate and update amounts
    const includeMono = query.options.includeMono ?? true
    const aggregateResult = await this.verificationService.aggregateAndUpdate(
      verification,
      includeMono
    )

    if (Result.isErr(aggregateResult)) {
      return Result.fail(aggregateResult.error)
    }

    // 5. Compare with IPEDS if requested
    if (query.options.compareWithIPEDS && query.options.ipedsId) {
      const compareResult = await this.verificationService.compareWithIPEDS(
        verification,
        query.options.ipedsId
      )

      if (Result.isErr(compareResult)) {
        // Log but don't fail - IPEDS comparison is optional
        console.warn('[GetCombinedVerification] IPEDS comparison failed:', compareResult.error)
      }
    }

    // 6. Reload to get updated state
    const reloadResult = await this.verificationService['combinedVerificationRepository'].findById(
      verification.id
    )

    if (Result.isErr(reloadResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          'Failed to reload combined verification'
        )
      )
    }

    const updatedVerification = reloadResult.value

    // 7. Map to DTO (simplified - would need to fetch full document details)
    // For now, return a basic DTO
    const dto: CombinedVerificationDTO = {
      id: updatedVerification.id.value,
      studentId: updatedVerification.studentId.value,
      verificationMode: updatedVerification.verificationMode.value,
      status: updatedVerification.status.value,
      universityIpedsId: updatedVerification.universityIpedsId,
      student: {
        documents: [],
        documentsTotalCents: updatedVerification['_studentDocumentsCents'],
        monoAccounts: [],
        monoTotalCents: updatedVerification['_studentMonoBalanceCents'],
        totalCents:
          updatedVerification['_studentDocumentsCents'] +
          (updatedVerification['_studentMonoIncluded']
            ? updatedVerification['_studentMonoBalanceCents']
            : 0),
        tier: updatedVerification['_studentTier'],
        monoIncluded: updatedVerification['_studentMonoIncluded'],
      },
      sponsors: [],
      combined: {
        totalVerifiedCents: updatedVerification.totalVerifiedCents,
        totalCommittedCents: 0,
      },
      canGenerateCertificate: updatedVerification.canGenerateCertificate,
      missingParties: [],
      createdAt: updatedVerification['_audit'].createdAt.toISOString(),
      updatedAt: updatedVerification['_audit'].updatedAt.toISOString(),
    }

    return Result.ok(dto)
  }
}
