/**
 * Get Student Statistics Query
 *
 * Retrieves aggregated student statistics for admin dashboards.
 * Includes metrics on verification, funding, sponsorships, and trends.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { IUserRepository } from '@/domain/user/repositories'
import type { StudentStatisticsDTO, StudentTrendDTO, TopUniversityDTO } from '../dto'
import { formatCurrency } from '../dto'

/**
 * Query to get student statistics
 */
export class GetStudentStatisticsQuery extends BaseQuery<StudentStatisticsDTO> {
  readonly queryType = 'student.getStatistics'

  /**
   * Optional date range for trend data
   */
  readonly trendDays: number

  constructor(
    options: {
      /**
       * Number of days to include in trend data (default: 30)
       */
      trendDays?: number
    } = {},
    correlationId?: string
  ) {
    super(correlationId)
    this.trendDays = options.trendDays ?? 30
  }
}

/**
 * Student statistics repository interface
 */
export interface IStudentStatisticsRepository {
  /**
   * Get aggregated student statistics
   */
  getStudentStats(): Promise<{
    total: number
    activeToday: number
    newThisWeek: number
    newThisMonth: number
    byStatus: {
      pending: number
      onboarding: number
      active: number
      suspended: number
      deactivated: number
    }
    byVerificationTier: {
      unverified: number
      aiOnly: number
      bankConfirmed: number
      full: number
    }
  }>

  /**
   * Get verification metrics
   */
  getVerificationMetrics(): Promise<{
    averageProgress: number
    identityVerifiedRate: number
    bankLinkedRate: number
    fullVerifiedRate: number
    averageTrustScore: number
  }>

  /**
   * Get financial metrics
   */
  getFinancialMetrics(): Promise<{
    totalVerifiedFundsCents: number
    averageFundingCents: number
    sufficientFundingRate: number
  }>

  /**
   * Get sponsorship metrics
   */
  getSponsorshipMetrics(): Promise<{
    studentsWithSponsors: number
    averageSponsorsPerStudent: number
    totalActiveSponsorships: number
    averageCommitmentCents: number
  }>

  /**
   * Get application metrics
   */
  getApplicationMetrics(): Promise<{
    studentsWithApplications: number
    totalApplications: number
    averageApplicationsPerStudent: number
    acceptanceRate: number
  }>

  /**
   * Get student trends for a date range
   */
  getStudentTrends(days: number): Promise<
    Array<{
      date: Date
      newStudents: number
      activeStudents: number
      verifiedStudents: number
    }>
  >

  /**
   * Get top targeted universities
   */
  getTopUniversities(limit: number): Promise<
    Array<{
      name: string
      studentCount: number
    }>
  >
}

/**
 * Handler for GetStudentStatisticsQuery
 */
export class GetStudentStatisticsHandler
  implements IQueryHandler<GetStudentStatisticsQuery, StudentStatisticsDTO>
{
  readonly handlesQuery = 'student.getStatistics'

  constructor(
    private readonly userRepository: IUserRepository,
    private readonly statsRepository?: IStudentStatisticsRepository
  ) {}

  async execute(
    query: GetStudentStatisticsQuery
  ): Promise<Result<StudentStatisticsDTO, ApplicationError>> {
    try {
      // If we have a dedicated stats repository, use it
      if (this.statsRepository) {
        return this.executeWithStatsRepo(query)
      }

      // Fall back to basic stats from user repository
      return this.executeBasic()
    } catch (error) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.QUERY_EXECUTION_FAILED,
          'Failed to fetch student statistics',
          error instanceof Error ? error : undefined
        )
      )
    }
  }

  /**
   * Execute with dedicated stats repository
   */
  private async executeWithStatsRepo(
    query: GetStudentStatisticsQuery
  ): Promise<Result<StudentStatisticsDTO, ApplicationError>> {
    // Safe access - this method is only called when statsRepository exists (checked in execute())
    const repo = this.statsRepository
    if (!repo) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.QUERY_EXECUTION_FAILED,
          'Stats repository is not available'
        )
      )
    }

    // Fetch all metrics in parallel
    const [
      basicStats,
      verificationMetrics,
      financialMetrics,
      sponsorshipMetrics,
      applicationMetrics,
      trends,
      topUniversities,
    ] = await Promise.all([
      repo.getStudentStats(),
      repo.getVerificationMetrics(),
      repo.getFinancialMetrics(),
      repo.getSponsorshipMetrics(),
      repo.getApplicationMetrics(),
      repo.getStudentTrends(query.trendDays),
      repo.getTopUniversities(10),
    ])

    // Calculate total students for percentage calculations
    const total = basicStats.total

    // Format trends
    const formattedTrends: StudentTrendDTO[] = trends.map((t) => {
      const dateStr = t.date?.toISOString().split('T')[0] ?? new Date().toISOString().split('T')[0] ?? ''
      return {
        date: dateStr,
        dateLabel: t.date?.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) ?? '',
        newStudents: t.newStudents,
        activeStudents: t.activeStudents,
        verifiedStudents: t.verifiedStudents,
      }
    })

    // Format top universities
    const formattedUniversities: TopUniversityDTO[] = topUniversities.map((u) => ({
      name: u.name,
      studentCount: u.studentCount,
      percentage: total > 0 ? Math.round((u.studentCount / total) * 100) : 0,
    }))

    const dto: StudentStatisticsDTO = {
      // Basic counts
      total: basicStats.total,
      activeToday: basicStats.activeToday,
      newThisWeek: basicStats.newThisWeek,
      newThisMonth: basicStats.newThisMonth,

      // By status
      byStatus: basicStats.byStatus,

      // By verification tier
      byVerificationTier: basicStats.byVerificationTier,

      // Verification metrics
      verificationMetrics,

      // Financial metrics
      financialMetrics: {
        ...financialMetrics,
        totalVerifiedFundsFormatted: formatCurrency(financialMetrics.totalVerifiedFundsCents, 'NGN'),
        averageFundingFormatted: formatCurrency(financialMetrics.averageFundingCents, 'NGN'),
      },

      // Sponsorship metrics
      sponsorshipMetrics: {
        ...sponsorshipMetrics,
        averageCommitmentFormatted: formatCurrency(sponsorshipMetrics.averageCommitmentCents, 'NGN'),
      },

      // Application metrics
      applicationMetrics,

      // Trends
      trends: formattedTrends,

      // Top universities
      topUniversities: formattedUniversities,

      // Currency
      currency: 'NGN',
    }

    return Result.ok(dto)
  }

  /**
   * Execute with basic user repository
   */
  private async executeBasic(): Promise<Result<StudentStatisticsDTO, ApplicationError>> {
    // Get basic stats from user repository
    const stats = await this.userRepository.getStats()

    // Filter to only student counts
    const studentTotal = stats.byRole.student ?? 0

    // Build basic DTO with estimated/placeholder values
    const dto: StudentStatisticsDTO = {
      // Basic counts
      total: studentTotal,
      activeToday: Math.round(stats.activeToday * (studentTotal / Math.max(stats.total, 1))),
      newThisWeek: Math.round(stats.newThisWeek * (studentTotal / Math.max(stats.total, 1))),
      newThisMonth: 0, // Not available from basic stats

      // By status (approximate - filter to student percentage)
      byStatus: {
        pending: Math.round((stats.byStatus.pending ?? 0) * (studentTotal / Math.max(stats.total, 1))),
        onboarding: Math.round((stats.byStatus.onboarding ?? 0) * (studentTotal / Math.max(stats.total, 1))),
        active: Math.round((stats.byStatus.active ?? 0) * (studentTotal / Math.max(stats.total, 1))),
        suspended: Math.round((stats.byStatus.suspended ?? 0) * (studentTotal / Math.max(stats.total, 1))),
        deactivated: Math.round((stats.byStatus.deactivated ?? 0) * (studentTotal / Math.max(stats.total, 1))),
      },

      // By verification tier (not available - use defaults)
      byVerificationTier: {
        unverified: studentTotal,
        aiOnly: 0,
        bankConfirmed: 0,
        full: 0,
      },

      // Verification metrics (not available - use defaults)
      verificationMetrics: {
        averageProgress: 0,
        identityVerifiedRate: 0,
        bankLinkedRate: 0,
        fullVerifiedRate: 0,
        averageTrustScore: 0,
      },

      // Financial metrics (not available - use defaults)
      financialMetrics: {
        totalVerifiedFundsCents: 0,
        totalVerifiedFundsFormatted: formatCurrency(0, 'NGN'),
        averageFundingCents: 0,
        averageFundingFormatted: formatCurrency(0, 'NGN'),
        sufficientFundingRate: 0,
      },

      // Sponsorship metrics (not available - use defaults)
      sponsorshipMetrics: {
        studentsWithSponsors: 0,
        averageSponsorsPerStudent: 0,
        totalActiveSponsorships: 0,
        averageCommitmentCents: 0,
        averageCommitmentFormatted: formatCurrency(0, 'NGN'),
      },

      // Application metrics (not available - use defaults)
      applicationMetrics: {
        studentsWithApplications: 0,
        totalApplications: 0,
        averageApplicationsPerStudent: 0,
        acceptanceRate: 0,
      },

      // Empty trends
      trends: [],

      // Empty universities
      topUniversities: [],

      // Currency
      currency: 'NGN',
    }

    return Result.ok(dto)
  }
}

/**
 * Factory function to create the handler with dependencies
 */
export function createGetStudentStatisticsHandler(deps: {
  userRepository: IUserRepository
  statsRepository?: IStudentStatisticsRepository
}): GetStudentStatisticsHandler {
  return new GetStudentStatisticsHandler(deps.userRepository, deps.statsRepository)
}
