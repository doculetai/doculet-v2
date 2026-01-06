/**
 * Get Sponsor Analytics Query
 *
 * Retrieves comprehensive analytics for a sponsor including:
 * - Student statistics
 * - Verification metrics
 * - Credit usage
 * - Monthly spending trends
 * - Student activity summaries
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { UserId } from '@/domain/shared/value-objects/user-id'
import type { ISponsorshipRepository } from '@/domain/sponsorship/repositories/sponsorship-repository'
import type { IVerificationRepository } from '@/domain/verification/repositories/verification-repository'
import type { IDocumentRepository } from '@/domain/document/repositories/document-repository'
import type { IUserRepository } from '@/domain/user/repositories'

/**
 * Sponsor Analytics DTO
 */
export interface SponsorAnalyticsDTO {
  totalStudentsSponsored: number
  activeStudents: number
  verificationsRequested: number
  verificationsCompleted: number
  totalCreditsAllocated: number
  totalCreditsUsed: number
  averageCreditsPerStudent: number
  monthlySpending: MonthlySpendingDTO[]
  studentActivity: StudentActivitySummaryDTO[]
}

export interface MonthlySpendingDTO {
  month: string
  amount: number
  verifications: number
}

export interface StudentActivitySummaryDTO {
  studentId: string
  studentName: string
  lastActivity: string
  documentsVerified: number
  creditsUsed: number
}

/**
 * Query to get sponsor analytics
 */
export class GetSponsorAnalyticsQuery extends BaseQuery<SponsorAnalyticsDTO> {
  readonly queryType = 'sponsorship.getSponsorAnalytics'

  constructor(
    readonly sponsorId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetSponsorAnalyticsQuery
 */
export class GetSponsorAnalyticsHandler
  implements IQueryHandler<GetSponsorAnalyticsQuery, SponsorAnalyticsDTO>
{
  readonly handlesQuery = 'sponsorship.getSponsorAnalytics'

  constructor(
    private readonly sponsorshipRepository: ISponsorshipRepository,
    private readonly documentRepository: IDocumentRepository,
    private readonly verificationRepository?: IVerificationRepository,
    private readonly userRepository?: IUserRepository
  ) {}

  async execute(
    query: GetSponsorAnalyticsQuery
  ): Promise<Result<SponsorAnalyticsDTO, ApplicationError>> {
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

    try {
      // 2. Get sponsorship stats
      const sponsorshipStats = await this.sponsorshipRepository.getStats(
        sponsorIdResult.value.value,
        'sponsor'
      )

      // 3. Get active sponsorships
      const sponsorshipsResult = await this.sponsorshipRepository.findBySponsorId(
        sponsorIdResult.value.value,
        {
          filters: {
            status: 'accepted',
          },
          limit: 1000, // Get all active sponsorships
        }
      )

      const studentIds = sponsorshipsResult.sponsorships.map((s) => s.studentId.value).filter(Boolean)

      // 4. Get verification counts for sponsored students
      let verificationsRequested = 0
      let verificationsCompleted = 0

      if (studentIds.length > 0 && this.verificationRepository) {
        // Get documents for sponsored students
        const allDocuments: string[] = []
        for (const studentId of studentIds) {
          const documentsResult = await this.documentRepository.findByUserId(studentId, {
            limit: 1000,
          })
          allDocuments.push(...documentsResult.documents.map((d) => d.id.value))
        }

        // Get verifications for these documents
        if (allDocuments.length > 0) {
          // Note: IVerificationRepository doesn't have findByDocumentIds, so we'll need to query individually
          // or enhance the repository. For now, we'll use a workaround.
          // This is a limitation that should be addressed by adding a method to the repository.
          // For now, we'll estimate based on documents that have verifications
          // TODO: Add findByDocumentIds method to IVerificationRepository
          verificationsRequested = allDocuments.length // Approximation
          verificationsCompleted = 0 // Will need repository enhancement to get accurate count
        }
      }

      // 5. Calculate credits
      const totalCreditsAllocated = sponsorshipStats.totalCommitmentCents
      const totalCreditsUsed = totalCreditsAllocated // Using commitment as proxy for now
      const averageCreditsPerStudent =
        sponsorshipStats.active > 0
          ? Math.round(totalCreditsAllocated / sponsorshipStats.active)
          : 0

      // 6. Get monthly spending (last 6 months)
      const monthlySpending = await this.getMonthlySpending(
        sponsorIdResult.value.value,
        studentIds
      )

      // 7. Get student activity summaries
      const studentActivity = await this.getStudentActivity(studentIds)

      // 8. Build response
      const analytics: SponsorAnalyticsDTO = {
        totalStudentsSponsored: sponsorshipStats.total,
        activeStudents: sponsorshipStats.active,
        verificationsRequested,
        verificationsCompleted,
        totalCreditsAllocated,
        totalCreditsUsed,
        averageCreditsPerStudent,
        monthlySpending,
        studentActivity,
      }

      return Result.ok(analytics)
    } catch (error) {
      console.error('GetSponsorAnalytics unexpected error:', error)
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APPLICATION_ERROR,
          error instanceof Error ? error.message : 'Failed to fetch sponsor analytics'
        )
      )
    }
  }

  /**
   * Get monthly spending for the last 6 months
   */
  private async getMonthlySpending(
    _sponsorId: string,
    studentIds: string[]
  ): Promise<MonthlySpendingDTO[]> {
    const months: MonthlySpendingDTO[] = []
    const now = new Date()

    // Get last 6 months
    for (let i = 5; i >= 0; i--) {
      const monthStart = new Date(now.getFullYear(), now.getMonth() - i, 1)
      // monthEnd would be: new Date(now.getFullYear(), now.getMonth() - i + 1, 0, 23, 59, 59)
      const monthLabel = monthStart.toLocaleDateString('en-US', { month: 'short' })

      let amount = 0
      let verifications = 0

      if (studentIds.length > 0) {
        // Get documents for sponsored students created in this month
        // Note: This is a simplified version. For accurate monthly spending,
        // we'd need to track verification costs per month, which may require
        // a separate query or enhanced repository methods.
        // For now, we'll use a placeholder that can be enhanced later.
        verifications = 0
        amount = 0
        // TODO: Implement proper monthly spending calculation using repositories
      }

      months.push({
        month: monthLabel,
        amount,
        verifications,
      })
    }

    return months
  }

  /**
   * Get student activity summaries
   */
  private async getStudentActivity(studentIds: string[]): Promise<StudentActivitySummaryDTO[]> {
    if (studentIds.length === 0) {
      return []
    }

    const summaries: StudentActivitySummaryDTO[] = []

    // Get activity for each student using repositories
    for (const studentId of studentIds) {
      // Get user info
      let studentName = 'Unknown Student'
      if (this.userRepository) {
        const userIdResult = UserId.create(studentId)
        if (Result.isOk(userIdResult)) {
          const userResult = await this.userRepository.findById(userIdResult.value)
          if (Result.isOk(userResult)) {
            const user = userResult.value
            const profile = user.profile
            studentName =
              profile.firstName && profile.lastName
                ? `${profile.firstName} ${profile.lastName}`.trim()
                : profile.firstName || user.email.value || 'Unknown Student'
          }
        }
      }

      // Get documents for student
      const documentsResult = await this.documentRepository.findByUserId(studentId, {
        filters: {
          status: 'verified',
        },
        limit: 1000,
      })

      let documentsVerified = 0
      let lastActivity = new Date(0)

      // Count verified documents and find last activity
      for (const doc of documentsResult.documents) {
        if (doc.status.isVerified()) {
          documentsVerified++
          const docUpdated = doc.auditInfo.updatedAt
          if (docUpdated > lastActivity) {
            lastActivity = docUpdated
          }
        }
      }

      summaries.push({
        studentId,
        studentName,
        lastActivity: lastActivity.toISOString(),
        documentsVerified,
        creditsUsed: 0, // TODO: Calculate from verification costs
      })
    }

    // Sort by last activity (most recent first)
    return summaries.sort(
      (a, b) =>
        new Date(b.lastActivity).getTime() - new Date(a.lastActivity).getTime()
    )
  }
}

