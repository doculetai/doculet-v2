/**
 * Get Sponsor Verifications Query
 *
 * Retrieves all verifications for documents owned by sponsored students.
 * Includes student information for sponsor dashboard views.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { VerificationStatus, type VerificationStatusType } from '@/domain/verification/value-objects/verification-status'
import type { IVerificationRepository } from '@/domain/verification/repositories'
import type { ISponsorshipRepository } from '@/domain/sponsorship/repositories/sponsorship-repository'
import type { IUserRepository } from '@/domain/user/repositories'
import type { IDocumentRepository } from '@/domain/document/repositories/document-repository'
import type { PaginatedResult } from '@/application/shared/cqrs'
import type { SponsorVerificationSummaryDTO } from '../dto/sponsor-verification-dto'
import { mapVerificationToSummary } from './mappers'
import type { VerificationFilters } from '@/domain/verification/repositories/verification-repository'

/**
 * Query to get verifications for sponsored students
 */
export class GetSponsorVerificationsQuery extends BaseQuery<PaginatedResult<SponsorVerificationSummaryDTO>> {
  readonly queryType = 'verification.getSponsorVerifications'

  constructor(
    readonly sponsorId: string,
    readonly options?: {
      status?: VerificationStatusType
      tier?: string
      studentId?: string
      page?: number
      limit?: number
    },
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetSponsorVerificationsQuery
 */
export class GetSponsorVerificationsHandler
  implements IQueryHandler<GetSponsorVerificationsQuery, PaginatedResult<SponsorVerificationSummaryDTO>>
{
  readonly handlesQuery = 'verification.getSponsorVerifications'

  constructor(
    private readonly verificationRepository: IVerificationRepository,
    private readonly sponsorshipRepository: ISponsorshipRepository,
    private readonly userRepository: IUserRepository,
    private readonly documentRepository: IDocumentRepository
  ) {}

  async execute(
    query: GetSponsorVerificationsQuery
  ): Promise<Result<PaginatedResult<SponsorVerificationSummaryDTO>, ApplicationError>> {
    // 1. Validate sponsor ID
    const sponsorIdResult = UserId.create(query.sponsorId)
    if (!Result.isOk(sponsorIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid sponsor ID format'
        )
      )
    }

    // 2. Get all active sponsorships for the sponsor
    const sponsorshipsResult = await this.sponsorshipRepository.findBySponsorId(sponsorIdResult.value.value, {
      filters: {
        status: 'accepted', // Only accepted (active) sponsorships
      },
      page: 1,
      limit: 1000, // Get all active sponsorships
    })

    if (sponsorshipsResult.sponsorships.length === 0) {
      return Result.ok({
        items: [],
        total: 0,
        hasMore: false,
      })
    }

    // 3. Filter by studentId if provided
    const studentIds = query.options?.studentId
      ? sponsorshipsResult.sponsorships
          .filter((s) => s.studentId.value === query.options?.studentId)
          .map((s) => s.studentId.value)
      : sponsorshipsResult.sponsorships.map((s) => s.studentId.value)

    if (studentIds.length === 0) {
      return Result.ok({
        items: [],
        total: 0,
        hasMore: false,
      })
    }

    // 4. Get verifications for all sponsored students' documents
    const allVerifications: SponsorVerificationSummaryDTO[] = []
    const page = query.options?.page ?? 1
    const limit = query.options?.limit ?? 20

    // Build verification filters
    const verificationFilters: VerificationFilters = {}
    if (query.options?.status) {
      try {
        verificationFilters.status = VerificationStatus.fromString(query.options.status)
      } catch {
        // Invalid status - ignore filter
      }
    }
    if (query.options?.tier) {
      verificationFilters.tier = query.options.tier
    }

    // 5. For each student, get their verifications
    for (const studentId of studentIds) {
      const userIdResult = UserId.create(studentId)
      if (!Result.isOk(userIdResult)) continue

      // Get verifications for this student
      const verificationsResult = await this.verificationRepository.findAll(
        {
          ...verificationFilters,
          userId: userIdResult.value,
        },
        {
          page: 1,
          limit: 1000, // Get all verifications for this student
        }
      )

      // Get student info
      const studentResult = await this.userRepository.findById(userIdResult.value)
      if (!Result.isOk(studentResult)) continue

      const student = studentResult.value
      const studentName = student.fullName || `${student.profile?.firstName || ''} ${student.profile?.lastName || ''}`.trim() || 'Unknown Student'
      const studentEmail = student.email?.value || ''

      // Get documents for mapping document info
      const documentsResult = await this.documentRepository.findByUserId(studentId, {
        page: 1,
        limit: 1000,
      })

      const documentMap = new Map(
        documentsResult.documents.map((doc) => [doc.id.value, doc])
      )

      // Map verifications to DTOs with student info
      for (const verification of verificationsResult.data) {
        const document = documentMap.get(verification.documentId.value)
        const summary = mapVerificationToSummary(verification)

        allVerifications.push({
          ...summary,
          documentTitle: document?.name || document?.currentVersion.fileName || 'Unknown Document',
          documentType: document?.documentType.value || 'other',
          studentId: studentId,
          studentName: studentName,
          studentEmail: studentEmail,
        })
      }
    }

    // 6. Sort by createdAt (most recent first)
    allVerifications.sort((a, b) => {
      const dateA = new Date(a.createdAt).getTime()
      const dateB = new Date(b.createdAt).getTime()
      return dateB - dateA
    })

    // 7. Apply pagination
    const start = (page - 1) * limit
    const end = start + limit
    const paginatedItems = allVerifications.slice(start, end)
    const total = allVerifications.length
    const hasMore = end < total

    return Result.ok({
      items: paginatedItems,
      total,
      hasMore,
    })
  }
}

