/**
 * User Settings Mapper
 *
 * Maps User aggregate to UserPreferencesDTO for settings views.
 */

import { BaseMapper } from '@/application/shared/mappers'
import type { User } from '@/domain/user/aggregates/user'
import type { UserPreferencesDTO } from '../dto'

/**
 * Maps User aggregate to preferences/settings DTO
 *
 * This mapper extracts only the user preferences without
 * exposing other sensitive user information.
 */
export class UserSettingsMapper extends BaseMapper<User, UserPreferencesDTO> {
  toDto(user: User): UserPreferencesDTO {
    const prefs = user.preferences
    return {
      emailNotifications: prefs.emailNotifications,
      smsNotifications: prefs.smsNotifications,
      marketingEmails: prefs.marketingEmails,
      twoFactorEnabled: prefs.twoFactorEnabled,
      twoFactorMethod: prefs.twoFactorMethod ?? null,
    }
  }
}

/**
 * Singleton instance for convenience
 */
export const userSettingsMapper = new UserSettingsMapper()
