/**
 * Get User Statistics Query
 *
 * Retrieves aggregated user statistics (admin functionality).
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { IUserRepository } from '@/domain/user/repositories'
import type { UserStatisticsDTO } from '../dto'

/**
 * Query to get user statistics
 */
export class GetUserStatisticsQuery extends BaseQuery<UserStatisticsDTO> {
  readonly queryType = 'user.getStatistics'

  constructor(correlationId?: string) {
    super(correlationId)
  }
}

/**
 * Handler for GetUserStatisticsQuery
 */
export class GetUserStatisticsHandler
  implements IQueryHandler<GetUserStatisticsQuery, UserStatisticsDTO>
{
  readonly handlesQuery = 'user.getStatistics'

  constructor(private readonly repository: IUserRepository) {}

  async execute(
    _query: GetUserStatisticsQuery
  ): Promise<Result<UserStatisticsDTO, ApplicationError>> {
    // 1. Get statistics from repository
    const stats = await this.repository.getStats()

    // 2. Calculate additional metrics
    const onboardedUsers = stats.byStatus.active ?? 0
    const usersWithOnboarding = stats.byStatus.onboarding ?? 0
    const completedOnboarding = onboardedUsers

    // Calculate onboarding completion rate
    const potentialOnboardingUsers = completedOnboarding + usersWithOnboarding
    const onboardingCompletionRate =
      potentialOnboardingUsers > 0
        ? Math.round((completedOnboarding / potentialOnboardingUsers) * 100)
        : 0

    // For 2FA adoption, we'd need to query this separately
    // For now, set a placeholder (this could be enhanced with a dedicated repository method)
    const twoFactorAdoptionRate = 0

    // 3. Build DTO
    const dto: UserStatisticsDTO = {
      total: stats.total,
      byRole: {
        student: stats.byRole.student ?? 0,
        sponsor: stats.byRole.sponsor ?? 0,
        university: stats.byRole.university ?? 0,
        admin: stats.byRole.admin ?? 0,
      },
      byStatus: {
        pending: stats.byStatus.pending ?? 0,
        onboarding: stats.byStatus.onboarding ?? 0,
        active: stats.byStatus.active ?? 0,
        suspended: stats.byStatus.suspended ?? 0,
        deactivated: stats.byStatus.deactivated ?? 0,
        deleted: stats.byStatus.deleted ?? 0,
      },
      activeToday: stats.activeToday,
      newThisWeek: stats.newThisWeek,
      onboardingCompletionRate,
      twoFactorAdoptionRate,
    }

    return Result.ok(dto)
  }
}
