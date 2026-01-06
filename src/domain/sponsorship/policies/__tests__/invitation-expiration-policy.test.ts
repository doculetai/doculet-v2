import { describe, it, expect } from 'vitest'
import {
  InvitationExpirationPolicy,
  InvitationExpirationContext,
  InvitationType,
  InvitationPriority,
} from '../invitation-expiration-policy'
import { Result } from '@/domain/shared/types'

/**
 * Helper function to create a date relative to now
 */
const daysAgo = (days: number, baseDate: Date = new Date()): Date => {
  const date = new Date(baseDate)
  date.setDate(date.getDate() - days)
  return date
}

/**
 * Helper function to create a date in the future
 */
const _daysFromNow = (days: number, baseDate: Date = new Date()): Date => {
  const date = new Date(baseDate)
  date.setDate(date.getDate() + days)
  return date
}

/**
 * Helper function to create a valid base context for testing
 */
const createBaseContext = (
  overrides: Partial<InvitationExpirationContext> = {}
): InvitationExpirationContext => {
  const currentDate = new Date('2025-01-15T12:00:00Z')
  return {
    invitationType: 'sponsorship',
    sentAt: daysAgo(3, currentDate),
    priority: 'normal',
    hasBeenViewed: false,
    remindersSent: 0,
    recipientHasAccount: true,
    recipientAccountStatus: 'active',
    senderSubscriptionTier: 'basic',
    isReinvitation: false,
    previousInvitationCount: 0,
    hasExternalDeadline: false,
    currentDate,
    ...overrides,
  }
}

describe('InvitationExpirationPolicy', () => {
  describe('evaluate', () => {
    describe('base expiration days by invitation type', () => {
      it('should calculate 14 days for sponsorship invitations', () => {
        const context = createBaseContext({
          invitationType: 'sponsorship',
          sentAt: new Date('2025-01-15T12:00:00Z'),
          currentDate: new Date('2025-01-15T12:00:00Z'),
          senderSubscriptionTier: 'free', // No bonus
        })
        const result = InvitationExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          // 14 base days, no tier bonus
          const expectedExpiration = new Date('2025-01-29T12:00:00Z')
          expect(result.value.expirationDate.toDateString()).toBe(expectedExpiration.toDateString())
        }
      })

      it('should calculate 7 days for student_request invitations', () => {
        const context = createBaseContext({
          invitationType: 'student_request',
          sentAt: new Date('2025-01-15T12:00:00Z'),
          currentDate: new Date('2025-01-15T12:00:00Z'),
          senderSubscriptionTier: 'free',
        })
        const result = InvitationExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const expectedExpiration = new Date('2025-01-22T12:00:00Z')
          expect(result.value.expirationDate.toDateString()).toBe(expectedExpiration.toDateString())
        }
      })

      it('should calculate 3 days for attestation invitations', () => {
        const context = createBaseContext({
          invitationType: 'attestation',
          sentAt: new Date('2025-01-15T12:00:00Z'),
          currentDate: new Date('2025-01-15T12:00:00Z'),
          senderSubscriptionTier: 'free',
        })
        const result = InvitationExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const expectedExpiration = new Date('2025-01-18T12:00:00Z')
          expect(result.value.expirationDate.toDateString()).toBe(expectedExpiration.toDateString())
        }
      })

      it('should calculate 30 days for organization_member invitations', () => {
        const context = createBaseContext({
          invitationType: 'organization_member',
          sentAt: new Date('2025-01-15T12:00:00Z'),
          currentDate: new Date('2025-01-15T12:00:00Z'),
          senderSubscriptionTier: 'free',
        })
        const result = InvitationExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const expectedExpiration = new Date('2025-02-14T12:00:00Z')
          expect(result.value.expirationDate.toDateString()).toBe(expectedExpiration.toDateString())
        }
      })

      it('should calculate 30 days for referral invitations', () => {
        const context = createBaseContext({
          invitationType: 'referral',
          sentAt: new Date('2025-01-15T12:00:00Z'),
          currentDate: new Date('2025-01-15T12:00:00Z'),
          senderSubscriptionTier: 'free',
        })
        const result = InvitationExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const expectedExpiration = new Date('2025-02-14T12:00:00Z')
          expect(result.value.expirationDate.toDateString()).toBe(expectedExpiration.toDateString())
        }
      })
    })

    describe('priority multipliers', () => {
      it('should apply 1.0x multiplier for normal priority', () => {
        const context = createBaseContext({
          invitationType: 'sponsorship', // 14 days base
          priority: 'normal',
          senderSubscriptionTier: 'free',
          sentAt: new Date('2025-01-15T12:00:00Z'),
          currentDate: new Date('2025-01-15T12:00:00Z'),
        })
        const result = InvitationExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.daysUntilExpiration).toBe(14)
        }
      })

      it('should apply 0.75x multiplier for high priority', () => {
        const context = createBaseContext({
          invitationType: 'sponsorship', // 14 days base
          priority: 'high',
          senderSubscriptionTier: 'free',
          sentAt: new Date('2025-01-15T12:00:00Z'),
          currentDate: new Date('2025-01-15T12:00:00Z'),
        })
        const result = InvitationExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          // 14 * 0.75 = 10.5, rounded up = 11
          expect(result.value.daysUntilExpiration).toBe(11)
        }
      })

      it('should apply 0.5x multiplier for urgent priority', () => {
        const context = createBaseContext({
          invitationType: 'sponsorship', // 14 days base
          priority: 'urgent',
          senderSubscriptionTier: 'free',
          sentAt: new Date('2025-01-15T12:00:00Z'),
          currentDate: new Date('2025-01-15T12:00:00Z'),
        })
        const result = InvitationExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          // 14 * 0.5 = 7
          expect(result.value.daysUntilExpiration).toBe(7)
        }
      })
    })

    describe('subscription tier bonuses', () => {
      it('should add 0 days for free tier', () => {
        const context = createBaseContext({
          invitationType: 'student_request', // 7 days base
          senderSubscriptionTier: 'free',
          priority: 'normal',
          sentAt: new Date('2025-01-15T12:00:00Z'),
          currentDate: new Date('2025-01-15T12:00:00Z'),
        })
        const result = InvitationExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.daysUntilExpiration).toBe(7)
        }
      })

      it('should add 3 days for basic tier', () => {
        const context = createBaseContext({
          invitationType: 'student_request', // 7 days base
          senderSubscriptionTier: 'basic',
          priority: 'normal',
          sentAt: new Date('2025-01-15T12:00:00Z'),
          currentDate: new Date('2025-01-15T12:00:00Z'),
        })
        const result = InvitationExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.daysUntilExpiration).toBe(10) // 7 + 3
        }
      })

      it('should add 7 days for pro tier', () => {
        const context = createBaseContext({
          invitationType: 'student_request', // 7 days base
          senderSubscriptionTier: 'pro',
          priority: 'normal',
          sentAt: new Date('2025-01-15T12:00:00Z'),
          currentDate: new Date('2025-01-15T12:00:00Z'),
        })
        const result = InvitationExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.daysUntilExpiration).toBe(14) // 7 + 7
        }
      })

      it('should add 14 days for enterprise tier', () => {
        const context = createBaseContext({
          invitationType: 'student_request', // 7 days base
          senderSubscriptionTier: 'enterprise',
          priority: 'normal',
          sentAt: new Date('2025-01-15T12:00:00Z'),
          currentDate: new Date('2025-01-15T12:00:00Z'),
        })
        const result = InvitationExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.daysUntilExpiration).toBe(21) // 7 + 14
        }
      })
    })

    describe('re-invitation reduction', () => {
      it('should reduce days by 25% for re-invitations', () => {
        const context = createBaseContext({
          invitationType: 'sponsorship', // 14 days base
          isReinvitation: true,
          senderSubscriptionTier: 'free',
          priority: 'normal',
          sentAt: new Date('2025-01-15T12:00:00Z'),
          currentDate: new Date('2025-01-15T12:00:00Z'),
        })
        const result = InvitationExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          // 14 * 0.75 = 10.5, rounded up = 11
          expect(result.value.daysUntilExpiration).toBe(11)
        }
      })

      it('should not reduce days for first invitation', () => {
        const context = createBaseContext({
          invitationType: 'sponsorship',
          isReinvitation: false,
          senderSubscriptionTier: 'free',
          priority: 'normal',
          sentAt: new Date('2025-01-15T12:00:00Z'),
          currentDate: new Date('2025-01-15T12:00:00Z'),
        })
        const result = InvitationExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.daysUntilExpiration).toBe(14)
        }
      })
    })

    describe('multiple previous invitations reduction', () => {
      it('should reduce by 50% when 3+ previous invitations exist', () => {
        const context = createBaseContext({
          invitationType: 'sponsorship', // 14 days base
          previousInvitationCount: 3,
          senderSubscriptionTier: 'free',
          priority: 'normal',
          sentAt: new Date('2025-01-15T12:00:00Z'),
          currentDate: new Date('2025-01-15T12:00:00Z'),
        })
        const result = InvitationExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          // 14 * 0.5 = 7
          expect(result.value.daysUntilExpiration).toBe(7)
        }
      })

      it('should not reduce when fewer than 3 previous invitations', () => {
        const context = createBaseContext({
          invitationType: 'sponsorship',
          previousInvitationCount: 2,
          senderSubscriptionTier: 'free',
          priority: 'normal',
          sentAt: new Date('2025-01-15T12:00:00Z'),
          currentDate: new Date('2025-01-15T12:00:00Z'),
        })
        const result = InvitationExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.daysUntilExpiration).toBe(14)
        }
      })
    })

    describe('minimum expiration days', () => {
      it('should enforce minimum of 2 days expiration', () => {
        const context = createBaseContext({
          invitationType: 'attestation', // 3 days base
          priority: 'urgent', // 0.5x = 1.5
          isReinvitation: true, // 0.75x
          previousInvitationCount: 3, // 0.5x
          senderSubscriptionTier: 'free',
          sentAt: new Date('2025-01-15T12:00:00Z'),
          currentDate: new Date('2025-01-15T12:00:00Z'),
        })
        const result = InvitationExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          // Should be capped at minimum 2 days
          expect(result.value.daysUntilExpiration).toBeGreaterThanOrEqual(2)
        }
      })
    })

    describe('custom expiration override', () => {
      it('should use custom expiration days when set', () => {
        const context = createBaseContext({
          invitationType: 'sponsorship', // 14 days base
          customExpirationDays: 5,
          senderSubscriptionTier: 'enterprise', // +14 normally
          priority: 'normal',
          sentAt: new Date('2025-01-15T12:00:00Z'),
          currentDate: new Date('2025-01-15T12:00:00Z'),
        })
        const result = InvitationExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.daysUntilExpiration).toBe(5)
        }
      })
    })

    describe('external deadline adjustment', () => {
      it('should cap expiration before external deadline', () => {
        const context = createBaseContext({
          invitationType: 'organization_member', // 30 days base
          hasExternalDeadline: true,
          externalDeadline: new Date('2025-01-25T12:00:00Z'), // 10 days from sent
          sentAt: new Date('2025-01-15T12:00:00Z'),
          currentDate: new Date('2025-01-15T12:00:00Z'),
          senderSubscriptionTier: 'free',
        })
        const result = InvitationExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          // Should expire 1 day before external deadline (10 - 1 = 9)
          expect(result.value.daysUntilExpiration).toBe(9)
        }
      })

      it('should allow at least 3 days even with tight deadline', () => {
        const context = createBaseContext({
          invitationType: 'organization_member',
          hasExternalDeadline: true,
          externalDeadline: new Date('2025-01-16T12:00:00Z'), // 1 day from sent
          sentAt: new Date('2025-01-15T12:00:00Z'),
          currentDate: new Date('2025-01-15T12:00:00Z'),
          senderSubscriptionTier: 'free',
        })
        const result = InvitationExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.daysUntilExpiration).toBeGreaterThanOrEqual(3)
        }
      })
    })

    describe('expiration status', () => {
      it('should mark invitation as not expired when before expiration date', () => {
        const context = createBaseContext({
          sentAt: new Date('2025-01-10T12:00:00Z'),
          currentDate: new Date('2025-01-15T12:00:00Z'), // 5 days after sent
          invitationType: 'sponsorship', // 14 days base
          senderSubscriptionTier: 'free',
        })
        const result = InvitationExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isExpired).toBe(false)
          expect(result.value.daysUntilExpiration).toBe(9) // 14 - 5
        }
      })

      it('should mark invitation as expired when past expiration date', () => {
        const context = createBaseContext({
          sentAt: new Date('2025-01-01T12:00:00Z'),
          currentDate: new Date('2025-01-20T12:00:00Z'), // 19 days after sent
          invitationType: 'sponsorship', // 14 days base
          senderSubscriptionTier: 'free',
        })
        const result = InvitationExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isExpired).toBe(true)
          expect(result.value.daysUntilExpiration).toBe(0) // Capped at 0
        }
      })

      it('should provide grace period end when expired', () => {
        const context = createBaseContext({
          sentAt: new Date('2025-01-01T12:00:00Z'),
          currentDate: new Date('2025-01-16T12:00:00Z'), // 15 days after sent, 1 day past expiration
          invitationType: 'sponsorship',
          senderSubscriptionTier: 'free',
        })
        const result = InvitationExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isExpired).toBe(true)
          expect(result.value.gracePeriodEnd).toBeDefined()
          // Grace period is 2 days after expiration
          const expectedGracePeriodEnd = new Date('2025-01-17T12:00:00Z')
          expect(result.value.gracePeriodEnd?.toDateString()).toBe(
            expectedGracePeriodEnd.toDateString()
          )
        }
      })

      it('should not provide grace period when not expired', () => {
        const context = createBaseContext({
          sentAt: new Date('2025-01-10T12:00:00Z'),
          currentDate: new Date('2025-01-15T12:00:00Z'),
          invitationType: 'sponsorship',
          senderSubscriptionTier: 'free',
        })
        const result = InvitationExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isExpired).toBe(false)
          expect(result.value.gracePeriodEnd).toBeUndefined()
        }
      })
    })

    describe('extension eligibility', () => {
      it('should allow extension when not expired', () => {
        const context = createBaseContext({
          sentAt: new Date('2025-01-10T12:00:00Z'),
          currentDate: new Date('2025-01-15T12:00:00Z'),
          senderSubscriptionTier: 'basic',
        })
        const result = InvitationExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.canExtend).toBe(true)
        }
      })

      it('should not allow extension when expired', () => {
        const context = createBaseContext({
          sentAt: new Date('2025-01-01T12:00:00Z'),
          currentDate: new Date('2025-01-20T12:00:00Z'),
          senderSubscriptionTier: 'basic',
        })
        const result = InvitationExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.canExtend).toBe(false)
          expect(result.value.maxExtensionDays).toBe(0)
        }
      })

      it('should not allow extension when 5+ previous invitations', () => {
        const context = createBaseContext({
          previousInvitationCount: 5,
          senderSubscriptionTier: 'enterprise',
        })
        const result = InvitationExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.canExtend).toBe(false)
          expect(result.value.maxExtensionDays).toBe(0)
        }
      })

      it('should not allow extension when custom expiration is set', () => {
        const context = createBaseContext({
          customExpirationDays: 10,
          senderSubscriptionTier: 'pro',
        })
        const result = InvitationExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.canExtend).toBe(false)
          expect(result.value.maxExtensionDays).toBe(0)
        }
      })
    })

    describe('reminder status', () => {
      it('should not send reminder when expired', () => {
        const context = createBaseContext({
          sentAt: new Date('2025-01-01T12:00:00Z'),
          currentDate: new Date('2025-01-20T12:00:00Z'),
          remindersSent: 0,
        })
        const result = InvitationExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.shouldSendReminder).toBe(false)
        }
      })

      it('should not send reminder when max reminders reached (3)', () => {
        const context = createBaseContext({
          remindersSent: 3,
        })
        const result = InvitationExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.shouldSendReminder).toBe(false)
        }
      })

      it('should reduce reminders if recipient has viewed and 1+ reminders sent', () => {
        const currentDate = new Date('2025-01-15T12:00:00Z')
        const context = createBaseContext({
          hasBeenViewed: true,
          firstViewedAt: daysAgo(1, currentDate),
          remindersSent: 1,
          currentDate,
          sentAt: daysAgo(10, currentDate),
          invitationType: 'sponsorship',
          senderSubscriptionTier: 'free',
        })
        const result = InvitationExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          // Should not send reminder since viewed and 1 reminder already sent
          expect(result.value.shouldSendReminder).toBe(false)
        }
      })
    })

    describe('warning date', () => {
      it('should set warning date 3 days before expiration', () => {
        const context = createBaseContext({
          sentAt: new Date('2025-01-15T12:00:00Z'),
          currentDate: new Date('2025-01-15T12:00:00Z'),
          invitationType: 'sponsorship', // 14 days base
          senderSubscriptionTier: 'free',
        })
        const result = InvitationExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          // Expiration is Jan 29, warning should be Jan 26
          const expectedWarningDate = new Date('2025-01-26T12:00:00Z')
          expect(result.value.warningDate.toDateString()).toBe(expectedWarningDate.toDateString())
        }
      })
    })

    describe('reason generation', () => {
      it('should generate urgent message when expiring today', () => {
        const context = createBaseContext({
          sentAt: new Date('2025-01-01T12:00:00Z'),
          currentDate: new Date('2025-01-15T12:00:00Z'), // 14 days = expiration day
          invitationType: 'sponsorship',
          senderSubscriptionTier: 'free',
        })
        const result = InvitationExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.reason).toContain('today')
          expect(result.value.reason).toContain('immediately')
        }
      })

      it('should generate urgent message when expiring tomorrow', () => {
        const context = createBaseContext({
          sentAt: new Date('2025-01-01T12:00:00Z'),
          currentDate: new Date('2025-01-14T12:00:00Z'), // 1 day until expiration
          invitationType: 'sponsorship',
          senderSubscriptionTier: 'free',
        })
        const result = InvitationExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.reason).toContain('tomorrow')
        }
      })

      it('should generate warning message when 2-3 days remaining', () => {
        const context = createBaseContext({
          sentAt: new Date('2025-01-01T12:00:00Z'),
          currentDate: new Date('2025-01-13T12:00:00Z'), // 2 days until expiration
          invitationType: 'sponsorship',
          senderSubscriptionTier: 'free',
        })
        const result = InvitationExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.reason).toContain('2 days')
          expect(result.value.reason).toContain('respond soon')
        }
      })

      it('should generate expired message with grace period', () => {
        const context = createBaseContext({
          sentAt: new Date('2025-01-01T12:00:00Z'),
          currentDate: new Date('2025-01-16T12:00:00Z'), // In grace period
          invitationType: 'sponsorship',
          senderSubscriptionTier: 'free',
        })
        const result = InvitationExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.reason).toContain('expired')
          expect(result.value.reason).toContain('Grace period')
        }
      })

      it('should generate expired message without grace period when past grace', () => {
        const context = createBaseContext({
          sentAt: new Date('2025-01-01T12:00:00Z'),
          currentDate: new Date('2025-01-20T12:00:00Z'), // Well past expiration
          invitationType: 'sponsorship',
          senderSubscriptionTier: 'free',
        })
        const result = InvitationExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.reason).toContain('expired')
          expect(result.value.reason).toContain('new invitation')
        }
      })

      it('should generate normal message when plenty of time remaining', () => {
        const context = createBaseContext({
          sentAt: new Date('2025-01-15T12:00:00Z'),
          currentDate: new Date('2025-01-15T12:00:00Z'),
          invitationType: 'sponsorship',
          senderSubscriptionTier: 'free',
        })
        const result = InvitationExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.reason).toContain('14 days from now')
        }
      })
    })

    describe('policy applied description', () => {
      it('should describe base type and days', () => {
        const context = createBaseContext({
          invitationType: 'sponsorship',
          priority: 'normal',
          senderSubscriptionTier: 'free',
        })
        const result = InvitationExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.policyApplied).toContain('sponsorship')
          expect(result.value.policyApplied).toContain('14 base days')
        }
      })

      it('should include priority when not normal', () => {
        const context = createBaseContext({
          priority: 'high',
        })
        const result = InvitationExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.policyApplied).toContain('high priority')
          expect(result.value.policyApplied).toContain('0.75x')
        }
      })

      it('should include tier bonus when applicable', () => {
        const context = createBaseContext({
          senderSubscriptionTier: 'pro',
        })
        const result = InvitationExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.policyApplied).toContain('+7')
          expect(result.value.policyApplied).toContain('pro bonus')
        }
      })

      it('should include re-invitation reduction', () => {
        const context = createBaseContext({
          isReinvitation: true,
        })
        const result = InvitationExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.policyApplied).toContain('re-invitation reduction')
        }
      })
    })

    describe('recommendations', () => {
      it('should recommend immediate response in grace period', () => {
        // sponsorship (14) + free tier (0) = 14 days, expires Jan 15
        // currentDate Jan 16 = 1 day into grace period (grace = 2 days)
        const context = createBaseContext({
          sentAt: new Date('2025-01-01T12:00:00Z'),
          currentDate: new Date('2025-01-16T12:00:00Z'), // 1 day into grace
          senderSubscriptionTier: 'free', // No bonus days
        })
        const result = InvitationExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isExpired).toBe(true)
          expect(result.value.recommendations).toContain(
            'Respond immediately - invitation is in grace period'
          )
        }
      })

      it('should recommend new invitation when fully expired', () => {
        // sponsorship (14) + free tier (0) = 14 days, expires Jan 15
        // grace period ends Jan 17, currentDate Jan 20 = past grace
        const context = createBaseContext({
          sentAt: new Date('2025-01-01T12:00:00Z'),
          currentDate: new Date('2025-01-20T12:00:00Z'), // Well past expiration and grace
          senderSubscriptionTier: 'free', // No bonus days
        })
        const result = InvitationExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isExpired).toBe(true)
          expect(result.value.recommendations).toContain(
            'Request a new invitation from the sender'
          )
        }
      })

      it('should recommend responding today when 1 day remaining', () => {
        // sponsorship (14) + free tier (0) = 14 days, expires Jan 15
        // currentDate Jan 14 = 1 day remaining
        const context = createBaseContext({
          sentAt: new Date('2025-01-01T12:00:00Z'),
          currentDate: new Date('2025-01-14T12:00:00Z'), // 1 day until expiration
          senderSubscriptionTier: 'free', // No bonus days
        })
        const result = InvitationExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isExpired).toBe(false)
          expect(result.value.daysUntilExpiration).toBe(1)
          expect(result.value.recommendations).toContain('Respond today to avoid expiration')
        }
      })

      it('should recommend responding soon when 2-3 days remaining', () => {
        // sponsorship (14) + free tier (0) = 14 days, expires Jan 15
        // currentDate Jan 12 = 3 days remaining
        const context = createBaseContext({
          sentAt: new Date('2025-01-01T12:00:00Z'),
          currentDate: new Date('2025-01-12T12:00:00Z'), // 3 days until expiration
          senderSubscriptionTier: 'free', // No bonus days
        })
        const result = InvitationExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isExpired).toBe(false)
          expect(result.value.daysUntilExpiration).toBe(3)
          expect(result.value.recommendations).toContain(
            'Review and respond to the invitation soon'
          )
        }
      })

      it('should recommend creating account when recipient has no account', () => {
        const context = createBaseContext({
          recipientHasAccount: false,
        })
        const result = InvitationExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.recommendations).toContain(
            'Create an account to accept this invitation'
          )
        }
      })

      it('should remind about multiple previous invitations', () => {
        const context = createBaseContext({
          previousInvitationCount: 2,
        })
        const result = InvitationExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.recommendations).toContain(
            'This is a reminder - please respond to avoid missing the deadline'
          )
        }
      })

      it('should limit recommendations to 3', () => {
        const context = createBaseContext({
          sentAt: new Date('2025-01-01T12:00:00Z'),
          currentDate: new Date('2025-01-14T12:00:00Z'),
          recipientHasAccount: false,
          previousInvitationCount: 2,
        })
        const result = InvitationExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.recommendations.length).toBeLessThanOrEqual(3)
        }
      })
    })

    describe('combined factors', () => {
      it('should apply multiple factors correctly', () => {
        const context = createBaseContext({
          invitationType: 'organization_member', // 30 days base
          priority: 'high', // 0.75x = 22.5 -> 23
          senderSubscriptionTier: 'basic', // +3 = 26
          isReinvitation: true, // 0.75x = 19.5 -> 20
          sentAt: new Date('2025-01-15T12:00:00Z'),
          currentDate: new Date('2025-01-15T12:00:00Z'),
        })
        const result = InvitationExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          // Base: 30, priority: 23, tier: 26, reinvitation: 20
          expect(result.value.daysUntilExpiration).toBe(20)
        }
      })
    })
  })

  describe('calculateOptimalSendTime', () => {
    it('should recommend immediate send for attestation type', () => {
      const result = InvitationExpirationPolicy.calculateOptimalSendTime('attestation')

      expect(result.reason).toContain('immediately')
      expect(result.reason).toContain('short deadlines')
    })

    it('should recommend business hours for other types', () => {
      const result = InvitationExpirationPolicy.calculateOptimalSendTime('sponsorship')

      expect(result.reason).toContain('business hours')
      expect(result.reason).toContain('response rate')
    })

    it('should return a recommended time', () => {
      const result = InvitationExpirationPolicy.calculateOptimalSendTime('referral')

      expect(result.recommendedTime).toBeInstanceOf(Date)
    })
  })

  describe('getBaseExpirationDays', () => {
    it('should return base expiration days for all types', () => {
      const days = InvitationExpirationPolicy.getBaseExpirationDays()

      expect(days.sponsorship).toBe(14)
      expect(days.student_request).toBe(7)
      expect(days.attestation).toBe(3)
      expect(days.organization_member).toBe(30)
      expect(days.referral).toBe(30)
    })

    it('should return a copy (not mutable)', () => {
      const days = InvitationExpirationPolicy.getBaseExpirationDays()
      days.sponsorship = 999

      const freshDays = InvitationExpirationPolicy.getBaseExpirationDays()
      expect(freshDays.sponsorship).toBe(14)
    })
  })

  describe('getReminderSchedule', () => {
    it('should return reminder schedule', () => {
      const schedule = InvitationExpirationPolicy.getReminderSchedule()

      expect(schedule).toEqual([7, 3, 1])
    })

    it('should return a copy (not mutable)', () => {
      const schedule = InvitationExpirationPolicy.getReminderSchedule()
      schedule.push(999)

      const freshSchedule = InvitationExpirationPolicy.getReminderSchedule()
      expect(freshSchedule).toEqual([7, 3, 1])
    })
  })

  describe('edge cases', () => {
    it('should handle invitation sent today', () => {
      const currentDate = new Date('2025-01-15T12:00:00Z')
      const context = createBaseContext({
        sentAt: currentDate,
        currentDate,
        invitationType: 'sponsorship',
        senderSubscriptionTier: 'free',
      })
      const result = InvitationExpirationPolicy.evaluate(context)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.isExpired).toBe(false)
        expect(result.value.daysUntilExpiration).toBe(14)
      }
    })

    it('should handle currentDate not provided (uses system date)', () => {
      const context = createBaseContext({
        currentDate: undefined,
      })
      // Remove currentDate to test default
      delete (context as Partial<InvitationExpirationContext>).currentDate

      const result = InvitationExpirationPolicy.evaluate(context)

      expect(Result.isOk(result)).toBe(true)
    })

    it('should handle all invitation types', () => {
      const types: InvitationType[] = [
        'sponsorship',
        'student_request',
        'attestation',
        'organization_member',
        'referral',
      ]

      types.forEach((type) => {
        const context = createBaseContext({ invitationType: type })
        const result = InvitationExpirationPolicy.evaluate(context)
        expect(Result.isOk(result)).toBe(true)
      })
    })

    it('should handle all priority levels', () => {
      const priorities: InvitationPriority[] = ['normal', 'high', 'urgent']

      priorities.forEach((priority) => {
        const context = createBaseContext({ priority })
        const result = InvitationExpirationPolicy.evaluate(context)
        expect(Result.isOk(result)).toBe(true)
      })
    })

    it('should handle all subscription tiers', () => {
      const tiers: Array<'free' | 'basic' | 'pro' | 'enterprise'> = [
        'free',
        'basic',
        'pro',
        'enterprise',
      ]

      tiers.forEach((tier) => {
        const context = createBaseContext({ senderSubscriptionTier: tier })
        const result = InvitationExpirationPolicy.evaluate(context)
        expect(Result.isOk(result)).toBe(true)
      })
    })
  })
})
