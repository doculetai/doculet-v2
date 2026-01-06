/**
 * Platform Settings Mapper
 *
 * Maps between domain PlatformSettings aggregate and persistence layer.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'
import { PlatformSettings } from '@/domain/platform/aggregates'
import {
  GeneralConfig,
  SecurityConfig,
  EmailConfig,
  PaymentConfig,
  NotificationConfig,
} from '@/domain/platform/value-objects'
import type { SettingsCategory } from '@/domain/platform/aggregates/platform-settings'

/**
 * Persistence row structure
 */
export interface PlatformSettingsRow {
  id: string
  category: SettingsCategory
  key: string
  value: unknown
  description: string | null
  is_sensitive: boolean
  created_at: string
  updated_at: string
  updated_by: string | null
}

/**
 * Map persistence rows to domain aggregate
 * 
 * Assumes each category has a single row with key='config' containing the full config object
 */
export function mapRowsToAggregate(
  rows: PlatformSettingsRow[]
): Result<PlatformSettings, ValidationError> {
  // Build settings object from rows
  const settings: {
    general?: GeneralConfig
    security?: SecurityConfig
    email?: EmailConfig
    payments?: PaymentConfig
    notifications?: NotificationConfig
  } = {}

  // Find config for each category
  for (const row of rows) {
    if (row.key === 'config' && row.value) {
      const configValue = row.value as Record<string, unknown>
      
      switch (row.category) {
        case 'general': {
          const result = GeneralConfig.fromJSON(configValue)
          if (Result.isOk(result)) {
            settings.general = result.value
          }
          break
        }
        case 'security': {
          const result = SecurityConfig.fromJSON(configValue)
          if (Result.isOk(result)) {
            settings.security = result.value
          }
          break
        }
        case 'email': {
          const result = EmailConfig.fromJSON(configValue)
          if (Result.isOk(result)) {
            settings.email = result.value
          }
          break
        }
        case 'payments': {
          const result = PaymentConfig.fromJSON(configValue)
          if (Result.isOk(result)) {
            settings.payments = result.value
          }
          break
        }
        case 'notifications': {
          const result = NotificationConfig.fromJSON(configValue)
          if (Result.isOk(result)) {
            settings.notifications = result.value
          }
          break
        }
      }
    }
  }

  // Use a fixed ID for platform settings (singleton pattern)
  const settingsId = '00000000-0000-0000-0000-000000000001'
  const aggregate = PlatformSettings.fromPersistence(settingsId, 0, settings)

  return Result.ok(aggregate)
}

/**
 * Map domain aggregate to persistence rows
 * 
 * Stores each category as a single row with key='config' containing the full config object
 */
export function mapAggregateToRows(
  settings: PlatformSettings,
  updatedBy: string,
  existingRowIds?: Map<SettingsCategory, string>
): PlatformSettingsRow[] {
  const rows: PlatformSettingsRow[] = []
  const now = new Date().toISOString()

  // Helper to determine if category has sensitive data
  const hasSensitiveData = (category: SettingsCategory): boolean => {
    return category === 'email' || category === 'payments'
  }

  // Map general settings
  if (settings.general) {
    rows.push({
      id: existingRowIds?.get('general') || crypto.randomUUID(),
      category: 'general',
      key: 'config',
      value: settings.general.toJSON(),
      description: 'General platform settings',
      is_sensitive: false,
      created_at: now,
      updated_at: now,
      updated_by: updatedBy,
    })
  }

  // Map security settings
  if (settings.security) {
    rows.push({
      id: existingRowIds?.get('security') || crypto.randomUUID(),
      category: 'security',
      key: 'config',
      value: settings.security.toJSON(),
      description: 'Security settings',
      is_sensitive: false,
      created_at: now,
      updated_at: now,
      updated_by: updatedBy,
    })
  }

  // Map email settings
  if (settings.email) {
    rows.push({
      id: existingRowIds?.get('email') || crypto.randomUUID(),
      category: 'email',
      key: 'config',
      value: settings.email.toJSON(),
      description: 'Email/SMTP configuration',
      is_sensitive: hasSensitiveData('email'),
      created_at: now,
      updated_at: now,
      updated_by: updatedBy,
    })
  }

  // Map payment settings
  if (settings.payments) {
    rows.push({
      id: existingRowIds?.get('payments') || crypto.randomUUID(),
      category: 'payments',
      key: 'config',
      value: settings.payments.toJSON(),
      description: 'Payment gateway configuration',
      is_sensitive: hasSensitiveData('payments'),
      created_at: now,
      updated_at: now,
      updated_by: updatedBy,
    })
  }

  // Map notification settings
  if (settings.notifications) {
    rows.push({
      id: existingRowIds?.get('notifications') || crypto.randomUUID(),
      category: 'notifications',
      key: 'config',
      value: settings.notifications.toJSON(),
      description: 'Notification channel settings',
      is_sensitive: false,
      created_at: now,
      updated_at: now,
      updated_by: updatedBy,
    })
  }

  return rows
}

