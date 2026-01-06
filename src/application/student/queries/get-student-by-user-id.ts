/**
 * Get Student By User ID Query
 *
 * Retrieves a student profile by their associated user ID.
 * This is useful when you have a user ID but need the full student record.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { IStudentRepository } from '@/domain/student/repositories'
import { UserId as SharedUserId } from '@/domain/shared/value-objects'
import { UserId } from '@/domain/shared/value-objects/user-id'
import type { StudentDTO } from '../dto'
import { toStudentDTO } from './mappers'
import type { IDocumentRepository } from '@/domain/document/repositories'
import type { IIdentityVerificationRepository } from '@/domain/identity/repositories'
import type { ISponsorshipRepository } from '@/domain/sponsorship/repositories'
import type { Document } from '@/domain/document/aggregates/document'
import type { IdentityVerification } from '@/domain/identity/aggregates/identity-verification'
import type { Sponsorship } from '@/domain/sponsorship/aggregates/sponsorship'
import type { IUserRepository } from '@/domain/user/repositories'

/**
 * Query to get a student by user ID
 */
export class GetStudentByUserIdQuery extends BaseQuery<StudentDTO> {
  readonly queryType = 'student.getByUserId'

  constructor(
    readonly userId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Repository dependencies for the handler
 */
export interface GetStudentByUserIdDependencies {
  studentRepository: IStudentRepository
  userRepository: IUserRepository
  documentRepository?: IDocumentRepository
  identityRepository?: IIdentityVerificationRepository
  sponsorshipRepository?: ISponsorshipRepository
}

/**
 * Handler for GetStudentByUserIdQuery
 */
export class GetStudentByUserIdHandler implements IQueryHandler<GetStudentByUserIdQuery, StudentDTO> {
  readonly handlesQuery = 'student.getByUserId'

  constructor(private readonly deps: GetStudentByUserIdDependencies) {}

  async execute(query: GetStudentByUserIdQuery): Promise<Result<StudentDTO, ApplicationError>> {
    // 1. Validate user ID (using user domain UserId for validation)
    const userIdResult = UserId.create(query.userId)
    if (!Result.isOk(userIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid user ID format'
        )
      )
    }

    const userId = userIdResult.value

    // 2. Create shared UserId for student repository (different value object)
    const sharedUserId = SharedUserId.fromString(query.userId)

    // 3. Find the student by user ID
    const studentResult = await this.deps.studentRepository.findByUserId(sharedUserId)
    if (!Result.isOk(studentResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          `Student not found for user: ${query.userId}`
        )
      )
    }

    // 3. Also fetch the user record for full DTO mapping
    const userResult = await this.deps.userRepository.findById(userId)
    if (!Result.isOk(userResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          `User not found: ${query.userId}`
        )
      )
    }

    const user = userResult.value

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
      documents = await this.fetchDocuments(query.userId)
    }

    // Fetch identity verification
    if (this.deps.identityRepository) {
      identityVerification = await this.fetchIdentityVerification(query.userId)
    }

    // Fetch sponsorships
    if (this.deps.sponsorshipRepository) {
      sponsorships = await this.fetchSponsorships(query.userId)
    }

    // 5. Map to DTO and return
    const dto = toStudentDTO(user, {
      documents,
      identityVerification,
      sponsorships,
      bankAccounts,
      trustScore: null,
    })

    return Result.ok(dto)
  }

  /**
   * Fetch documents for the student
   */
  private async fetchDocuments(userId: string): Promise<Document[]> {
    if (!this.deps.documentRepository) return []

    try {
      const result = await this.deps.documentRepository.findByUserId(userId)
      return result.documents
    } catch {
      // Log error but don't fail the query
    }
    return []
  }

  /**
   * Fetch identity verification for the student
   */
  private async fetchIdentityVerification(userId: string): Promise<IdentityVerification | null> {
    if (!this.deps.identityRepository) return null

    try {
      const result = await this.deps.identityRepository.findByUserId(userId)
      return result
    } catch {
      // Log error but don't fail the query
    }
    return null
  }

  /**
   * Fetch sponsorships for the student
   */
  private async fetchSponsorships(userId: string): Promise<Array<{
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
      const result = await this.deps.sponsorshipRepository.findByStudentId(userId)
      // Map sponsorships to simplified format
      return result.sponsorships.map((s: Sponsorship) => ({
        id: s.id.value,
        sponsorId: s.sponsorId.value,
        sponsorName: '',
        sponsorEmail: '',
        relationship: s.relationship.value,
        status: s.status.value,
        commitmentCents: s.commitment?.amountCents ?? null,
        commitmentPeriod: s.commitment?.period ?? null,
        isKycVerified: false,
      }))
    } catch {
      // Log error but don't fail the query
    }
    return []
  }
}
