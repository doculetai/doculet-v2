/**
 * User Summary Mapper
 *
 * Maps User aggregate to UserSummaryDTO for list views.
 */

import { BaseMapper } from '@/application/shared/mappers'
import type { User } from '@/domain/user/aggregates/user'
import type { UserSummaryDTO } from '../dto'

/**
 * Maps User aggregate to summary DTO for list views
 */
export class UserSummaryMapper extends BaseMapper<User, UserSummaryDTO> {
  toDto(user: User): UserSummaryDTO {
    return {
      id: user.id.value,
      email: user.email.value,
      fullName: user.fullName,
      role: user.role.value,
      status: user.status.value,
      isOnboardingComplete: user.isOnboardingComplete,
      has2FA: user.has2FA,
      lastLoginAt: this.toIsoString(user.lastLoginAt),
      createdAt: this.toIsoStringRequired(user.createdAt),
    }
  }
}

/**
 * Singleton instance for convenience
 */
export const userSummaryMapper = new UserSummaryMapper()
