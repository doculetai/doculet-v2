/**
 * Settings Domain Events Tests
 *
 * Comprehensive tests for the settings-related domain events.
 * Tests event creation, payload structure, and serialization.
 */

import { describe, it, expect } from 'vitest'
import {
  SettingsUpdatedEvent,
  ThemePreferenceChangedEvent,
  NotificationPreferencesChangedEvent,
  PrivacySettingsChangedEvent,
  ProfileVisibilityChangedEvent,
  UserBlockedEvent,
  UserUnblockedEvent,
  LocaleChangedEvent,
  TimezoneChangedEvent,
  DataRetentionChangedEvent,
  DataSharingChangedEvent,
  type SettingsChanges,
  type NotificationPreferenceValue as _NotificationPreferenceValue,
  type PrivacySettingValue as _PrivacySettingValue,
} from '../settings-events'

describe('Settings Events', () => {
  const baseEventProps = {
    aggregateId: 'user-123',
    aggregateType: 'User',
    version: 1,
  }

  describe('SettingsUpdatedEvent', () => {
    it('should create event with theme settings type', () => {
      const changes: SettingsChanges = {
        theme: 'dark',
      }

      const event = new SettingsUpdatedEvent({
        ...baseEventProps,
        settingsType: 'theme',
        changes,
      })

      expect(event.eventType).toBe('user.settings.updated')
      expect(event.settingsType).toBe('theme')
      expect(event.changes).toEqual(changes)
    })

    it('should create event with notifications settings type', () => {
      const changes: SettingsChanges = {
        globalEnabled: false,
        digestFrequency: 'weekly',
      }

      const event = new SettingsUpdatedEvent({
        ...baseEventProps,
        settingsType: 'notifications',
        changes,
      })

      expect(event.settingsType).toBe('notifications')
      expect(event.changes.globalEnabled).toBe(false)
    })

    it('should create event with privacy settings type', () => {
      const changes: SettingsChanges = {
        profileVisibility: 'private',
        showInSearchResults: false,
      }

      const event = new SettingsUpdatedEvent({
        ...baseEventProps,
        settingsType: 'privacy',
        changes,
      })

      expect(event.settingsType).toBe('privacy')
    })

    it('should create event with locale settings type', () => {
      const event = new SettingsUpdatedEvent({
        ...baseEventProps,
        settingsType: 'locale',
        changes: { locale: 'en-GB' },
      })

      expect(event.settingsType).toBe('locale')
    })

    it('should create event with timezone settings type', () => {
      const event = new SettingsUpdatedEvent({
        ...baseEventProps,
        settingsType: 'timezone',
        changes: { timezone: 'America/New_York' },
      })

      expect(event.settingsType).toBe('timezone')
    })

    it('should have base event properties', () => {
      const event = new SettingsUpdatedEvent({
        ...baseEventProps,
        settingsType: 'theme',
        changes: {},
      })

      expect(event.aggregateId).toBe('user-123')
      expect(event.aggregateType).toBe('User')
      expect(event.version).toBe(1)
      expect(event.eventId).toBeDefined()
      expect(event.occurredAt).toBeInstanceOf(Date)
    })

    it('should serialize to JSON correctly', () => {
      const event = new SettingsUpdatedEvent({
        ...baseEventProps,
        settingsType: 'privacy',
        changes: { allowDirectMessages: false },
      })

      const json = event.toJSON()

      expect(json.eventType).toBe('user.settings.updated')
      expect(json.aggregateId).toBe('user-123')
    })
  })

  describe('ThemePreferenceChangedEvent', () => {
    it('should create event with theme change', () => {
      const event = new ThemePreferenceChangedEvent({
        ...baseEventProps,
        previousTheme: 'light',
        newTheme: 'dark',
      })

      expect(event.eventType).toBe('user.settings.theme_changed')
      expect(event.previousTheme).toBe('light')
      expect(event.newTheme).toBe('dark')
    })

    it('should handle all theme transitions', () => {
      const themes = ['light', 'dark', 'system'] as const

      for (const from of themes) {
        for (const to of themes) {
          if (from !== to) {
            const event = new ThemePreferenceChangedEvent({
              ...baseEventProps,
              previousTheme: from,
              newTheme: to,
            })

            expect(event.previousTheme).toBe(from)
            expect(event.newTheme).toBe(to)
          }
        }
      }
    })

    it('should serialize to JSON correctly', () => {
      const event = new ThemePreferenceChangedEvent({
        ...baseEventProps,
        previousTheme: 'system',
        newTheme: 'light',
      })

      const json = event.toJSON()

      expect(json.eventType).toBe('user.settings.theme_changed')
    })
  })

  describe('NotificationPreferencesChangedEvent', () => {
    it('should create event for global toggle', () => {
      const event = new NotificationPreferencesChangedEvent({
        ...baseEventProps,
        changeType: 'global_toggle',
        enabled: false,
        previousValue: true,
        newValue: false,
      })

      expect(event.eventType).toBe('user.settings.notification_preferences_changed')
      expect(event.changeType).toBe('global_toggle')
      expect(event.enabled).toBe(false)
      expect(event.previousValue).toBe(true)
      expect(event.newValue).toBe(false)
    })

    it('should create event for channel change', () => {
      const event = new NotificationPreferencesChangedEvent({
        ...baseEventProps,
        changeType: 'channel',
        channel: 'email',
        enabled: true,
      })

      expect(event.changeType).toBe('channel')
      expect(event.channel).toBe('email')
      expect(event.enabled).toBe(true)
    })

    it('should create event for category change', () => {
      const event = new NotificationPreferencesChangedEvent({
        ...baseEventProps,
        changeType: 'category',
        category: 'marketing',
        enabled: true,
      })

      expect(event.changeType).toBe('category')
      expect(event.category).toBe('marketing')
      expect(event.enabled).toBe(true)
    })

    it('should create event for event override', () => {
      const event = new NotificationPreferencesChangedEvent({
        ...baseEventProps,
        changeType: 'event_override',
        previousValue: undefined,
        newValue: 'email',
      })

      expect(event.changeType).toBe('event_override')
    })

    it('should create event for digest change', () => {
      const event = new NotificationPreferencesChangedEvent({
        ...baseEventProps,
        changeType: 'digest',
        previousValue: 'daily',
        newValue: 'weekly',
      })

      expect(event.changeType).toBe('digest')
      expect(event.previousValue).toBe('daily')
      expect(event.newValue).toBe('weekly')
    })

    it('should serialize to JSON correctly', () => {
      const event = new NotificationPreferencesChangedEvent({
        ...baseEventProps,
        changeType: 'global_toggle',
        enabled: true,
      })

      const json = event.toJSON()

      expect(json.eventType).toBe('user.settings.notification_preferences_changed')
    })
  })

  describe('PrivacySettingsChangedEvent', () => {
    it('should create event for profile visibility change', () => {
      const event = new PrivacySettingsChangedEvent({
        ...baseEventProps,
        changeType: 'profile_visibility',
        previousValue: 'connections_only',
        newValue: 'private',
      })

      expect(event.eventType).toBe('user.settings.privacy_changed')
      expect(event.changeType).toBe('profile_visibility')
      expect(event.previousValue).toBe('connections_only')
      expect(event.newValue).toBe('private')
    })

    it('should create event for field visibility change', () => {
      const event = new PrivacySettingsChangedEvent({
        ...baseEventProps,
        changeType: 'field_visibility',
        field: 'email',
        previousValue: 'private',
        newValue: 'connections_only',
      })

      expect(event.changeType).toBe('field_visibility')
      expect(event.field).toBe('email')
    })

    it('should create event for data sharing change', () => {
      const event = new PrivacySettingsChangedEvent({
        ...baseEventProps,
        changeType: 'data_sharing',
        field: 'allowAnalytics',
        previousValue: true,
        newValue: false,
      })

      expect(event.changeType).toBe('data_sharing')
      expect(event.field).toBe('allowAnalytics')
    })

    it('should create event for data retention change', () => {
      const event = new PrivacySettingsChangedEvent({
        ...baseEventProps,
        changeType: 'data_retention',
        field: 'documentRetention',
        previousValue: 'default',
        newValue: 'minimum',
      })

      expect(event.changeType).toBe('data_retention')
    })

    it('should create event for block list change', () => {
      const event = new PrivacySettingsChangedEvent({
        ...baseEventProps,
        changeType: 'block_list',
        previousValue: ['user-1'],
        newValue: ['user-1', 'user-2'],
      })

      expect(event.changeType).toBe('block_list')
    })

    it('should serialize to JSON correctly', () => {
      const event = new PrivacySettingsChangedEvent({
        ...baseEventProps,
        changeType: 'profile_visibility',
        newValue: 'public',
      })

      const json = event.toJSON()

      expect(json.eventType).toBe('user.settings.privacy_changed')
    })
  })

  describe('ProfileVisibilityChangedEvent', () => {
    it('should create event with visibility change', () => {
      const event = new ProfileVisibilityChangedEvent({
        ...baseEventProps,
        previousVisibility: 'public',
        newVisibility: 'private',
      })

      expect(event.eventType).toBe('user.settings.profile_visibility_changed')
      expect(event.previousVisibility).toBe('public')
      expect(event.newVisibility).toBe('private')
    })

    it('should handle all visibility transitions', () => {
      const visibilities = ['public', 'connections_only', 'private'] as const

      for (const from of visibilities) {
        for (const to of visibilities) {
          if (from !== to) {
            const event = new ProfileVisibilityChangedEvent({
              ...baseEventProps,
              previousVisibility: from,
              newVisibility: to,
            })

            expect(event.previousVisibility).toBe(from)
            expect(event.newVisibility).toBe(to)
          }
        }
      }
    })

    it('should serialize to JSON correctly', () => {
      const event = new ProfileVisibilityChangedEvent({
        ...baseEventProps,
        previousVisibility: 'connections_only',
        newVisibility: 'public',
      })

      const json = event.toJSON()

      expect(json.eventType).toBe('user.settings.profile_visibility_changed')
    })
  })

  describe('UserBlockedEvent', () => {
    it('should create event with blocked user ID', () => {
      const event = new UserBlockedEvent({
        ...baseEventProps,
        blockedUserId: 'user-blocked-456',
      })

      expect(event.eventType).toBe('user.settings.user_blocked')
      expect(event.blockedUserId).toBe('user-blocked-456')
    })

    it('should create event with reason', () => {
      const event = new UserBlockedEvent({
        ...baseEventProps,
        blockedUserId: 'user-blocked-789',
        reason: 'Spam messages',
      })

      expect(event.blockedUserId).toBe('user-blocked-789')
      expect(event.reason).toBe('Spam messages')
    })

    it('should create event without reason', () => {
      const event = new UserBlockedEvent({
        ...baseEventProps,
        blockedUserId: 'user-blocked-111',
      })

      expect(event.reason).toBeUndefined()
    })

    it('should serialize to JSON correctly', () => {
      const event = new UserBlockedEvent({
        ...baseEventProps,
        blockedUserId: 'user-blocked-222',
      })

      const json = event.toJSON()

      expect(json.eventType).toBe('user.settings.user_blocked')
    })
  })

  describe('UserUnblockedEvent', () => {
    it('should create event with unblocked user ID', () => {
      const event = new UserUnblockedEvent({
        ...baseEventProps,
        unblockedUserId: 'user-unblocked-456',
      })

      expect(event.eventType).toBe('user.settings.user_unblocked')
      expect(event.unblockedUserId).toBe('user-unblocked-456')
    })

    it('should serialize to JSON correctly', () => {
      const event = new UserUnblockedEvent({
        ...baseEventProps,
        unblockedUserId: 'user-unblocked-789',
      })

      const json = event.toJSON()

      expect(json.eventType).toBe('user.settings.user_unblocked')
    })
  })

  describe('LocaleChangedEvent', () => {
    it('should create event with locale change', () => {
      const event = new LocaleChangedEvent({
        ...baseEventProps,
        previousLocale: 'en-US',
        newLocale: 'en-GB',
      })

      expect(event.eventType).toBe('user.settings.locale_changed')
      expect(event.previousLocale).toBe('en-US')
      expect(event.newLocale).toBe('en-GB')
    })

    it('should handle various locale formats', () => {
      const locales = ['en', 'en-US', 'fr-FR', 'de-DE', 'ja-JP', 'zh-CN'] as const

      for (let i = 0; i < locales.length - 1; i++) {
        const event = new LocaleChangedEvent({
          ...baseEventProps,
          previousLocale: locales[i],
          newLocale: locales[i + 1],
        })

        expect(event.previousLocale).toBe(locales[i])
        expect(event.newLocale).toBe(locales[i + 1])
      }
    })

    it('should serialize to JSON correctly', () => {
      const event = new LocaleChangedEvent({
        ...baseEventProps,
        previousLocale: 'es-ES',
        newLocale: 'pt-BR',
      })

      const json = event.toJSON()

      expect(json.eventType).toBe('user.settings.locale_changed')
    })
  })

  describe('TimezoneChangedEvent', () => {
    it('should create event with timezone change', () => {
      const event = new TimezoneChangedEvent({
        ...baseEventProps,
        previousTimezone: 'UTC',
        newTimezone: 'America/New_York',
      })

      expect(event.eventType).toBe('user.settings.timezone_changed')
      expect(event.previousTimezone).toBe('UTC')
      expect(event.newTimezone).toBe('America/New_York')
    })

    it('should handle various timezone formats', () => {
      const timezones = [
        'UTC',
        'America/New_York',
        'Europe/London',
        'Asia/Tokyo',
        'Africa/Lagos',
        'Pacific/Auckland',
      ]

      for (let i = 0; i < timezones.length - 1; i++) {
        const event = new TimezoneChangedEvent({
          ...baseEventProps,
          previousTimezone: timezones[i],
          newTimezone: timezones[i + 1],
        })

        expect(event.previousTimezone).toBe(timezones[i])
        expect(event.newTimezone).toBe(timezones[i + 1])
      }
    })

    it('should serialize to JSON correctly', () => {
      const event = new TimezoneChangedEvent({
        ...baseEventProps,
        previousTimezone: 'Europe/Paris',
        newTimezone: 'Asia/Singapore',
      })

      const json = event.toJSON()

      expect(json.eventType).toBe('user.settings.timezone_changed')
    })
  })

  describe('DataRetentionChangedEvent', () => {
    it('should create event for documents retention', () => {
      const event = new DataRetentionChangedEvent({
        ...baseEventProps,
        dataType: 'documents',
        previousPeriod: 'default',
        newPeriod: 'extended',
      })

      expect(event.eventType).toBe('user.settings.data_retention_changed')
      expect(event.dataType).toBe('documents')
      expect(event.previousPeriod).toBe('default')
      expect(event.newPeriod).toBe('extended')
    })

    it('should create event for activity logs retention', () => {
      const event = new DataRetentionChangedEvent({
        ...baseEventProps,
        dataType: 'activity_logs',
        previousPeriod: 'default',
        newPeriod: 'minimum',
      })

      expect(event.dataType).toBe('activity_logs')
    })

    it('should create event for messages retention', () => {
      const event = new DataRetentionChangedEvent({
        ...baseEventProps,
        dataType: 'messages',
        previousPeriod: 'extended',
        newPeriod: 'indefinite',
      })

      expect(event.dataType).toBe('messages')
      expect(event.newPeriod).toBe('indefinite')
    })

    it('should serialize to JSON correctly', () => {
      const event = new DataRetentionChangedEvent({
        ...baseEventProps,
        dataType: 'documents',
        previousPeriod: 'minimum',
        newPeriod: 'default',
      })

      const json = event.toJSON()

      expect(json.eventType).toBe('user.settings.data_retention_changed')
    })
  })

  describe('DataSharingChangedEvent', () => {
    it('should create event for analytics sharing', () => {
      const event = new DataSharingChangedEvent({
        ...baseEventProps,
        sharingType: 'analytics',
        enabled: false,
      })

      expect(event.eventType).toBe('user.settings.data_sharing_changed')
      expect(event.sharingType).toBe('analytics')
      expect(event.enabled).toBe(false)
    })

    it('should create event for personalization sharing', () => {
      const event = new DataSharingChangedEvent({
        ...baseEventProps,
        sharingType: 'personalization',
        enabled: true,
      })

      expect(event.sharingType).toBe('personalization')
      expect(event.enabled).toBe(true)
    })

    it('should create event for third party sharing', () => {
      const event = new DataSharingChangedEvent({
        ...baseEventProps,
        sharingType: 'third_party',
        enabled: false,
      })

      expect(event.sharingType).toBe('third_party')
    })

    it('should create event for export sharing', () => {
      const event = new DataSharingChangedEvent({
        ...baseEventProps,
        sharingType: 'export',
        enabled: true,
      })

      expect(event.sharingType).toBe('export')
    })

    it('should serialize to JSON correctly', () => {
      const event = new DataSharingChangedEvent({
        ...baseEventProps,
        sharingType: 'analytics',
        enabled: true,
      })

      const json = event.toJSON()

      expect(json.eventType).toBe('user.settings.data_sharing_changed')
    })
  })

  describe('Event ID Generation', () => {
    it('should generate unique event IDs', () => {
      const event1 = new ThemePreferenceChangedEvent({
        ...baseEventProps,
        previousTheme: 'light',
        newTheme: 'dark',
      })

      const event2 = new ThemePreferenceChangedEvent({
        ...baseEventProps,
        previousTheme: 'light',
        newTheme: 'dark',
      })

      expect(event1.eventId).not.toBe(event2.eventId)
    })

    it('should generate valid UUID format for event IDs', () => {
      const event = new LocaleChangedEvent({
        ...baseEventProps,
        previousLocale: 'en',
        newLocale: 'fr',
      })

      const uuidRegex =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
      expect(event.eventId).toMatch(uuidRegex)
    })
  })

  describe('Event Timestamp', () => {
    it('should set occurredAt to current time', () => {
      const before = new Date()

      const event = new TimezoneChangedEvent({
        ...baseEventProps,
        previousTimezone: 'UTC',
        newTimezone: 'PST',
      })

      const after = new Date()

      expect(event.occurredAt.getTime()).toBeGreaterThanOrEqual(before.getTime())
      expect(event.occurredAt.getTime()).toBeLessThanOrEqual(after.getTime())
    })
  })

  describe('Correlation and Causation IDs', () => {
    it('should support correlation ID', () => {
      const event = new SettingsUpdatedEvent({
        ...baseEventProps,
        correlationId: 'correlation-456',
        settingsType: 'theme',
        changes: {},
      })

      expect(event.correlationId).toBe('correlation-456')
    })

    it('should support causation ID', () => {
      const event = new PrivacySettingsChangedEvent({
        ...baseEventProps,
        causationId: 'cause-789',
        changeType: 'profile_visibility',
        newValue: 'private',
      })

      expect(event.causationId).toBe('cause-789')
    })

    it('should include both in JSON', () => {
      const event = new UserBlockedEvent({
        ...baseEventProps,
        correlationId: 'corr-id',
        causationId: 'cause-id',
        blockedUserId: 'user-blocked',
      })

      const json = event.toJSON()

      expect(json.correlationId).toBe('corr-id')
      expect(json.causationId).toBe('cause-id')
    })
  })

  describe('Event Payload Types', () => {
    it('SettingsUpdatedEvent should have correct settings types', () => {
      const settingsTypes = ['theme', 'notifications', 'privacy', 'locale', 'timezone'] as const

      for (const settingsType of settingsTypes) {
        const event = new SettingsUpdatedEvent({
          ...baseEventProps,
          settingsType,
          changes: {},
        })

        expect(event.settingsType).toBe(settingsType)
      }
    })

    it('NotificationPreferencesChangedEvent should have correct change types', () => {
      const changeTypes = ['global_toggle', 'channel', 'category', 'event_override', 'digest'] as const

      for (const changeType of changeTypes) {
        const event = new NotificationPreferencesChangedEvent({
          ...baseEventProps,
          changeType,
        })

        expect(event.changeType).toBe(changeType)
      }
    })

    it('PrivacySettingsChangedEvent should have correct change types', () => {
      const changeTypes = [
        'profile_visibility',
        'field_visibility',
        'data_sharing',
        'data_retention',
        'block_list',
      ] as const

      for (const changeType of changeTypes) {
        const event = new PrivacySettingsChangedEvent({
          ...baseEventProps,
          changeType,
        })

        expect(event.changeType).toBe(changeType)
      }
    })

    it('DataRetentionChangedEvent should have correct data types', () => {
      const dataTypes = ['documents', 'activity_logs', 'messages'] as const

      for (const dataType of dataTypes) {
        const event = new DataRetentionChangedEvent({
          ...baseEventProps,
          dataType,
          previousPeriod: 'default',
          newPeriod: 'minimum',
        })

        expect(event.dataType).toBe(dataType)
      }
    })

    it('DataSharingChangedEvent should have correct sharing types', () => {
      const sharingTypes = ['analytics', 'personalization', 'third_party', 'export'] as const

      for (const sharingType of sharingTypes) {
        const event = new DataSharingChangedEvent({
          ...baseEventProps,
          sharingType,
          enabled: true,
        })

        expect(event.sharingType).toBe(sharingType)
      }
    })
  })
})
