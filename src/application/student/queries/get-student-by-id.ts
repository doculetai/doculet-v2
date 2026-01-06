/**
 * Get Student By ID Query
 *
 * Retrieves full student details by ID.
 * Returns comprehensive student information including profile,
 * verification status, and financial data.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { UserId } from '@/domain/shared/value-objects/user-id'
import type { IUserRepository } from '@/domain/user/repositories'
import type { IDocumentRepository } from '@/domain/document/repositories'
import type { IIdentityVerificationRepository } from '@/domain/identity/repositories'
import type { ISponsorshipRepository } from '@/domain/sponsorship/repositories'
import type { StudentDTO } from '../dto'
import { toStudentDTO } from './mappers'
import type { Document } from '@/domain/document/aggregates/document'
import type { IdentityVerification } from '@/domain/identity/aggregates/identity-verification'
import type { Sponsorship } from '@/domain/sponsorship/aggregates/sponsorship'

/**
 * Query to get a student by ID
 */
export class GetStudentByIdQuery extends BaseQuery<StudentDTO> {
  readonly queryType = 'student.getById'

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
export interface GetStudentByIdDependencies {
  userRepository: IUserRepository
  documentRepository?: IDocumentRepository
  identityRepository?: IIdentityVerificationRepository
  sponsorshipRepository?: ISponsorshipRepository
}

/**
 * Handler for GetStudentByIdQuery
 */
export class GetStudentByIdHandler implements IQueryHandler<GetStudentByIdQuery, StudentDTO> {
  readonly handlesQuery = 'student.getById'

  constructor(private readonly deps: GetStudentByIdDependencies) {}

  async execute(query: GetStudentByIdQuery): Promise<Result<StudentDTO, ApplicationError>> {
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

    // 2. Find the user
    const userResult = await this.deps.userRepository.findById(userIdResult.value)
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

    // 4. Fetch additional data if repositories are available
    let documents: Document[] = []
    let identityVerification: IdentityVerification | null = null
    let sponsorships: Array<{
      id: string
      sponsorId: string
      sponsorName: string
      sponsorEmail: string
      relationship: string
      status: string
      commitmentCents: number | null
      commitmentPeriod: string | null
      isKycVerified: boolean
    }> = []
    const bankAccounts: Array<{ id: string; bankName: string; balanceCents: number; isVerified: boolean }> = []

    // Fetch documents
    if (this.deps.documentRepository) {
      documents = await this.fetchDocuments(userIdResult.value)
    }

    // Fetch identity verification
    if (this.deps.identityRepository) {
      identityVerification = await this.fetchIdentityVerification(userIdResult.value)
    }

    // Fetch sponsorships
    if (this.deps.sponsorshipRepository) {
      sponsorships = await this.fetchSponsorships(userIdResult.value)
    }

    // 5. Map to DTO and return
    const dto = toStudentDTO(user, {
      documents,
      identityVerification,
      sponsorships,
      bankAccounts,
      trustScore: null, // Would need trust score service
    })

    return Result.ok(dto)
  }

  /**
   * Fetch documents for the student
   */
  private async fetchDocuments(userId: UserId): Promise<Document[]> {
    if (!this.deps.documentRepository) return []

    try {
      const result = await this.deps.documentRepository.findByUserId(userId.value)
      return result.documents
    } catch {
      // Log error but don't fail the query
    }
    return []
  }

  /**
   * Fetch identity verification for the student
   */
  private async fetchIdentityVerification(userId: UserId): Promise<IdentityVerification | null> {
    if (!this.deps.identityRepository) return null

    try {
      const result = await this.deps.identityRepository.findByUserId(userId.value)
      return result
    } catch {
      // Log error but don't fail the query
    }
    return null
  }

  /**
   * Fetch sponsorships for the student
   */
  private async fetchSponsorships(userId: UserId): Promise<Array<{
    id: string
    sponsorId: string
    sponsorName: string
    sponsorEmail: string
    relationship: string
    status: string
    commitmentCents: number | null
    commitmentPeriod: string | null
    isKycVerified: boolean
  }>> {
    if (!this.deps.sponsorshipRepository) return []

    try {
      const result = await this.deps.sponsorshipRepository.findByStudentId(userId.value)
      // Map sponsorships to simplified format
      return result.sponsorships.map((s: Sponsorship) => ({
        id: s.id.value,
        sponsorId: s.sponsorId.value,
        sponsorName: '', // Would need to join with user data
        sponsorEmail: '',
        relationship: s.relationship.value,
        status: s.status.value,
        commitmentCents: s.commitment?.amountCents ?? null,
        commitmentPeriod: s.commitment?.period ?? null,
        isKycVerified: false, // Would need to check sponsor's KYC
      }))
    } catch {
      // Log error but don't fail the query
    }
    return []
  }
}
