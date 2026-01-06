/**
 * Generate Combined Certificate Command
 *
 * Generates a combined verification certificate when all parties have verified documents.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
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
// CombinedCertificateService unused - kept for future reference
// import { CombinedCertificateService } from '@/infrastructure/services/combined-certificate-service'
import type { CombinedCertificateDTO } from '../dto/combined-verification-dto'

/**
 * Command to generate combined certificate
 */
export class GenerateCombinedCertificateCommand extends BaseCommand<CombinedCertificateDTO> {
  readonly commandType = 'verification.generateCombinedCertificate'

  constructor(
    readonly studentId: string,
    readonly verificationMode: 'requirement_based' | 'quality_based',
    readonly includeMono?: boolean,
    readonly ipedsId?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GenerateCombinedCertificateCommand
 */
export class GenerateCombinedCertificateHandler
  implements ICommandHandler<GenerateCombinedCertificateCommand, CombinedCertificateDTO>
{
  readonly handlesCommand = 'verification.generateCombinedCertificate'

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
    command: GenerateCombinedCertificateCommand
  ): Promise<Result<CombinedCertificateDTO, ApplicationError>> {
    // 1. Validate student ID
    if (!command.studentId || typeof command.studentId !== 'string') {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Student ID is required'
        )
      )
    }

    // 2. Get verification mode
    const verificationMode = VerificationMode.fromString(command.verificationMode)

    // 3. Get or create combined verification
    const verificationResult = await this.verificationService.getOrCreateCombinedVerification(
      command.studentId,
      verificationMode,
      command.ipedsId
    )

    if (Result.isErr(verificationResult)) {
      return Result.fail(verificationResult.error)
    }

    const verification = verificationResult.value

    // 4. Aggregate and update amounts
    const includeMono = command.includeMono ?? true
    const aggregateResult = await this.verificationService.aggregateAndUpdate(
      verification,
      includeMono
    )

    if (Result.isErr(aggregateResult)) {
      return Result.fail(aggregateResult.error)
    }

    // 5. Compare with IPEDS if provided
    if (command.ipedsId) {
      const compareResult = await this.verificationService.compareWithIPEDS(
        verification,
        command.ipedsId
      )

      if (Result.isErr(compareResult)) {
        // Log but don't fail - IPEDS comparison is optional
        console.warn('[GenerateCombinedCertificate] IPEDS comparison failed:', compareResult.error)
      }
    }

    // 6. Check eligibility
    if (!verification.canGenerateCertificate) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Cannot generate certificate: not all parties have verified documents'
        )
      )
    }

    // 7. Generate certificate ID and URL
    const certificateId = `COMB-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`.toUpperCase()
    const certificateUrl = `/certificates/${certificateId}`

    // 8. Generate certificate on aggregate
    const generateResult = verification.generateCertificate(certificateId, certificateUrl)

    if (Result.isErr(generateResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Failed to generate certificate: ${generateResult.error.message}`
        )
      )
    }

    // 9. Save aggregate
    const updateResult = await this.verificationService['combinedVerificationRepository'].update(
      verification
    )

    if (Result.isErr(updateResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          `Failed to save certificate: ${updateResult.error.message}`
        )
      )
    }

    // 10. Generate certificate data (simplified - would need full document details)
    // For now, create a basic certificate DTO
    const certificateData: CombinedCertificateDTO = {
      certificateId,
      student: {
        name: 'Student', // Would get from user profile
        documents: [],
        monoAccounts: [],
        totalCents:
          verification['_studentDocumentsCents'] +
          (verification['_studentMonoIncluded']
            ? verification['_studentMonoBalanceCents']
            : 0),
      },
      sponsors: [],
      combined: {
        totalVerifiedCents: verification.totalVerifiedCents,
        currency: 'NGN',
      },
      ipedsContext: verification['_ipedsComparison']
        ? {
            universityName: verification['_universityName'] || 'Unknown University',
            requiredCOACents: verification['_ipedsComparison'].requiredCOACents,
            sufficiency: verification['_ipedsComparison'].sufficiency,
            gapCents: verification['_ipedsComparison'].gapCents,
            dataSource: 'NCES IPEDS',
            dataYear: 2023, // Would get from IPEDS data
          }
        : undefined,
      verificationMode: verificationMode.value,
      generatedAt: new Date().toISOString(),
      validUntil: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(), // 1 year
    }

    return Result.ok(certificateData)
  }
}
