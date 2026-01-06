/**
 * PrivacySettings Value Object Tests
 *
 * Comprehensive tests for the PrivacySettings value object that controls
 * visibility and data retention preferences for user accounts.
 */

import { describe, it, expect, beforeEach } from 'vitest'
import {
  PrivacySettings,
  VISIBILITY_LEVELS,
  DATA_RETENTION_PERIODS,
  type DataRetentionPeriod,
  type PrivacySettingsState,
  type ProfileFieldVisibility,
} from '../privacy-settings'
import { Result } from '@/domain/shared/types'

describe('PrivacySettings', () => {
  describe('Constants', () => {
    it('should define visibility levels', () => {
      expect(VISIBILITY_LEVELS).toEqual(['public', 'connections_only', 'private'])
    })

    it('should define data retention periods', () => {
      expect(DATA_RETENTION_PERIODS).toEqual({
        minimum: 30,
        default: 365,
        extended: 730,
        indefinite: -1,
      })
    })
  })

  describe('createDefault', () => {
    it('should create default privacy settings', () => {
      const settings = PrivacySettings.createDefault()

      expect(settings.profileVisibility).toBe('connections_only')
      expect(settings.showInSearchResults).toBe(true)
      expect(settings.allowDirectMessages).toBe(true)
      expect(settings.blockList).toHaveLength(0)
    })

    it('should have correct default field visibility', () => {
      const settings = PrivacySettings.createDefault()
      const fieldVis = settings.fieldVisibility

      expect(fieldVis.email).toBe('private')
      expect(fieldVis.phone).toBe('private')
      expect(fieldVis.fullName).toBe('connections_only')
      expect(fieldVis.profilePhoto).toBe('connections_only')
      expect(fieldVis.location).toBe('private')
      expect(fieldVis.verificationStatus).toBe('connections_only')
    })

    it('should have correct default activity visibility', () => {
      const settings = PrivacySettings.createDefault()
      const activityVis = settings.activityVisibility

      expect(activityVis.loginHistory).toBe(false)
      expect(activityVis.documentActivity).toBe(false)
      expect(activityVis.verificationActivity).toBe(false)
      expect(activityVis.lastSeen).toBe(false)
    })

    it('should have correct default data sharing settings', () => {
      const settings = PrivacySettings.createDefault()
      const dataSharing = settings.dataSharing

      expect(dataSharing.allowAnalytics).toBe(true)
      expect(dataSharing.allowPersonalization).toBe(true)
      expect(dataSharing.allowThirdPartyIntegrations).toBe(false)
      expect(dataSharing.allowDataExport).toBe(true)
    })

    it('should have correct default data retention settings', () => {
      const settings = PrivacySettings.createDefault()
      const retention = settings.dataRetention

      expect(retention.documentRetention).toBe('default')
      expect(retention.activityLogRetention).toBe('default')
      expect(retention.messageRetention).toBe('default')
      expect(retention.deleteAccountDataOnDeactivation).toBe(false)
    })
  })

  describe('fromState', () => {
    it('should reconstitute from valid state', () => {
      const state: PrivacySettingsState = {
        profileVisibility: 'private',
        fieldVisibility: {
          email: 'private',
          phone: 'private',
          fullName: 'private',
          profilePhoto: 'private',
          location: 'private',
          verificationStatus: 'private',
        },
        activityVisibility: {
          loginHistory: true,
          documentActivity: true,
          verificationActivity: true,
          lastSeen: true,
        },
        dataSharing: {
          allowAnalytics: false,
          allowPersonalization: false,
          allowThirdPartyIntegrations: false,
          allowDataExport: true,
        },
        dataRetention: {
          documentRetention: 'minimum',
          activityLogRetention: 'minimum',
          messageRetention: 'minimum',
          deleteAccountDataOnDeactivation: true,
        },
        showInSearchResults: false,
        allowDirectMessages: false,
        blockList: ['user-123', 'user-456'],
      }

      const result = PrivacySettings.fromState(state)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.profileVisibility).toBe('private')
        expect(result.value.showInSearchResults).toBe(false)
        expect(result.value.allowDirectMessages).toBe(false)
        expect(result.value.blockList).toEqual(['user-123', 'user-456'])
      }
    })

    it('should fail for invalid profile visibility', () => {
      const state: PrivacySettingsState = {
        profileVisibility: 'invalid' as unknown as PrivacySettingsState['profileVisibility'],
        fieldVisibility: {
          email: 'private',
          phone: 'private',
          fullName: 'private',
          profilePhoto: 'private',
          location: 'private',
          verificationStatus: 'private',
        },
        activityVisibility: {
          loginHistory: false,
          documentActivity: false,
          verificationActivity: false,
          lastSeen: false,
        },
        dataSharing: {
          allowAnalytics: true,
          allowPersonalization: true,
          allowThirdPartyIntegrations: false,
          allowDataExport: true,
        },
        dataRetention: {
          documentRetention: 'default',
          activityLogRetention: 'default',
          messageRetention: 'default',
          deleteAccountDataOnDeactivation: false,
        },
        showInSearchResults: true,
        allowDirectMessages: true,
        blockList: [],
      }

      const result = PrivacySettings.fromState(state)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.message).toContain('Invalid profile visibility')
      }
    })
  })

  describe('canViewField', () => {
    let settings: PrivacySettings

    beforeEach(() => {
      settings = PrivacySettings.createDefault()
    })

    it('should allow self to view all fields', () => {
      expect(settings.canViewField('email', 'self')).toBe(true)
      expect(settings.canViewField('phone', 'self')).toBe(true)
      expect(settings.canViewField('fullName', 'self')).toBe(true)
    })

    it('should allow connection to view connections_only fields', () => {
      expect(settings.canViewField('fullName', 'connection')).toBe(true)
      expect(settings.canViewField('profilePhoto', 'connection')).toBe(true)
      expect(settings.canViewField('verificationStatus', 'connection')).toBe(true)
    })

    it('should not allow connection to view private fields', () => {
      expect(settings.canViewField('email', 'connection')).toBe(false)
      expect(settings.canViewField('phone', 'connection')).toBe(false)
      expect(settings.canViewField('location', 'connection')).toBe(false)
    })

    it('should not allow public to view private or connections_only fields', () => {
      expect(settings.canViewField('email', 'public')).toBe(false)
      expect(settings.canViewField('fullName', 'public')).toBe(false)
    })

    it('should allow public to view public fields', () => {
      const result = settings.setFieldVisibility('fullName', 'public')

      if (Result.isOk(result)) {
        expect(result.value.canViewField('fullName', 'public')).toBe(true)
        expect(result.value.canViewField('fullName', 'connection')).toBe(true)
        expect(result.value.canViewField('fullName', 'self')).toBe(true)
      }
    })
  })

  describe('isBlocked', () => {
    it('should return false for non-blocked users', () => {
      const settings = PrivacySettings.createDefault()
      expect(settings.isBlocked('user-123')).toBe(false)
    })

    it('should return true for blocked users', () => {
      const settings = PrivacySettings.createDefault()
      const result = settings.blockUser('user-123')

      if (Result.isOk(result)) {
        expect(result.value.isBlocked('user-123')).toBe(true)
      }
    })
  })

  describe('getRetentionDays', () => {
    it('should return correct days for default retention', () => {
      const settings = PrivacySettings.createDefault()

      expect(settings.getRetentionDays('documentRetention')).toBe(365)
      expect(settings.getRetentionDays('activityLogRetention')).toBe(365)
      expect(settings.getRetentionDays('messageRetention')).toBe(365)
    })

    it('should return correct days for minimum retention', () => {
      const result = PrivacySettings.createDefault().setDataRetention({
        documentRetention: 'minimum',
      })

      if (Result.isOk(result)) {
        expect(result.value.getRetentionDays('documentRetention')).toBe(30)
      }
    })

    it('should return correct days for extended retention', () => {
      const result = PrivacySettings.createDefault().setDataRetention({
        documentRetention: 'extended',
      })

      if (Result.isOk(result)) {
        expect(result.value.getRetentionDays('documentRetention')).toBe(730)
      }
    })

    it('should return -1 for indefinite retention', () => {
      const result = PrivacySettings.createDefault().setDataRetention({
        documentRetention: 'indefinite',
      })

      if (Result.isOk(result)) {
        expect(result.value.getRetentionDays('documentRetention')).toBe(-1)
      }
    })
  })

  describe('setProfileVisibility', () => {
    it('should update profile visibility', () => {
      const settings = PrivacySettings.createDefault()
      const result = settings.setProfileVisibility('private')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.profileVisibility).toBe('private')
      }
    })

    it('should update to public', () => {
      const settings = PrivacySettings.createDefault()
      const result = settings.setProfileVisibility('public')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.profileVisibility).toBe('public')
      }
    })

    it('should fail for invalid visibility level', () => {
      const settings = PrivacySettings.createDefault()
      const result = settings.setProfileVisibility('invalid' as unknown as Parameters<typeof settings.setProfileVisibility>[0])

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.message).toContain('Invalid visibility level')
      }
    })

    it('should preserve other settings', () => {
      const settings = PrivacySettings.createDefault()
      const result = settings.setProfileVisibility('private')

      if (Result.isOk(result)) {
        expect(result.value.showInSearchResults).toBe(settings.showInSearchResults)
        expect(result.value.allowDirectMessages).toBe(settings.allowDirectMessages)
      }
    })
  })

  describe('setFieldVisibility', () => {
    it('should update specific field visibility', () => {
      const settings = PrivacySettings.createDefault()
      const result = settings.setFieldVisibility('email', 'public')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.fieldVisibility.email).toBe('public')
      }
    })

    it('should preserve other field visibilities', () => {
      const settings = PrivacySettings.createDefault()
      const result = settings.setFieldVisibility('email', 'public')

      if (Result.isOk(result)) {
        expect(result.value.fieldVisibility.phone).toBe('private') // Unchanged
        expect(result.value.fieldVisibility.fullName).toBe('connections_only') // Unchanged
      }
    })

    it('should fail for invalid visibility level', () => {
      const settings = PrivacySettings.createDefault()
      const result = settings.setFieldVisibility('email', 'invalid' as unknown as Parameters<typeof settings.setFieldVisibility>[1])

      expect(Result.isErr(result)).toBe(true)
    })

    it('should update all field types', () => {
      const settings = PrivacySettings.createDefault()
      const fields: (keyof ProfileFieldVisibility)[] = [
        'email',
        'phone',
        'fullName',
        'profilePhoto',
        'location',
        'verificationStatus',
      ]

      for (const field of fields) {
        const result = settings.setFieldVisibility(field, 'public')
        expect(Result.isOk(result)).toBe(true)
      }
    })
  })

  describe('setActivityVisibility', () => {
    it('should update activity visibility settings', () => {
      const settings = PrivacySettings.createDefault()
      const result = settings.setActivityVisibility({
        loginHistory: true,
        lastSeen: true,
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.activityVisibility.loginHistory).toBe(true)
        expect(result.value.activityVisibility.lastSeen).toBe(true)
        // Unchanged
        expect(result.value.activityVisibility.documentActivity).toBe(false)
        expect(result.value.activityVisibility.verificationActivity).toBe(false)
      }
    })

    it('should handle partial updates', () => {
      const settings = PrivacySettings.createDefault()
      const result = settings.setActivityVisibility({
        documentActivity: true,
      })

      if (Result.isOk(result)) {
        expect(result.value.activityVisibility.documentActivity).toBe(true)
        expect(result.value.activityVisibility.loginHistory).toBe(false) // Unchanged
      }
    })
  })

  describe('setDataSharing', () => {
    it('should update data sharing settings', () => {
      const settings = PrivacySettings.createDefault()
      const result = settings.setDataSharing({
        allowAnalytics: false,
        allowThirdPartyIntegrations: true,
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.dataSharing.allowAnalytics).toBe(false)
        expect(result.value.dataSharing.allowThirdPartyIntegrations).toBe(true)
        // Unchanged
        expect(result.value.dataSharing.allowPersonalization).toBe(true)
        expect(result.value.dataSharing.allowDataExport).toBe(true)
      }
    })

    it('should disable all sharing', () => {
      const settings = PrivacySettings.createDefault()
      const result = settings.setDataSharing({
        allowAnalytics: false,
        allowPersonalization: false,
        allowThirdPartyIntegrations: false,
        allowDataExport: false,
      })

      if (Result.isOk(result)) {
        const sharing = result.value.dataSharing
        expect(sharing.allowAnalytics).toBe(false)
        expect(sharing.allowPersonalization).toBe(false)
        expect(sharing.allowThirdPartyIntegrations).toBe(false)
        expect(sharing.allowDataExport).toBe(false)
      }
    })
  })

  describe('setDataRetention', () => {
    it('should update data retention settings', () => {
      const settings = PrivacySettings.createDefault()
      const result = settings.setDataRetention({
        documentRetention: 'minimum',
        deleteAccountDataOnDeactivation: true,
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.dataRetention.documentRetention).toBe('minimum')
        expect(result.value.dataRetention.deleteAccountDataOnDeactivation).toBe(true)
        // Unchanged
        expect(result.value.dataRetention.activityLogRetention).toBe('default')
        expect(result.value.dataRetention.messageRetention).toBe('default')
      }
    })

    it('should set all retentions to indefinite', () => {
      const settings = PrivacySettings.createDefault()
      const result = settings.setDataRetention({
        documentRetention: 'indefinite',
        activityLogRetention: 'indefinite',
        messageRetention: 'indefinite',
      })

      if (Result.isOk(result)) {
        expect(result.value.getRetentionDays('documentRetention')).toBe(-1)
        expect(result.value.getRetentionDays('activityLogRetention')).toBe(-1)
        expect(result.value.getRetentionDays('messageRetention')).toBe(-1)
      }
    })
  })

  describe('setShowInSearchResults', () => {
    it('should update search visibility', () => {
      const settings = PrivacySettings.createDefault()
      expect(settings.showInSearchResults).toBe(true)

      const result = settings.setShowInSearchResults(false)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.showInSearchResults).toBe(false)
      }
    })
  })

  describe('setAllowDirectMessages', () => {
    it('should update direct messages setting', () => {
      const settings = PrivacySettings.createDefault()
      expect(settings.allowDirectMessages).toBe(true)

      const result = settings.setAllowDirectMessages(false)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.allowDirectMessages).toBe(false)
      }
    })
  })

  describe('blockUser', () => {
    it('should add user to block list', () => {
      const settings = PrivacySettings.createDefault()
      const result = settings.blockUser('user-123')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.blockList).toContain('user-123')
        expect(result.value.isBlocked('user-123')).toBe(true)
      }
    })

    it('should fail for already blocked user', () => {
      const settings = PrivacySettings.createDefault()
      const result1 = settings.blockUser('user-123')

      if (Result.isOk(result1)) {
        const result2 = result1.value.blockUser('user-123')

        expect(Result.isErr(result2)).toBe(true)
        if (Result.isErr(result2)) {
          expect(result2.error.message).toContain('already blocked')
        }
      }
    })

    it('should fail for invalid user ID', () => {
      const settings = PrivacySettings.createDefault()

      const result1 = settings.blockUser('')
      expect(Result.isErr(result1)).toBe(true)

      const result2 = settings.blockUser(null as unknown as string)
      expect(Result.isErr(result2)).toBe(true)
    })

    it('should allow blocking multiple users', () => {
      let current = PrivacySettings.createDefault()

      const r1 = current.blockUser('user-1')
      if (Result.isOk(r1)) current = r1.value

      const r2 = current.blockUser('user-2')
      if (Result.isOk(r2)) current = r2.value

      const r3 = current.blockUser('user-3')
      if (Result.isOk(r3)) current = r3.value

      expect(current.blockList).toHaveLength(3)
      expect(current.isBlocked('user-1')).toBe(true)
      expect(current.isBlocked('user-2')).toBe(true)
      expect(current.isBlocked('user-3')).toBe(true)
    })
  })

  describe('unblockUser', () => {
    it('should remove user from block list', () => {
      const settings = PrivacySettings.createDefault()
      const blockResult = settings.blockUser('user-123')

      if (Result.isOk(blockResult)) {
        const unblockResult = blockResult.value.unblockUser('user-123')

        expect(Result.isOk(unblockResult)).toBe(true)
        if (Result.isOk(unblockResult)) {
          expect(unblockResult.value.blockList).not.toContain('user-123')
          expect(unblockResult.value.isBlocked('user-123')).toBe(false)
        }
      }
    })

    it('should fail for non-blocked user', () => {
      const settings = PrivacySettings.createDefault()
      const result = settings.unblockUser('user-123')

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.message).toContain('not blocked')
      }
    })

    it('should preserve other blocked users', () => {
      let current = PrivacySettings.createDefault()

      const r1 = current.blockUser('user-1')
      if (Result.isOk(r1)) current = r1.value

      const r2 = current.blockUser('user-2')
      if (Result.isOk(r2)) current = r2.value

      const unblockResult = current.unblockUser('user-1')
      if (Result.isOk(unblockResult)) {
        expect(unblockResult.value.blockList).not.toContain('user-1')
        expect(unblockResult.value.blockList).toContain('user-2')
      }
    })
  })

  describe('equals', () => {
    it('should return true for equal settings', () => {
      const settings1 = PrivacySettings.createDefault()
      const settings2 = PrivacySettings.createDefault()

      expect(settings1.equals(settings2)).toBe(true)
    })

    it('should return false for different profile visibility', () => {
      const settings1 = PrivacySettings.createDefault()
      const result = settings1.setProfileVisibility('private')

      if (Result.isOk(result)) {
        expect(settings1.equals(result.value)).toBe(false)
      }
    })

    it('should return false for different showInSearchResults', () => {
      const settings1 = PrivacySettings.createDefault()
      const result = settings1.setShowInSearchResults(false)

      if (Result.isOk(result)) {
        expect(settings1.equals(result.value)).toBe(false)
      }
    })

    it('should return false for different allowDirectMessages', () => {
      const settings1 = PrivacySettings.createDefault()
      const result = settings1.setAllowDirectMessages(false)

      if (Result.isOk(result)) {
        expect(settings1.equals(result.value)).toBe(false)
      }
    })

    it('should return false for different block lists', () => {
      const settings1 = PrivacySettings.createDefault()
      const result = settings1.blockUser('user-123')

      if (Result.isOk(result)) {
        expect(settings1.equals(result.value)).toBe(false)
      }
    })

    it('should return false for different field visibility', () => {
      const settings1 = PrivacySettings.createDefault()
      const result = settings1.setFieldVisibility('email', 'public')

      if (Result.isOk(result)) {
        expect(settings1.equals(result.value)).toBe(false)
      }
    })

    it('should return false for different data sharing', () => {
      const settings1 = PrivacySettings.createDefault()
      const result = settings1.setDataSharing({ allowAnalytics: false })

      if (Result.isOk(result)) {
        expect(settings1.equals(result.value)).toBe(false)
      }
    })
  })

  describe('toState', () => {
    it('should serialize to state object', () => {
      const settings = PrivacySettings.createDefault()
      const state = settings.toState()

      expect(state.profileVisibility).toBe('connections_only')
      expect(state.showInSearchResults).toBe(true)
      expect(state.allowDirectMessages).toBe(true)
      expect(state.blockList).toEqual([])
      expect(state.fieldVisibility).toBeDefined()
      expect(state.activityVisibility).toBeDefined()
      expect(state.dataSharing).toBeDefined()
      expect(state.dataRetention).toBeDefined()
    })

    it('should include block list in state', () => {
      const settings = PrivacySettings.createDefault()
      const result = settings.blockUser('user-123')

      if (Result.isOk(result)) {
        const state = result.value.toState()
        expect(state.blockList).toContain('user-123')
      }
    })
  })

  describe('toJSON', () => {
    it('should return same result as toState', () => {
      const settings = PrivacySettings.createDefault()
      const state = settings.toState()
      const json = settings.toJSON()

      expect(json).toEqual(state)
    })
  })

  describe('Immutability', () => {
    it('should return copy of fieldVisibility', () => {
      const settings = PrivacySettings.createDefault()
      const fieldVis1 = settings.fieldVisibility
      const fieldVis2 = settings.fieldVisibility

      expect(fieldVis1).toEqual(fieldVis2)
      expect(fieldVis1).not.toBe(fieldVis2) // Different objects
    })

    it('should return copy of activityVisibility', () => {
      const settings = PrivacySettings.createDefault()
      const actVis1 = settings.activityVisibility
      const actVis2 = settings.activityVisibility

      expect(actVis1).toEqual(actVis2)
      expect(actVis1).not.toBe(actVis2)
    })

    it('should return copy of dataSharing', () => {
      const settings = PrivacySettings.createDefault()
      const ds1 = settings.dataSharing
      const ds2 = settings.dataSharing

      expect(ds1).toEqual(ds2)
      expect(ds1).not.toBe(ds2)
    })

    it('should return copy of dataRetention', () => {
      const settings = PrivacySettings.createDefault()
      const dr1 = settings.dataRetention
      const dr2 = settings.dataRetention

      expect(dr1).toEqual(dr2)
      expect(dr1).not.toBe(dr2)
    })

    it('should not mutate original when updating', () => {
      const original = PrivacySettings.createDefault()
      const originalVisibility = original.profileVisibility

      original.setProfileVisibility('private')

      expect(original.profileVisibility).toBe(originalVisibility)
    })
  })

  describe('Edge Cases', () => {
    it('should handle all visibility levels for profile', () => {
      const settings = PrivacySettings.createDefault()

      for (const level of VISIBILITY_LEVELS) {
        const result = settings.setProfileVisibility(level)
        expect(Result.isOk(result)).toBe(true)
      }
    })

    it('should handle all visibility levels for each field', () => {
      const settings = PrivacySettings.createDefault()
      const fields: (keyof ProfileFieldVisibility)[] = [
        'email',
        'phone',
        'fullName',
        'profilePhoto',
        'location',
        'verificationStatus',
      ]

      for (const field of fields) {
        for (const level of VISIBILITY_LEVELS) {
          const result = settings.setFieldVisibility(field, level)
          expect(Result.isOk(result)).toBe(true)
        }
      }
    })

    it('should handle all retention periods', () => {
      const settings = PrivacySettings.createDefault()
      const periods: DataRetentionPeriod[] = [
        'minimum',
        'default',
        'extended',
        'indefinite',
      ]

      for (const period of periods) {
        const result = settings.setDataRetention({
          documentRetention: period,
          activityLogRetention: period,
          messageRetention: period,
        })
        expect(Result.isOk(result)).toBe(true)
      }
    })

    it('should handle empty updates gracefully', () => {
      const settings = PrivacySettings.createDefault()

      const result1 = settings.setActivityVisibility({})
      expect(Result.isOk(result1)).toBe(true)

      const result2 = settings.setDataSharing({})
      expect(Result.isOk(result2)).toBe(true)

      const result3 = settings.setDataRetention({})
      expect(Result.isOk(result3)).toBe(true)
    })
  })
})
