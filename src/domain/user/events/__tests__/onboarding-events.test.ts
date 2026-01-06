/**
 * Onboarding Domain Events Tests
 *
 * Comprehensive tests for the onboarding-related domain events.
 * Tests event creation, payload structure, and serialization.
 */

import { describe, it, expect } from 'vitest'
import {
  OnboardingStepCompletedEvent,
  OnboardingCompletedEvent,
  OnboardingStepResetEvent,
  OnboardingResetEvent,
  OnboardingStepSkippedEvent,
  OnboardingReminderSentEvent,
  type OnboardingStepMetadata,
} from '../onboarding-events'

describe('Onboarding Events', () => {
  const baseEventProps = {
    aggregateId: 'user-123',
    aggregateType: 'User',
    version: 1,
  }

  describe('OnboardingStepCompletedEvent', () => {
    it('should create event with required properties', () => {
      const event = new OnboardingStepCompletedEvent({
        ...baseEventProps,
        step: 'profile',
        role: 'student',
        progressPercentage: 25,
        remainingSteps: ['kyc_bvn', 'kyc_nin', 'first_document'],
      })

      expect(event.eventType).toBe('user.onboarding.step_completed')
      expect(event.step).toBe('profile')
      expect(event.role).toBe('student')
      expect(event.progressPercentage).toBe(25)
      expect(event.remainingSteps).toEqual(['kyc_bvn', 'kyc_nin', 'first_document'])
    })

    it('should create event with metadata', () => {
      const metadata: OnboardingStepMetadata = {
        completedAt: '2024-01-15T10:30:00Z',
        source: 'web',
        skippedFields: ['avatar', 'bio'],
        additionalData: { referrer: 'dashboard', skipped: true },
      }

      const event = new OnboardingStepCompletedEvent({
        ...baseEventProps,
        step: 'profile',
        role: 'student',
        progressPercentage: 25,
        remainingSteps: ['kyc_bvn'],
        metadata,
      })

      expect(event.metadata).toEqual(metadata)
      expect(event.metadata?.source).toBe('web')
      expect(event.metadata?.skippedFields).toContain('avatar')
    })

    it('should create event without metadata', () => {
      const event = new OnboardingStepCompletedEvent({
        ...baseEventProps,
        step: 'kyc_bvn',
        role: 'sponsor',
        progressPercentage: 50,
        remainingSteps: ['company_info'],
      })

      expect(event.metadata).toBeUndefined()
    })

    it('should have correct base event properties', () => {
      const event = new OnboardingStepCompletedEvent({
        ...baseEventProps,
        step: 'profile',
        role: 'student',
        progressPercentage: 25,
        remainingSteps: [],
      })

      expect(event.aggregateId).toBe('user-123')
      expect(event.aggregateType).toBe('User')
      expect(event.version).toBe(1)
      expect(event.eventId).toBeDefined()
      expect(event.occurredAt).toBeInstanceOf(Date)
    })

    it('should serialize to JSON correctly', () => {
      const event = new OnboardingStepCompletedEvent({
        ...baseEventProps,
        step: 'profile',
        role: 'student',
        progressPercentage: 100,
        remainingSteps: [],
      })

      const json = event.toJSON()

      expect(json.eventId).toBe(event.eventId)
      expect(json.eventType).toBe('user.onboarding.step_completed')
      expect(json.aggregateId).toBe('user-123')
      expect(json.aggregateType).toBe('User')
      expect(json.version).toBe(1)
      expect(typeof json.occurredAt).toBe('string') // ISO string
    })

    it('should handle empty remaining steps', () => {
      const event = new OnboardingStepCompletedEvent({
        ...baseEventProps,
        step: 'profile',
        role: 'admin',
        progressPercentage: 100,
        remainingSteps: [],
      })

      expect(event.remainingSteps).toHaveLength(0)
    })

    it('should handle all role types', () => {
      const roles = ['student', 'sponsor', 'university', 'admin'] as const

      for (const role of roles) {
        const event = new OnboardingStepCompletedEvent({
          ...baseEventProps,
          step: 'profile',
          role,
          progressPercentage: 50,
          remainingSteps: [],
        })

        expect(event.role).toBe(role)
      }
    })
  })

  describe('OnboardingCompletedEvent', () => {
    it('should create event with required properties', () => {
      const event = new OnboardingCompletedEvent({
        ...baseEventProps,
        role: 'student',
        completedSteps: ['profile', 'kyc_bvn', 'kyc_nin', 'first_document'],
        duration: 86400000, // 1 day in milliseconds
      })

      expect(event.eventType).toBe('user.onboarding.completed')
      expect(event.role).toBe('student')
      expect(event.completedSteps).toHaveLength(4)
      expect(event.duration).toBe(86400000)
    })

    it('should have base event properties', () => {
      const event = new OnboardingCompletedEvent({
        ...baseEventProps,
        role: 'sponsor',
        completedSteps: ['profile', 'kyc_bvn', 'company_info'],
        duration: 3600000,
      })

      expect(event.aggregateId).toBe('user-123')
      expect(event.aggregateType).toBe('User')
      expect(event.eventId).toBeDefined()
      expect(event.occurredAt).toBeInstanceOf(Date)
    })

    it('should serialize to JSON correctly', () => {
      const event = new OnboardingCompletedEvent({
        ...baseEventProps,
        role: 'university',
        completedSteps: ['profile', 'institution_info', 'team_setup'],
        duration: 7200000,
      })

      const json = event.toJSON()

      expect(json.eventType).toBe('user.onboarding.completed')
      expect(json.aggregateId).toBe('user-123')
    })

    it('should track completion duration', () => {
      const shortDuration = 300000 // 5 minutes
      const event = new OnboardingCompletedEvent({
        ...baseEventProps,
        role: 'admin',
        completedSteps: ['profile'],
        duration: shortDuration,
      })

      expect(event.duration).toBe(shortDuration)
    })
  })

  describe('OnboardingStepResetEvent', () => {
    it('should create event with required properties', () => {
      const event = new OnboardingStepResetEvent({
        ...baseEventProps,
        step: 'kyc_bvn',
        resetBy: 'admin-456',
      })

      expect(event.eventType).toBe('user.onboarding.step_reset')
      expect(event.step).toBe('kyc_bvn')
      expect(event.resetBy).toBe('admin-456')
    })

    it('should create event with reason', () => {
      const event = new OnboardingStepResetEvent({
        ...baseEventProps,
        step: 'kyc_nin',
        resetBy: 'admin-456',
        reason: 'Document verification failed - user needs to re-submit',
      })

      expect(event.reason).toBe('Document verification failed - user needs to re-submit')
    })

    it('should create event without reason', () => {
      const event = new OnboardingStepResetEvent({
        ...baseEventProps,
        step: 'profile',
        resetBy: 'admin-789',
      })

      expect(event.reason).toBeUndefined()
    })

    it('should serialize to JSON correctly', () => {
      const event = new OnboardingStepResetEvent({
        ...baseEventProps,
        step: 'company_info',
        resetBy: 'admin-123',
        reason: 'Testing',
      })

      const json = event.toJSON()

      expect(json.eventType).toBe('user.onboarding.step_reset')
    })
  })

  describe('OnboardingResetEvent', () => {
    it('should create event with required properties', () => {
      const event = new OnboardingResetEvent({
        ...baseEventProps,
        role: 'student',
        resetBy: 'admin-456',
        previouslyCompletedSteps: ['profile', 'kyc_bvn'],
      })

      expect(event.eventType).toBe('user.onboarding.reset')
      expect(event.role).toBe('student')
      expect(event.resetBy).toBe('admin-456')
      expect(event.previouslyCompletedSteps).toEqual(['profile', 'kyc_bvn'])
    })

    it('should create event with reason', () => {
      const event = new OnboardingResetEvent({
        ...baseEventProps,
        role: 'sponsor',
        resetBy: 'admin-456',
        reason: 'User requested complete reset',
        previouslyCompletedSteps: ['profile'],
      })

      expect(event.reason).toBe('User requested complete reset')
    })

    it('should handle empty previous steps', () => {
      const event = new OnboardingResetEvent({
        ...baseEventProps,
        role: 'admin',
        resetBy: 'admin-123',
        previouslyCompletedSteps: [],
      })

      expect(event.previouslyCompletedSteps).toHaveLength(0)
    })

    it('should serialize to JSON correctly', () => {
      const event = new OnboardingResetEvent({
        ...baseEventProps,
        role: 'university',
        resetBy: 'admin-789',
        previouslyCompletedSteps: ['profile', 'institution_info'],
      })

      const json = event.toJSON()

      expect(json.eventType).toBe('user.onboarding.reset')
      expect(json.aggregateId).toBe('user-123')
    })
  })

  describe('OnboardingStepSkippedEvent', () => {
    it('should create event with required properties', () => {
      const event = new OnboardingStepSkippedEvent({
        ...baseEventProps,
        step: 'first_document',
        role: 'student',
      })

      expect(event.eventType).toBe('user.onboarding.step_skipped')
      expect(event.step).toBe('first_document')
      expect(event.role).toBe('student')
    })

    it('should create event with reason', () => {
      const event = new OnboardingStepSkippedEvent({
        ...baseEventProps,
        step: 'kyc_nin',
        role: 'student',
        reason: 'NIN not available - will complete later',
      })

      expect(event.reason).toBe('NIN not available - will complete later')
    })

    it('should create event without reason', () => {
      const event = new OnboardingStepSkippedEvent({
        ...baseEventProps,
        step: 'team_setup',
        role: 'university',
      })

      expect(event.reason).toBeUndefined()
    })

    it('should serialize to JSON correctly', () => {
      const event = new OnboardingStepSkippedEvent({
        ...baseEventProps,
        step: 'company_info',
        role: 'sponsor',
      })

      const json = event.toJSON()

      expect(json.eventType).toBe('user.onboarding.step_skipped')
    })
  })

  describe('OnboardingReminderSentEvent', () => {
    it('should create event with required properties', () => {
      const event = new OnboardingReminderSentEvent({
        ...baseEventProps,
        role: 'student',
        pendingSteps: ['kyc_bvn', 'kyc_nin', 'first_document'],
        reminderCount: 1,
        channel: 'email',
      })

      expect(event.eventType).toBe('user.onboarding.reminder_sent')
      expect(event.role).toBe('student')
      expect(event.pendingSteps).toEqual(['kyc_bvn', 'kyc_nin', 'first_document'])
      expect(event.reminderCount).toBe(1)
      expect(event.channel).toBe('email')
    })

    it('should handle different channels', () => {
      const channels = ['email', 'push', 'sms'] as const

      for (const channel of channels) {
        const event = new OnboardingReminderSentEvent({
          ...baseEventProps,
          role: 'sponsor',
          pendingSteps: ['company_info'],
          reminderCount: 2,
          channel,
        })

        expect(event.channel).toBe(channel)
      }
    })

    it('should track reminder count', () => {
      const event = new OnboardingReminderSentEvent({
        ...baseEventProps,
        role: 'student',
        pendingSteps: ['first_document'],
        reminderCount: 5,
        channel: 'push',
      })

      expect(event.reminderCount).toBe(5)
    })

    it('should serialize to JSON correctly', () => {
      const event = new OnboardingReminderSentEvent({
        ...baseEventProps,
        role: 'university',
        pendingSteps: ['team_setup'],
        reminderCount: 3,
        channel: 'sms',
      })

      const json = event.toJSON()

      expect(json.eventType).toBe('user.onboarding.reminder_sent')
      expect(json.aggregateId).toBe('user-123')
    })
  })

  describe('Event ID Generation', () => {
    it('should generate unique event IDs', () => {
      const event1 = new OnboardingStepCompletedEvent({
        ...baseEventProps,
        step: 'profile',
        role: 'student',
        progressPercentage: 25,
        remainingSteps: [],
      })

      const event2 = new OnboardingStepCompletedEvent({
        ...baseEventProps,
        step: 'profile',
        role: 'student',
        progressPercentage: 25,
        remainingSteps: [],
      })

      expect(event1.eventId).not.toBe(event2.eventId)
    })

    it('should generate valid UUID format for event IDs', () => {
      const event = new OnboardingCompletedEvent({
        ...baseEventProps,
        role: 'student',
        completedSteps: [],
        duration: 0,
      })

      // UUID format validation
      const uuidRegex =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
      expect(event.eventId).toMatch(uuidRegex)
    })
  })

  describe('Event Timestamp', () => {
    it('should set occurredAt to current time', () => {
      const before = new Date()

      const event = new OnboardingStepCompletedEvent({
        ...baseEventProps,
        step: 'profile',
        role: 'student',
        progressPercentage: 25,
        remainingSteps: [],
      })

      const after = new Date()

      expect(event.occurredAt.getTime()).toBeGreaterThanOrEqual(before.getTime())
      expect(event.occurredAt.getTime()).toBeLessThanOrEqual(after.getTime())
    })
  })

  describe('Correlation and Causation IDs', () => {
    it('should support correlation ID', () => {
      const event = new OnboardingStepCompletedEvent({
        ...baseEventProps,
        correlationId: 'correlation-123',
        step: 'profile',
        role: 'student',
        progressPercentage: 25,
        remainingSteps: [],
      })

      expect(event.correlationId).toBe('correlation-123')
    })

    it('should support causation ID', () => {
      const event = new OnboardingCompletedEvent({
        ...baseEventProps,
        causationId: 'cause-456',
        role: 'student',
        completedSteps: [],
        duration: 0,
      })

      expect(event.causationId).toBe('cause-456')
    })

    it('should include correlation and causation in JSON', () => {
      const event = new OnboardingResetEvent({
        ...baseEventProps,
        correlationId: 'corr-id',
        causationId: 'cause-id',
        role: 'student',
        resetBy: 'admin-123',
        previouslyCompletedSteps: [],
      })

      const json = event.toJSON()

      expect(json.correlationId).toBe('corr-id')
      expect(json.causationId).toBe('cause-id')
    })
  })

  describe('Event Payload Types', () => {
    it('OnboardingStepCompletedEvent should have correct payload structure', () => {
      const event = new OnboardingStepCompletedEvent({
        ...baseEventProps,
        step: 'profile',
        role: 'student',
        progressPercentage: 50,
        remainingSteps: ['kyc_bvn'],
        metadata: {
          completedAt: '2024-01-01T00:00:00Z',
          source: 'mobile',
        },
      })

      // Type assertions - these would cause compile errors if types are wrong
      const step: string = event.step
      const role: string = event.role
      const progress: number = event.progressPercentage
      const remaining: readonly string[] = event.remainingSteps
      const meta: { completedAt: string; source?: 'web' | 'mobile' | 'api' } | undefined =
        event.metadata

      expect(step).toBeDefined()
      expect(role).toBeDefined()
      expect(progress).toBeDefined()
      expect(remaining).toBeDefined()
      expect(meta).toBeDefined()
    })

    it('OnboardingCompletedEvent should have correct payload structure', () => {
      const event = new OnboardingCompletedEvent({
        ...baseEventProps,
        role: 'sponsor',
        completedSteps: ['profile', 'kyc_bvn', 'company_info'],
        duration: 100000,
      })

      const role: string = event.role
      const completed: readonly string[] = event.completedSteps
      const duration: number = event.duration

      expect(role).toBeDefined()
      expect(completed).toBeDefined()
      expect(duration).toBeDefined()
    })

    it('OnboardingReminderSentEvent should have correct channel type', () => {
      const event = new OnboardingReminderSentEvent({
        ...baseEventProps,
        role: 'student',
        pendingSteps: [],
        reminderCount: 1,
        channel: 'email',
      })

      const channel: 'email' | 'push' | 'sms' = event.channel

      expect(['email', 'push', 'sms']).toContain(channel)
    })
  })
})
