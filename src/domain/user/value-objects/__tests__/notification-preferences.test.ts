/**
 * NotificationPreferences Value Object Tests
 *
 * Comprehensive tests for the NotificationPreferences value object that manages
 * per-channel, per-event notification settings with quiet hours and digest support.
 */

import { describe, it, expect, beforeEach } from 'vitest'
import {
  NotificationPreferences,
  NOTIFICATION_CHANNELS,
  NOTIFICATION_EVENT_CATEGORIES,
  NOTIFICATION_EVENTS,
  type NotificationEventType,
  type NotificationPreferencesState,
} from '../notification-preferences'
import { Result } from '@/domain/shared/types'

describe('NotificationPreferences', () => {
  describe('Constants', () => {
    it('should define notification channels', () => {
      expect(NOTIFICATION_CHANNELS).toEqual(['email', 'sms', 'push', 'in_app'])
    })

    it('should define notification event categories', () => {
      expect(NOTIFICATION_EVENT_CATEGORIES).toEqual([
        'security',
        'documents',
        'verification',
        'sponsorship',
        'system',
        'marketing',
      ])
    })

    it('should define notification events with categories', () => {
      expect(NOTIFICATION_EVENTS.login_alert).toBe('security')
      expect(NOTIFICATION_EVENTS.document_uploaded).toBe('documents')
      expect(NOTIFICATION_EVENTS.verification_completed).toBe('verification')
      expect(NOTIFICATION_EVENTS.sponsor_invited).toBe('sponsorship')
      expect(NOTIFICATION_EVENTS.account_created).toBe('system')
      expect(NOTIFICATION_EVENTS.newsletter).toBe('marketing')
    })
  })

  describe('createDefault', () => {
    it('should create default notification preferences', () => {
      const prefs = NotificationPreferences.createDefault()

      expect(prefs.globalEnabled).toBe(true)
      expect(prefs.digestEnabled).toBe(true)
      expect(prefs.digestFrequency).toBe('daily')
      expect(prefs.digestTime).toBe('09:00')
    })

    it('should have correct default channel preferences', () => {
      const prefs = NotificationPreferences.createDefault()
      const channels = prefs.channelPreferences

      expect(channels.email.enabled).toBe(true)
      expect(channels.sms.enabled).toBe(false)
      expect(channels.push.enabled).toBe(true)
      expect(channels.in_app.enabled).toBe(true)
    })

    it('should have correct default category preferences', () => {
      const prefs = NotificationPreferences.createDefault()
      const categories = prefs.categoryPreferences

      // Security should be enabled on all channels
      expect(categories.security.enabled).toBe(true)
      expect(categories.security.channels.email).toBe(true)
      expect(categories.security.channels.sms).toBe(true)
      expect(categories.security.channels.push).toBe(true)
      expect(categories.security.channels.in_app).toBe(true)

      // Marketing should be disabled by default
      expect(categories.marketing.enabled).toBe(false)
      expect(categories.marketing.channels.email).toBe(true)
    })

    it('should have no event overrides by default', () => {
      const prefs = NotificationPreferences.createDefault()
      expect(prefs.eventOverrides).toHaveLength(0)
    })
  })

  describe('fromState', () => {
    it('should reconstitute from valid state', () => {
      const state: NotificationPreferencesState = {
        globalEnabled: true,
        channelPreferences: {
          email: { enabled: true },
          sms: { enabled: false },
          push: { enabled: true },
          in_app: { enabled: true },
        },
        categoryPreferences: {
          security: { category: 'security', enabled: true, channels: { email: true } },
          documents: { category: 'documents', enabled: true, channels: { email: true } },
          verification: { category: 'verification', enabled: true, channels: {} },
          sponsorship: { category: 'sponsorship', enabled: false, channels: {} },
          system: { category: 'system', enabled: true, channels: {} },
          marketing: { category: 'marketing', enabled: false, channels: {} },
        },
        eventOverrides: [
          { event: 'login_alert', channels: { email: true, push: true } },
        ],
        digestEnabled: true,
        digestFrequency: 'weekly',
        digestTime: '10:00',
      }

      const result = NotificationPreferences.fromState(state)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.globalEnabled).toBe(true)
        expect(result.value.digestFrequency).toBe('weekly')
        expect(result.value.digestTime).toBe('10:00')
        expect(result.value.eventOverrides).toHaveLength(1)
        expect(result.value.eventOverrides[0].event).toBe('login_alert')
      }
    })

    it('should handle state without digest time', () => {
      const state: NotificationPreferencesState = {
        globalEnabled: false,
        channelPreferences: {
          email: { enabled: true },
          sms: { enabled: false },
          push: { enabled: true },
          in_app: { enabled: true },
        },
        categoryPreferences: {
          security: { category: 'security', enabled: true, channels: {} },
          documents: { category: 'documents', enabled: true, channels: {} },
          verification: { category: 'verification', enabled: true, channels: {} },
          sponsorship: { category: 'sponsorship', enabled: true, channels: {} },
          system: { category: 'system', enabled: true, channels: {} },
          marketing: { category: 'marketing', enabled: false, channels: {} },
        },
        eventOverrides: [],
        digestEnabled: false,
        digestFrequency: 'never',
      }

      const result = NotificationPreferences.fromState(state)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.globalEnabled).toBe(false)
        expect(result.value.digestFrequency).toBe('never')
        expect(result.value.digestTime).toBeUndefined()
      }
    })
  })

  describe('shouldNotify', () => {
    let prefs: NotificationPreferences

    beforeEach(() => {
      prefs = NotificationPreferences.createDefault()
    })

    it('should return true for enabled channel and category', () => {
      // Security events are enabled on email by default
      expect(prefs.shouldNotify('login_alert', 'email')).toBe(true)
    })

    it('should return false when global is disabled', () => {
      const result = prefs.setGlobalEnabled(false)
      expect(Result.isOk(result)).toBe(true)

      if (Result.isOk(result)) {
        expect(result.value.shouldNotify('login_alert', 'email')).toBe(false)
      }
    })

    it('should return false when channel is disabled', () => {
      const result = prefs.setChannelPreference('email', { enabled: false })
      expect(Result.isOk(result)).toBe(true)

      if (Result.isOk(result)) {
        expect(result.value.shouldNotify('login_alert', 'email')).toBe(false)
      }
    })

    it('should return false when category is disabled', () => {
      const result = prefs.setCategoryPreference('security', { enabled: false })
      expect(Result.isOk(result)).toBe(true)

      if (Result.isOk(result)) {
        expect(result.value.shouldNotify('login_alert', 'email')).toBe(false)
      }
    })

    it('should respect event-specific override', () => {
      // Set override to disable email for login_alert
      const result = prefs.setEventOverride('login_alert', {
        email: false,
        push: true,
      })
      expect(Result.isOk(result)).toBe(true)

      if (Result.isOk(result)) {
        // Email should be false because of override
        expect(result.value.shouldNotify('login_alert', 'email')).toBe(false)
        // Push should be true because of override
        expect(result.value.shouldNotify('login_alert', 'push')).toBe(true)
      }
    })

    it('should return false when channel not in category preferences', () => {
      // Marketing category has email only enabled
      expect(prefs.shouldNotify('newsletter', 'push')).toBe(false)
    })

    it('should return false for marketing events by default (marketing disabled)', () => {
      expect(prefs.shouldNotify('promotional_offer', 'email')).toBe(false)
    })

    it('should check sms channel status', () => {
      // SMS is disabled by default
      expect(prefs.shouldNotify('login_alert', 'sms')).toBe(false)

      // Enable SMS channel
      const result = prefs.setChannelPreference('sms', { enabled: true })
      if (Result.isOk(result)) {
        // Security category has SMS enabled
        expect(result.value.shouldNotify('login_alert', 'sms')).toBe(true)
      }
    })
  })

  describe('isQuietHours', () => {
    it('should return false when quiet hours not set', () => {
      const prefs = NotificationPreferences.createDefault()
      expect(prefs.isQuietHours('email')).toBe(false)
    })

    it('should return true when within quiet hours', () => {
      const prefs = NotificationPreferences.createDefault()
      const result = prefs.setChannelPreference('email', {
        quietHoursStart: '22:00',
        quietHoursEnd: '08:00',
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        // Test at midnight (within 22:00-08:00)
        const midnight = new Date()
        midnight.setHours(0, 0, 0, 0)
        expect(result.value.isQuietHours('email', midnight)).toBe(true)
      }
    })

    it('should return false when outside quiet hours', () => {
      const prefs = NotificationPreferences.createDefault()
      const result = prefs.setChannelPreference('email', {
        quietHoursStart: '22:00',
        quietHoursEnd: '08:00',
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        // Test at noon (outside 22:00-08:00)
        const noon = new Date()
        noon.setHours(12, 0, 0, 0)
        expect(result.value.isQuietHours('email', noon)).toBe(false)
      }
    })

    it('should handle same-day quiet hours', () => {
      const prefs = NotificationPreferences.createDefault()
      const result = prefs.setChannelPreference('push', {
        quietHoursStart: '09:00',
        quietHoursEnd: '17:00',
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        // Test at 12:00 (within 09:00-17:00)
        const noon = new Date()
        noon.setHours(12, 0, 0, 0)
        expect(result.value.isQuietHours('push', noon)).toBe(true)

        // Test at 20:00 (outside 09:00-17:00)
        const evening = new Date()
        evening.setHours(20, 0, 0, 0)
        expect(result.value.isQuietHours('push', evening)).toBe(false)
      }
    })

    it('should handle overnight quiet hours edge cases', () => {
      const prefs = NotificationPreferences.createDefault()
      const result = prefs.setChannelPreference('sms', {
        quietHoursStart: '23:00',
        quietHoursEnd: '06:00',
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        // Test at 23:30 (within overnight quiet hours)
        const lateNight = new Date()
        lateNight.setHours(23, 30, 0, 0)
        expect(result.value.isQuietHours('sms', lateNight)).toBe(true)

        // Test at 05:00 (within overnight quiet hours)
        const earlyMorning = new Date()
        earlyMorning.setHours(5, 0, 0, 0)
        expect(result.value.isQuietHours('sms', earlyMorning)).toBe(true)

        // Test at 07:00 (outside overnight quiet hours)
        const morning = new Date()
        morning.setHours(7, 0, 0, 0)
        expect(result.value.isQuietHours('sms', morning)).toBe(false)
      }
    })
  })

  describe('setGlobalEnabled', () => {
    it('should update global enabled state', () => {
      const prefs = NotificationPreferences.createDefault()
      expect(prefs.globalEnabled).toBe(true)

      const result = prefs.setGlobalEnabled(false)
      expect(Result.isOk(result)).toBe(true)

      if (Result.isOk(result)) {
        expect(result.value.globalEnabled).toBe(false)
      }
    })

    it('should preserve other preferences when updating global', () => {
      const prefs = NotificationPreferences.createDefault()
      const result = prefs.setGlobalEnabled(false)

      if (Result.isOk(result)) {
        expect(result.value.digestEnabled).toBe(prefs.digestEnabled)
        expect(result.value.digestFrequency).toBe(prefs.digestFrequency)
      }
    })

    it('should preserve immutability of original', () => {
      const prefs = NotificationPreferences.createDefault()
      prefs.setGlobalEnabled(false)

      expect(prefs.globalEnabled).toBe(true) // Original unchanged
    })
  })

  describe('setChannelPreference', () => {
    it('should update channel enabled state', () => {
      const prefs = NotificationPreferences.createDefault()
      const result = prefs.setChannelPreference('sms', { enabled: true })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.channelPreferences.sms.enabled).toBe(true)
      }
    })

    it('should update quiet hours', () => {
      const prefs = NotificationPreferences.createDefault()
      const result = prefs.setChannelPreference('email', {
        quietHoursStart: '21:00',
        quietHoursEnd: '07:00',
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.channelPreferences.email.quietHoursStart).toBe('21:00')
        expect(result.value.channelPreferences.email.quietHoursEnd).toBe('07:00')
      }
    })

    it('should fail for invalid channel', () => {
      const prefs = NotificationPreferences.createDefault()
      const result = prefs.setChannelPreference('invalid' as unknown as Parameters<typeof prefs.setChannelPreference>[0], { enabled: true })

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.message).toContain('Invalid channel')
      }
    })

    it('should preserve existing channel preferences when partial update', () => {
      const prefs = NotificationPreferences.createDefault()

      // First set quiet hours
      const result1 = prefs.setChannelPreference('email', {
        quietHoursStart: '22:00',
        quietHoursEnd: '06:00',
      })

      if (Result.isOk(result1)) {
        // Then disable without specifying quiet hours
        const result2 = result1.value.setChannelPreference('email', {
          enabled: false,
        })

        if (Result.isOk(result2)) {
          expect(result2.value.channelPreferences.email.enabled).toBe(false)
          expect(result2.value.channelPreferences.email.quietHoursStart).toBe('22:00')
        }
      }
    })
  })

  describe('setCategoryPreference', () => {
    it('should update category enabled state', () => {
      const prefs = NotificationPreferences.createDefault()
      const result = prefs.setCategoryPreference('marketing', { enabled: true })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.categoryPreferences.marketing.enabled).toBe(true)
      }
    })

    it('should update category channels', () => {
      const prefs = NotificationPreferences.createDefault()
      const result = prefs.setCategoryPreference('documents', {
        channels: { email: true, push: true, sms: true },
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.categoryPreferences.documents.channels.sms).toBe(true)
      }
    })

    it('should fail for invalid category', () => {
      const prefs = NotificationPreferences.createDefault()
      const result = prefs.setCategoryPreference('invalid' as unknown as Parameters<typeof prefs.setCategoryPreference>[0], { enabled: true })

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.message).toContain('Invalid category')
      }
    })

    it('should preserve category field in updated preference', () => {
      const prefs = NotificationPreferences.createDefault()
      const result = prefs.setCategoryPreference('security', { enabled: false })

      if (Result.isOk(result)) {
        expect(result.value.categoryPreferences.security.category).toBe('security')
      }
    })
  })

  describe('setEventOverride', () => {
    it('should set event override', () => {
      const prefs = NotificationPreferences.createDefault()
      const result = prefs.setEventOverride('login_alert', {
        email: true,
        push: false,
        sms: false,
        in_app: true,
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const overrides = result.value.eventOverrides
        expect(overrides).toHaveLength(1)
        expect(overrides[0].event).toBe('login_alert')
        expect(overrides[0].channels.email).toBe(true)
        expect(overrides[0].channels.push).toBe(false)
      }
    })

    it('should fail for invalid event', () => {
      const prefs = NotificationPreferences.createDefault()
      const result = prefs.setEventOverride('invalid_event' as unknown as NotificationEventType, { email: true })

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.message).toContain('Invalid event')
      }
    })

    it('should replace existing override for same event', () => {
      const prefs = NotificationPreferences.createDefault()
      const result1 = prefs.setEventOverride('login_alert', { email: true })

      if (Result.isOk(result1)) {
        const result2 = result1.value.setEventOverride('login_alert', { email: false })

        if (Result.isOk(result2)) {
          expect(result2.value.eventOverrides).toHaveLength(1)
          expect(result2.value.eventOverrides[0].channels.email).toBe(false)
        }
      }
    })

    it('should allow multiple event overrides', () => {
      const prefs = NotificationPreferences.createDefault()
      const result1 = prefs.setEventOverride('login_alert', { email: true })

      if (Result.isOk(result1)) {
        const result2 = result1.value.setEventOverride('document_uploaded', {
          push: true,
        })

        if (Result.isOk(result2)) {
          expect(result2.value.eventOverrides).toHaveLength(2)
        }
      }
    })
  })

  describe('removeEventOverride', () => {
    it('should remove existing event override', () => {
      const prefs = NotificationPreferences.createDefault()
      const result1 = prefs.setEventOverride('login_alert', { email: true })

      if (Result.isOk(result1)) {
        const result2 = result1.value.removeEventOverride('login_alert')

        expect(Result.isOk(result2)).toBe(true)
        if (Result.isOk(result2)) {
          expect(result2.value.eventOverrides).toHaveLength(0)
        }
      }
    })

    it('should succeed even when removing non-existent override', () => {
      const prefs = NotificationPreferences.createDefault()
      const result = prefs.removeEventOverride('login_alert')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.eventOverrides).toHaveLength(0)
      }
    })

    it('should preserve other overrides when removing one', () => {
      const prefs = NotificationPreferences.createDefault()
      let current = prefs

      const r1 = current.setEventOverride('login_alert', { email: true })
      if (Result.isOk(r1)) current = r1.value

      const r2 = current.setEventOverride('document_uploaded', { push: true })
      if (Result.isOk(r2)) current = r2.value

      const result = current.removeEventOverride('login_alert')
      if (Result.isOk(result)) {
        expect(result.value.eventOverrides).toHaveLength(1)
        expect(result.value.eventOverrides[0].event).toBe('document_uploaded')
      }
    })
  })

  describe('setDigestSettings', () => {
    it('should update digest enabled', () => {
      const prefs = NotificationPreferences.createDefault()
      const result = prefs.setDigestSettings({ enabled: false })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.digestEnabled).toBe(false)
      }
    })

    it('should update digest frequency', () => {
      const prefs = NotificationPreferences.createDefault()
      const result = prefs.setDigestSettings({ frequency: 'weekly' })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.digestFrequency).toBe('weekly')
      }
    })

    it('should update digest time', () => {
      const prefs = NotificationPreferences.createDefault()
      const result = prefs.setDigestSettings({ time: '18:00' })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.digestTime).toBe('18:00')
      }
    })

    it('should fail for invalid time format', () => {
      const prefs = NotificationPreferences.createDefault()
      const result = prefs.setDigestSettings({ time: '25:00' }) // Invalid hour

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.message).toContain('Invalid time format')
      }
    })

    it('should fail for time without colon', () => {
      const prefs = NotificationPreferences.createDefault()
      const result = prefs.setDigestSettings({ time: '0900' })

      expect(Result.isErr(result)).toBe(true)
    })

    it('should accept valid time formats', () => {
      const prefs = NotificationPreferences.createDefault()

      const validTimes = ['00:00', '09:30', '12:00', '23:59']
      for (const time of validTimes) {
        const result = prefs.setDigestSettings({ time })
        expect(Result.isOk(result)).toBe(true)
      }
    })

    it('should update multiple settings at once', () => {
      const prefs = NotificationPreferences.createDefault()
      const result = prefs.setDigestSettings({
        enabled: true,
        frequency: 'weekly',
        time: '10:30',
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.digestEnabled).toBe(true)
        expect(result.value.digestFrequency).toBe('weekly')
        expect(result.value.digestTime).toBe('10:30')
      }
    })

    it('should set frequency to never', () => {
      const prefs = NotificationPreferences.createDefault()
      const result = prefs.setDigestSettings({ frequency: 'never' })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.digestFrequency).toBe('never')
      }
    })
  })

  describe('equals', () => {
    it('should return true for equal preferences', () => {
      const prefs1 = NotificationPreferences.createDefault()
      const prefs2 = NotificationPreferences.createDefault()

      expect(prefs1.equals(prefs2)).toBe(true)
    })

    it('should return false for different global enabled', () => {
      const prefs1 = NotificationPreferences.createDefault()
      const result = prefs1.setGlobalEnabled(false)

      if (Result.isOk(result)) {
        expect(prefs1.equals(result.value)).toBe(false)
      }
    })

    it('should return false for different digest enabled', () => {
      const prefs1 = NotificationPreferences.createDefault()
      const result = prefs1.setDigestSettings({ enabled: false })

      if (Result.isOk(result)) {
        expect(prefs1.equals(result.value)).toBe(false)
      }
    })

    it('should return false for different digest frequency', () => {
      const prefs1 = NotificationPreferences.createDefault()
      const result = prefs1.setDigestSettings({ frequency: 'weekly' })

      if (Result.isOk(result)) {
        expect(prefs1.equals(result.value)).toBe(false)
      }
    })

    it('should return false for different channel preferences', () => {
      const prefs1 = NotificationPreferences.createDefault()
      const result = prefs1.setChannelPreference('sms', { enabled: true })

      if (Result.isOk(result)) {
        expect(prefs1.equals(result.value)).toBe(false)
      }
    })

    it('should return false for different category preferences', () => {
      const prefs1 = NotificationPreferences.createDefault()
      const result = prefs1.setCategoryPreference('marketing', { enabled: true })

      if (Result.isOk(result)) {
        expect(prefs1.equals(result.value)).toBe(false)
      }
    })
  })

  describe('toState', () => {
    it('should serialize to state object', () => {
      const prefs = NotificationPreferences.createDefault()
      const state = prefs.toState()

      expect(state.globalEnabled).toBe(true)
      expect(state.digestEnabled).toBe(true)
      expect(state.digestFrequency).toBe('daily')
      expect(state.digestTime).toBe('09:00')
      expect(state.channelPreferences).toBeDefined()
      expect(state.categoryPreferences).toBeDefined()
      expect(state.eventOverrides).toEqual([])
    })

    it('should include event overrides in state', () => {
      const prefs = NotificationPreferences.createDefault()
      const result = prefs.setEventOverride('login_alert', { email: true })

      if (Result.isOk(result)) {
        const state = result.value.toState()
        expect(state.eventOverrides).toHaveLength(1)
        expect(state.eventOverrides[0].event).toBe('login_alert')
      }
    })
  })

  describe('toJSON', () => {
    it('should return same result as toState', () => {
      const prefs = NotificationPreferences.createDefault()
      const state = prefs.toState()
      const json = prefs.toJSON()

      expect(json).toEqual(state)
    })
  })

  describe('Immutability', () => {
    it('should not mutate original when setting global enabled', () => {
      const original = NotificationPreferences.createDefault()
      const originalGlobal = original.globalEnabled

      original.setGlobalEnabled(!originalGlobal)

      expect(original.globalEnabled).toBe(originalGlobal)
    })

    it('should not mutate original when setting channel preference', () => {
      const original = NotificationPreferences.createDefault()
      const originalSmsEnabled = original.channelPreferences.sms.enabled

      original.setChannelPreference('sms', { enabled: !originalSmsEnabled })

      expect(original.channelPreferences.sms.enabled).toBe(originalSmsEnabled)
    })

    it('should not mutate original when adding event override', () => {
      const original = NotificationPreferences.createDefault()
      const originalOverrideCount = original.eventOverrides.length

      original.setEventOverride('login_alert', { email: true })

      expect(original.eventOverrides.length).toBe(originalOverrideCount)
    })
  })

  describe('Edge Cases', () => {
    it('should handle all notification event types', () => {
      const prefs = NotificationPreferences.createDefault()

      // Test that all events from NOTIFICATION_EVENTS can be used
      const events = Object.keys(NOTIFICATION_EVENTS) as NotificationEventType[]

      for (const event of events) {
        const result = prefs.setEventOverride(event, { email: true })
        expect(Result.isOk(result)).toBe(true)
      }
    })

    it('should handle all channel types', () => {
      const prefs = NotificationPreferences.createDefault()

      for (const channel of NOTIFICATION_CHANNELS) {
        const result = prefs.setChannelPreference(channel, { enabled: true })
        expect(Result.isOk(result)).toBe(true)
      }
    })

    it('should handle all category types', () => {
      const prefs = NotificationPreferences.createDefault()

      for (const category of NOTIFICATION_EVENT_CATEGORIES) {
        const result = prefs.setCategoryPreference(category, { enabled: true })
        expect(Result.isOk(result)).toBe(true)
      }
    })

    it('should handle override with undefined channel value', () => {
      const prefs = NotificationPreferences.createDefault()
      const result = prefs.setEventOverride('login_alert', {
        email: true,
        // push is undefined
      })

      if (Result.isOk(result)) {
        // When checking shouldNotify with override, undefined should return false
        expect(result.value.shouldNotify('login_alert', 'email')).toBe(true)
        // push is undefined in override, so it returns false (from ?? false)
        expect(result.value.shouldNotify('login_alert', 'push')).toBe(false)
      }
    })
  })
})
