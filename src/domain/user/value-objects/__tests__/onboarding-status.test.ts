/**
 * OnboardingStatus Value Object Tests
 *
 * Comprehensive tests for the OnboardingStatus value object that tracks
 * user onboarding progress with role-based steps.
 */

import { describe, it, expect, beforeEach } from 'vitest'
import {
  OnboardingStatus,
  STUDENT_ONBOARDING_STEPS,
  SPONSOR_ONBOARDING_STEPS,
  UNIVERSITY_ONBOARDING_STEPS,
  ADMIN_ONBOARDING_STEPS,
  getOnboardingStepsForRole,
  type OnboardingStatusState,
} from '../onboarding-status'
import { Result } from '@/domain/shared/types'

describe('OnboardingStatus', () => {
  describe('Constants', () => {
    it('should define student onboarding steps', () => {
      expect(STUDENT_ONBOARDING_STEPS).toEqual([
        'profile',
        'kyc_bvn',
        'kyc_nin',
        'first_document',
      ])
    })

    it('should define sponsor onboarding steps', () => {
      expect(SPONSOR_ONBOARDING_STEPS).toEqual([
        'profile',
        'kyc_bvn',
        'company_info',
      ])
    })

    it('should define university onboarding steps', () => {
      expect(UNIVERSITY_ONBOARDING_STEPS).toEqual([
        'profile',
        'institution_info',
        'team_setup',
      ])
    })

    it('should define admin onboarding steps', () => {
      expect(ADMIN_ONBOARDING_STEPS).toEqual(['profile'])
    })
  })

  describe('getOnboardingStepsForRole', () => {
    it('should return student steps for student role', () => {
      const steps = getOnboardingStepsForRole('student')
      expect(steps).toEqual(STUDENT_ONBOARDING_STEPS)
    })

    it('should return sponsor steps for sponsor role', () => {
      const steps = getOnboardingStepsForRole('sponsor')
      expect(steps).toEqual(SPONSOR_ONBOARDING_STEPS)
    })

    it('should return university steps for university role', () => {
      const steps = getOnboardingStepsForRole('university')
      expect(steps).toEqual(UNIVERSITY_ONBOARDING_STEPS)
    })

    it('should return admin steps for admin role', () => {
      const steps = getOnboardingStepsForRole('admin')
      expect(steps).toEqual(ADMIN_ONBOARDING_STEPS)
    })

    it('should return empty array for unknown role', () => {
      const steps = getOnboardingStepsForRole('unknown' as unknown as Parameters<typeof getOnboardingStepsForRole>[0])
      expect(steps).toEqual([])
    })
  })

  describe('create', () => {
    it('should create onboarding status for student role', () => {
      const result = OnboardingStatus.create('student')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.role).toBe('student')
        expect(result.value.requiredSteps).toEqual(STUDENT_ONBOARDING_STEPS)
        expect(result.value.completedSteps).toHaveLength(0)
        expect(result.value.isComplete).toBe(false)
        expect(result.value.progressPercentage).toBe(0)
      }
    })

    it('should create onboarding status for sponsor role', () => {
      const result = OnboardingStatus.create('sponsor')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.role).toBe('sponsor')
        expect(result.value.requiredSteps).toEqual(SPONSOR_ONBOARDING_STEPS)
      }
    })

    it('should create onboarding status for university role', () => {
      const result = OnboardingStatus.create('university')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.role).toBe('university')
        expect(result.value.requiredSteps).toEqual(UNIVERSITY_ONBOARDING_STEPS)
      }
    })

    it('should create onboarding status for admin role', () => {
      const result = OnboardingStatus.create('admin')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.role).toBe('admin')
        expect(result.value.requiredSteps).toEqual(ADMIN_ONBOARDING_STEPS)
      }
    })

    it('should fail for invalid role', () => {
      const result = OnboardingStatus.create('invalid' as unknown as Parameters<typeof OnboardingStatus.create>[0])

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.message).toContain('Invalid role')
        expect(result.error.field).toBe('role')
      }
    })

    it('should set startedAt to current time', () => {
      const beforeCreate = new Date()
      const result = OnboardingStatus.create('student')
      const afterCreate = new Date()

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.startedAt.getTime()).toBeGreaterThanOrEqual(beforeCreate.getTime())
        expect(result.value.startedAt.getTime()).toBeLessThanOrEqual(afterCreate.getTime())
      }
    })
  })

  describe('fromState', () => {
    it('should reconstitute from valid state', () => {
      const state: OnboardingStatusState = {
        role: 'student',
        completedSteps: [
          { step: 'profile', completedAt: new Date('2024-01-01') },
          { step: 'kyc_bvn', completedAt: new Date('2024-01-02') },
        ],
        startedAt: new Date('2024-01-01'),
        completedAt: undefined,
      }

      const result = OnboardingStatus.fromState(state)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.role).toBe('student')
        expect(result.value.completedStepNames).toContain('profile')
        expect(result.value.completedStepNames).toContain('kyc_bvn')
        expect(result.value.progressPercentage).toBe(50) // 2 out of 4 steps
      }
    })

    it('should reconstitute completed onboarding from state', () => {
      const completedAt = new Date('2024-01-05')
      const state: OnboardingStatusState = {
        role: 'admin',
        completedSteps: [
          { step: 'profile', completedAt: new Date('2024-01-01') },
        ],
        startedAt: new Date('2024-01-01'),
        completedAt,
      }

      const result = OnboardingStatus.fromState(state)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.isComplete).toBe(true)
        expect(result.value.completedAt?.getTime()).toBe(completedAt.getTime())
      }
    })

    it('should reconstitute with step metadata', () => {
      const state: OnboardingStatusState = {
        role: 'student',
        completedSteps: [
          {
            step: 'profile',
            completedAt: new Date('2024-01-01'),
            metadata: { source: 'web', skippedFields: ['avatar'] },
          },
        ],
        startedAt: new Date('2024-01-01'),
      }

      const result = OnboardingStatus.fromState(state)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const record = result.value.getStepRecord('profile')
        expect(record?.metadata).toEqual({ source: 'web', skippedFields: ['avatar'] })
      }
    })
  })

  describe('completeStep', () => {
    let status: OnboardingStatus

    beforeEach(() => {
      const result = OnboardingStatus.create('student')
      if (Result.isOk(result)) {
        status = result.value
      }
    })

    it('should complete a valid step', () => {
      const result = status.completeStep('profile')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.isStepCompleted('profile')).toBe(true)
        expect(result.value.progressPercentage).toBe(25) // 1 out of 4 steps
      }
    })

    it('should complete step with metadata', () => {
      const metadata = { source: 'web', referrer: 'dashboard' }
      const result = status.completeStep('profile', metadata)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const record = result.value.getStepRecord('profile')
        expect(record?.metadata).toEqual(metadata)
      }
    })

    it('should fail when completing already completed step', () => {
      const firstResult = status.completeStep('profile')
      expect(Result.isOk(firstResult)).toBe(true)

      if (Result.isOk(firstResult)) {
        const secondResult = firstResult.value.completeStep('profile')
        expect(Result.isErr(secondResult)).toBe(true)
        if (Result.isErr(secondResult)) {
          expect(secondResult.error.message).toContain('already completed')
        }
      }
    })

    it('should fail when completing step not required for role', () => {
      const result = status.completeStep('company_info') // sponsor step, not student

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.message).toContain('not required for role')
      }
    })

    it('should set completedAt when all steps are completed', () => {
      let currentStatus = status

      // Complete all student steps
      for (const step of STUDENT_ONBOARDING_STEPS) {
        const result = currentStatus.completeStep(step)
        if (Result.isOk(result)) {
          currentStatus = result.value
        }
      }

      expect(currentStatus.isComplete).toBe(true)
      expect(currentStatus.completedAt).toBeDefined()
      expect(currentStatus.progressPercentage).toBe(100)
    })

    it('should preserve immutability of original status', () => {
      const originalCompletedCount = status.completedSteps.length
      const result = status.completeStep('profile')

      expect(Result.isOk(result)).toBe(true)
      expect(status.completedSteps.length).toBe(originalCompletedCount)
    })
  })

  describe('resetStep', () => {
    let completedStatus: OnboardingStatus

    beforeEach(() => {
      const result = OnboardingStatus.create('student')
      if (Result.isOk(result)) {
        const stepResult = result.value.completeStep('profile')
        if (Result.isOk(stepResult)) {
          completedStatus = stepResult.value
        }
      }
    })

    it('should reset a completed step', () => {
      const result = completedStatus.resetStep('profile')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.isStepCompleted('profile')).toBe(false)
        expect(result.value.progressPercentage).toBe(0)
      }
    })

    it('should fail when resetting a step that is not completed', () => {
      const result = completedStatus.resetStep('kyc_bvn')

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.message).toContain('not completed')
      }
    })

    it('should remove completedAt when resetting any step of completed onboarding', () => {
      // Complete all steps
      let currentStatus = completedStatus
      for (const step of STUDENT_ONBOARDING_STEPS.slice(1)) {
        const result = currentStatus.completeStep(step)
        if (Result.isOk(result)) {
          currentStatus = result.value
        }
      }
      expect(currentStatus.isComplete).toBe(true)

      // Reset one step
      const resetResult = currentStatus.resetStep('profile')
      expect(Result.isOk(resetResult)).toBe(true)
      if (Result.isOk(resetResult)) {
        expect(resetResult.value.isComplete).toBe(false)
        expect(resetResult.value.completedAt).toBeUndefined()
      }
    })
  })

  describe('reset', () => {
    it('should reset all progress', () => {
      const createResult = OnboardingStatus.create('student')
      expect(Result.isOk(createResult)).toBe(true)

      if (Result.isOk(createResult)) {
        // Complete some steps
        let status = createResult.value
        const stepResult = status.completeStep('profile')
        if (Result.isOk(stepResult)) {
          status = stepResult.value
        }

        // Reset
        const resetStatus = status.reset()

        expect(resetStatus.completedSteps).toHaveLength(0)
        expect(resetStatus.progressPercentage).toBe(0)
        expect(resetStatus.isComplete).toBe(false)
        expect(resetStatus.role).toBe('student') // Role preserved
      }
    })

    it('should set new startedAt on reset', () => {
      const createResult = OnboardingStatus.create('student')
      expect(Result.isOk(createResult)).toBe(true)

      if (Result.isOk(createResult)) {
        const originalStartedAt = createResult.value.startedAt

        // Wait a bit then reset
        const resetStatus = createResult.value.reset()

        expect(resetStatus.startedAt.getTime()).toBeGreaterThanOrEqual(
          originalStartedAt.getTime()
        )
      }
    })
  })

  describe('currentStep', () => {
    it('should return first pending step', () => {
      const result = OnboardingStatus.create('student')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.currentStep).toBe('profile')
      }
    })

    it('should return next pending step after completing first', () => {
      const createResult = OnboardingStatus.create('student')
      expect(Result.isOk(createResult)).toBe(true)

      if (Result.isOk(createResult)) {
        const stepResult = createResult.value.completeStep('profile')
        if (Result.isOk(stepResult)) {
          expect(stepResult.value.currentStep).toBe('kyc_bvn')
        }
      }
    })

    it('should return null when all steps completed', () => {
      const createResult = OnboardingStatus.create('admin') // Only one step

      expect(Result.isOk(createResult)).toBe(true)
      if (Result.isOk(createResult)) {
        const stepResult = createResult.value.completeStep('profile')
        if (Result.isOk(stepResult)) {
          expect(stepResult.value.currentStep).toBeNull()
        }
      }
    })
  })

  describe('pendingSteps', () => {
    it('should return all steps when none completed', () => {
      const result = OnboardingStatus.create('student')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.pendingSteps).toEqual(STUDENT_ONBOARDING_STEPS)
      }
    })

    it('should return remaining steps after some completed', () => {
      const createResult = OnboardingStatus.create('student')
      expect(Result.isOk(createResult)).toBe(true)

      if (Result.isOk(createResult)) {
        const stepResult = createResult.value.completeStep('profile')
        if (Result.isOk(stepResult)) {
          const pending = stepResult.value.pendingSteps
          expect(pending).not.toContain('profile')
          expect(pending).toContain('kyc_bvn')
          expect(pending).toContain('kyc_nin')
          expect(pending).toContain('first_document')
        }
      }
    })

    it('should return empty array when all steps completed', () => {
      let status: OnboardingStatus
      const createResult = OnboardingStatus.create('admin')

      if (Result.isOk(createResult)) {
        status = createResult.value
        const stepResult = status.completeStep('profile')
        if (Result.isOk(stepResult)) {
          expect(stepResult.value.pendingSteps).toHaveLength(0)
        }
      }
    })
  })

  describe('progressPercentage', () => {
    it('should return 0 for no completed steps', () => {
      const result = OnboardingStatus.create('student')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.progressPercentage).toBe(0)
      }
    })

    it('should calculate percentage correctly', () => {
      const createResult = OnboardingStatus.create('student')
      expect(Result.isOk(createResult)).toBe(true)

      if (Result.isOk(createResult)) {
        // 1 out of 4 steps = 25%
        const step1 = createResult.value.completeStep('profile')
        if (Result.isOk(step1)) {
          expect(step1.value.progressPercentage).toBe(25)

          // 2 out of 4 steps = 50%
          const step2 = step1.value.completeStep('kyc_bvn')
          if (Result.isOk(step2)) {
            expect(step2.value.progressPercentage).toBe(50)
          }
        }
      }
    })

    it('should return 100 for all completed steps', () => {
      let status: OnboardingStatus
      const createResult = OnboardingStatus.create('student')

      if (Result.isOk(createResult)) {
        status = createResult.value
        for (const step of STUDENT_ONBOARDING_STEPS) {
          const result = status.completeStep(step)
          if (Result.isOk(result)) {
            status = result.value
          }
        }
        expect(status.progressPercentage).toBe(100)
      }
    })

    it('should return 100 for role with no required steps', () => {
      // This tests the edge case in the code
      const state: OnboardingStatusState = {
        role: 'unknown' as unknown as OnboardingStatusState['role'], // Would have no steps
        completedSteps: [],
        startedAt: new Date(),
      }
      const result = OnboardingStatus.fromState(state)

      if (Result.isOk(result)) {
        // Role gets empty steps, so progressPercentage returns 100
        expect(result.value.progressPercentage).toBe(100)
      }
    })
  })

  describe('isStepCompleted', () => {
    it('should return false for incomplete step', () => {
      const result = OnboardingStatus.create('student')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.isStepCompleted('profile')).toBe(false)
      }
    })

    it('should return true for completed step', () => {
      const createResult = OnboardingStatus.create('student')
      expect(Result.isOk(createResult)).toBe(true)

      if (Result.isOk(createResult)) {
        const stepResult = createResult.value.completeStep('profile')
        if (Result.isOk(stepResult)) {
          expect(stepResult.value.isStepCompleted('profile')).toBe(true)
        }
      }
    })
  })

  describe('getStepRecord', () => {
    it('should return undefined for incomplete step', () => {
      const result = OnboardingStatus.create('student')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.getStepRecord('profile')).toBeUndefined()
      }
    })

    it('should return record for completed step', () => {
      const createResult = OnboardingStatus.create('student')
      expect(Result.isOk(createResult)).toBe(true)

      if (Result.isOk(createResult)) {
        const stepResult = createResult.value.completeStep('profile', {
          source: 'mobile',
        })
        if (Result.isOk(stepResult)) {
          const record = stepResult.value.getStepRecord('profile')
          expect(record).toBeDefined()
          expect(record?.step).toBe('profile')
          expect(record?.completedAt).toBeInstanceOf(Date)
          expect(record?.metadata).toEqual({ source: 'mobile' })
        }
      }
    })
  })

  describe('Immutability', () => {
    it('should return a copy of startedAt to prevent mutation', () => {
      const result = OnboardingStatus.create('student')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const startedAt1 = result.value.startedAt
        const startedAt2 = result.value.startedAt

        // Should be equal values but different objects
        expect(startedAt1.getTime()).toBe(startedAt2.getTime())
        expect(startedAt1).not.toBe(startedAt2)

        // Mutating the returned date should not affect the original
        startedAt1.setFullYear(2000)
        expect(result.value.startedAt.getFullYear()).not.toBe(2000)
      }
    })

    it('should return a copy of completedAt to prevent mutation', () => {
      // Create a completed onboarding
      const state: OnboardingStatusState = {
        role: 'admin',
        completedSteps: [
          { step: 'profile', completedAt: new Date('2024-01-01') },
        ],
        startedAt: new Date('2024-01-01'),
        completedAt: new Date('2024-01-05'),
      }

      const result = OnboardingStatus.fromState(state)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const completedAt1 = result.value.completedAt
        const completedAt2 = result.value.completedAt

        expect(completedAt1).toBeDefined()
        expect(completedAt2).toBeDefined()

        if (completedAt1 && completedAt2) {
          expect(completedAt1.getTime()).toBe(completedAt2.getTime())
          expect(completedAt1).not.toBe(completedAt2)

          // Mutating the returned date should not affect the original
          completedAt1.setFullYear(2000)
          expect(result.value.completedAt?.getFullYear()).not.toBe(2000)
        }
      }
    })
  })

  describe('equals', () => {
    it('should return true for equal statuses', () => {
      const result1 = OnboardingStatus.create('student')
      const result2 = OnboardingStatus.create('student')

      expect(Result.isOk(result1)).toBe(true)
      expect(Result.isOk(result2)).toBe(true)

      if (Result.isOk(result1) && Result.isOk(result2)) {
        // Both have same role and no completed steps
        expect(result1.value.equals(result2.value)).toBe(true)
      }
    })

    it('should return false for different roles', () => {
      const result1 = OnboardingStatus.create('student')
      const result2 = OnboardingStatus.create('sponsor')

      expect(Result.isOk(result1)).toBe(true)
      expect(Result.isOk(result2)).toBe(true)

      if (Result.isOk(result1) && Result.isOk(result2)) {
        expect(result1.value.equals(result2.value)).toBe(false)
      }
    })

    it('should return false for different completed steps', () => {
      const result1 = OnboardingStatus.create('student')

      expect(Result.isOk(result1)).toBe(true)
      if (Result.isOk(result1)) {
        const completed = result1.value.completeStep('profile')
        expect(Result.isOk(completed)).toBe(true)

        if (Result.isOk(completed)) {
          expect(result1.value.equals(completed.value)).toBe(false)
        }
      }
    })

    it('should return false for different number of completed steps', () => {
      const state1: OnboardingStatusState = {
        role: 'student',
        completedSteps: [{ step: 'profile', completedAt: new Date() }],
        startedAt: new Date(),
      }

      const state2: OnboardingStatusState = {
        role: 'student',
        completedSteps: [
          { step: 'profile', completedAt: new Date() },
          { step: 'kyc_bvn', completedAt: new Date() },
        ],
        startedAt: new Date(),
      }

      const result1 = OnboardingStatus.fromState(state1)
      const result2 = OnboardingStatus.fromState(state2)

      if (Result.isOk(result1) && Result.isOk(result2)) {
        expect(result1.value.equals(result2.value)).toBe(false)
      }
    })
  })

  describe('toState', () => {
    it('should serialize to state object', () => {
      const result = OnboardingStatus.create('student')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const state = result.value.toState()

        expect(state.role).toBe('student')
        expect(state.completedSteps).toEqual([])
        expect(state.startedAt).toBeInstanceOf(Date)
        expect(state.completedAt).toBeUndefined()
      }
    })

    it('should include completed steps in state', () => {
      const createResult = OnboardingStatus.create('student')

      if (Result.isOk(createResult)) {
        const stepResult = createResult.value.completeStep('profile', {
          source: 'api',
        })

        if (Result.isOk(stepResult)) {
          const state = stepResult.value.toState()

          expect(state.completedSteps).toHaveLength(1)
          expect(state.completedSteps[0].step).toBe('profile')
          expect(state.completedSteps[0].metadata).toEqual({ source: 'api' })
        }
      }
    })
  })

  describe('toJSON', () => {
    it('should return same result as toState', () => {
      const result = OnboardingStatus.create('student')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const state = result.value.toState()
        const json = result.value.toJSON()

        expect(json).toEqual(state)
      }
    })
  })

  describe('completedStepNames', () => {
    it('should return array of completed step names', () => {
      const state: OnboardingStatusState = {
        role: 'student',
        completedSteps: [
          { step: 'profile', completedAt: new Date() },
          { step: 'kyc_bvn', completedAt: new Date() },
        ],
        startedAt: new Date(),
      }

      const result = OnboardingStatus.fromState(state)

      if (Result.isOk(result)) {
        const names = result.value.completedStepNames
        expect(names).toContain('profile')
        expect(names).toContain('kyc_bvn')
        expect(names).toHaveLength(2)
      }
    })
  })

  describe('Edge Cases', () => {
    it('should handle completing steps out of order', () => {
      const createResult = OnboardingStatus.create('student')

      if (Result.isOk(createResult)) {
        // Complete kyc_bvn before profile
        const step1 = createResult.value.completeStep('kyc_bvn')
        expect(Result.isOk(step1)).toBe(true)

        if (Result.isOk(step1)) {
          expect(step1.value.isStepCompleted('kyc_bvn')).toBe(true)
          expect(step1.value.currentStep).toBe('profile') // Still returns first pending

          // Complete profile
          const step2 = step1.value.completeStep('profile')
          expect(Result.isOk(step2)).toBe(true)
        }
      }
    })

    it('should handle role with single step', () => {
      const result = OnboardingStatus.create('admin')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.requiredSteps).toHaveLength(1)

        const completed = result.value.completeStep('profile')
        if (Result.isOk(completed)) {
          expect(completed.value.isComplete).toBe(true)
          expect(completed.value.progressPercentage).toBe(100)
          expect(completed.value.currentStep).toBeNull()
          expect(completed.value.pendingSteps).toHaveLength(0)
        }
      }
    })
  })
})
