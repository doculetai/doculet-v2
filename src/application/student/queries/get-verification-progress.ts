/**
 * Get Verification Progress Query
 *
 * Retrieves detailed verification progress for a student including:
 * - Overall progress percentage
 * - Current and next verification tiers
 * - Individual verification steps with status
 * - Identity, document, bank, and attestation verification details
 * - Trust score information
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { UserId } from '@/domain/shared/value-objects/user-id'
import type { IUserRepository } from '@/domain/user/repositories'
import type { IDocumentRepository } from '@/domain/document/repositories'
import type { IIdentityVerificationRepository } from '@/domain/identity/repositories'
import type { IAttestationRepository } from '@/domain/sponsorship/repositories'
import type { IBankAccountRepository } from '@/domain/banking/repositories'
import type { VerificationProgressDTO } from '../dto'
import { toVerificationProgressDTO } from './mappers'
import type { User } from '@/domain/user/aggregates/user'
import type { Document } from '@/domain/document/aggregates/document'
import type { IdentityVerification } from '@/domain/identity/aggregates/identity-verification'
import type { BankAccount } from '@/domain/banking/aggregates/bank-account'

/**
 * Query to get student verification progress
 */
export class GetVerificationProgressQuery extends BaseQuery<VerificationProgressDTO> {
  readonly queryType = 'student.getVerificationProgress'

  constructor(
    readonly studentId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Repository dependencies for the handler
 */
export interface GetVerificationProgressDependencies {
  userRepository: IUserRepository
  documentRepository: IDocumentRepository
  identityRepository: IIdentityVerificationRepository
  bankAccountRepository: IBankAccountRepository
  attestationRepository: IAttestationRepository
}

/**
 * Handler for GetVerificationProgressQuery
 */
export class GetVerificationProgressHandler
  implements IQueryHandler<GetVerificationProgressQuery, VerificationProgressDTO>
{
  readonly handlesQuery = 'student.getVerificationProgress'

  constructor(private readonly deps: GetVerificationProgressDependencies) {}

  async execute(
    query: GetVerificationProgressQuery
  ): Promise<Result<VerificationProgressDTO, ApplicationError>> {
    // 1. Validate student ID
    const userIdResult = UserId.create(query.studentId)
    if (!Result.isOk(userIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid student ID format'
        )
      )
    }

    const userId = userIdResult.value

    // 2. Find the user
    const userResult = await this.deps.userRepository.findById(userId)
    if (!Result.isOk(userResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          `Student not found: ${query.studentId}`
        )
      )
    }

    const user = userResult.value

    // 3. Verify user is a student
    if (!user.role.isStudent()) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'User is not a student'
        )
      )
    }

    // 4. Fetch all verification data in parallel
    const [documents, identityVerification, bankAccounts, attestations] = await Promise.all([
      this.fetchDocuments(userId),
      this.fetchIdentityVerification(userId),
      this.fetchBankAccounts(userId),
      this.fetchAttestations(userId),
    ])

    // 5. Calculate trust score (simplified - would need dedicated service)
    const trustScore = this.calculateTrustScore({
      user,
      identityVerification,
      documents,
      bankAccounts,
      attestations,
    })

    // 6. Map to DTO
    const dto = toVerificationProgressDTO(user, {
      identityVerification,
      documents,
      bankAccounts: bankAccounts.map((a: { id: string; isVerified: boolean; balanceCents: number }) => ({
        isVerified: a.isVerified,
        balanceCents: a.balanceCents,
      })),
      attestations: attestations.map((a: { id: string; isVerified: boolean; amountCents: number }) => ({
        isVerified: a.isVerified,
        amountCents: a.amountCents,
      })),
      trustScore,
    })

    return Result.ok(dto)
  }

  /**
   * Fetch documents for the student
   */
  private async fetchDocuments(userId: UserId): Promise<Document[]> {
    try {
      const result = await this.deps.documentRepository.findByUserId(userId.value)
      return result.documents
    } catch (error: unknown) {
      console.error('Error fetching documents:', error)
    }
    return []
  }

  /**
   * Fetch identity verification for the student
   */
  private async fetchIdentityVerification(userId: UserId): Promise<IdentityVerification | null> {
    try {
      const result = await this.deps.identityRepository.findByUserId(userId.value)
      if (result) {
        return result
      }
    } catch (error: unknown) {
      console.error('Error fetching identity verification:', error)
    }
    return null
  }

  /**
   * Fetch bank accounts for the student
   */
  private async fetchBankAccounts(userId: UserId): Promise<
    Array<{
      id: string
      isVerified: boolean
      balanceCents: number
    }>
  > {
    try {
      const result = await this.deps.bankAccountRepository.findByUserId(userId.value)
      return result.accounts.map((account: BankAccount) => ({
        id: account.id.value,
        isVerified: account.status.isActive(),
        balanceCents: account.balance?.amountInSmallestUnit ?? 0,
      }))
    } catch (error: unknown) {
      console.error('Error fetching bank accounts:', error)
    }
    return []
  }

  /**
   * Fetch attestations for the student
   * Note: Uses attestation repository with studentId filter via getStats
   */
  private async fetchAttestations(userId: UserId): Promise<
    Array<{
      id: string
      isVerified: boolean
      amountCents: number
    }>
  > {
    try {
      // The attestation repository doesn't have a direct findByStudentId method
      // For now, we return an empty array as attestation fetching requires
      // finding attestations through sponsorships or documents
      // TODO: Add findByStudentId to IAttestationRepository for better querying
      const stats = await this.deps.attestationRepository.getStats(userId.value, 'student')
      // We can only get stats, not actual attestations with amounts
      // Return empty for now - full implementation would need repository update
      if (stats.approved > 0) {
        // Indicate there are verified attestations even without full details
        return [{ id: 'aggregated', isVerified: true, amountCents: 0 }]
      }
    } catch (error: unknown) {
      console.error('Error fetching attestations:', error)
    }
    return []
  }

  /**
   * Calculate trust score based on verification data
   */
  private calculateTrustScore(data: {
    user: User
    identityVerification: IdentityVerification | null
    documents: Document[]
    bankAccounts: Array<{ id: string; isVerified: boolean; balanceCents: number }>
    attestations: Array<{ id: string; isVerified: boolean; amountCents: number }>
  }): number | null {
    let score = 0
    let maxScore = 0

    // Identity score (30 points max)
    maxScore += 30
    if (data.identityVerification?.isComplete) {
      score += 30
    } else if (data.identityVerification?.bvnResult?.verified || data.identityVerification?.ninResult?.verified) {
      score += 15
    }

    // Profile completion (10 points max)
    maxScore += 10
    if (data.user.onboarding.emailVerified) score += 3
    if (data.user.onboarding.profileCompleted) score += 4
    if (data.user.onboarding.phoneVerified) score += 3

    // Document score (30 points max)
    maxScore += 30
    const verifiedDocs = data.documents.filter((d: Document) => d.status.isVerified()).length
    const requiredDocTypes = ['bank_statement', 'proof_of_funds']
    const hasRequiredDocs = requiredDocTypes.every((type: string) =>
      data.documents.some((d: Document) => d.documentType.value === type && d.status.isVerified())
    )
    if (hasRequiredDocs) {
      score += 30
    } else {
      score += Math.min(verifiedDocs * 10, 20)
    }

    // Bank verification score (15 points max)
    maxScore += 15
    const hasVerifiedBank = data.bankAccounts.some((a: { id: string; isVerified: boolean; balanceCents: number }) => a.isVerified)
    if (hasVerifiedBank) {
      score += 15
    } else if (data.bankAccounts.length > 0) {
      score += 5
    }

    // Sponsorship/attestation score (15 points max)
    maxScore += 15
    const hasVerifiedAttestation = data.attestations.some((a: { id: string; isVerified: boolean; amountCents: number }) => a.isVerified)
    if (hasVerifiedAttestation) {
      score += 15
    } else if (data.attestations.length > 0) {
      score += 5
    }

    // Return percentage
    return maxScore > 0 ? Math.round((score / maxScore) * 100) : null
  }
}
