/**
 * Platform Settings Repository Interface
 *
 * Repository interface for platform settings persistence.
 */

import { Result } from '@/domain/shared/types'
import type { DomainError } from '@/domain/shared/types'
import type { PlatformSettings } from '../aggregates'
import type { SettingsCategory } from '../aggregates/platform-settings'

/**
 * Repository interface for platform settings
 */
export interface IPlatformSettingsRepository {
  /**
   * Find settings by category
   */
  findByCategory(
    category: SettingsCategory
  ): Promise<Result<Map<string, unknown>, DomainError>>

  /**
   * Find a specific setting by category and key
   */
  findByKey(
    category: SettingsCategory,
    key: string
  ): Promise<Result<unknown, DomainError>>

  /**
   * Find all settings grouped by category
   */
  findAll(): Promise<Result<Map<SettingsCategory, Map<string, unknown>>, DomainError>>

  /**
   * Save platform settings
   */
  save(settings: PlatformSettings): Promise<Result<void, DomainError>>

  /**
   * Load platform settings (singleton pattern - one settings aggregate)
   */
  load(): Promise<Result<PlatformSettings, DomainError>>
}

