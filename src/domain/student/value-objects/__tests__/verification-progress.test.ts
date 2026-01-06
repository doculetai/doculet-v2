/**
 * VerificationProgress Value Object Tests
 */

import { describe, it, expect } from 'vitest'
import {
  VerificationProgress,
  VERIFICATION_STEP_TYPES,
  STEP_STATUSES,
  type VerificationStep,
  type VerificationStepType,
  type StepStatus,
} from '../verification-progress'
import { Result } from '@/domain/shared/types'

describe('VerificationProgress', () => {
  const createStep = (
    type: VerificationStepType,
    status: StepStatus = 'pending',
    isRequired: boolean = true,
    order: number = 1
  ): VerificationStep => ({
    type,
    status,
    completedAt: status === 'completed' ? new Date() : null,
    failureReason: status === 'failed' ? 'Test failure' : null,
    isRequired,
    order,
  })

  describe('create', () => {
    it('should create VerificationProgress from valid steps', () => {
      const steps: VerificationStep[] = [
        createStep('email_verification', 'completed', true, 1),
        createStep('profile_completion', 'pending', true, 2),
      ]
      const result = VerificationProgress.create(steps)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.steps.length).toBe(2)
      }
    })

    it('should fail for invalid step type', () => {
      const steps = [
        {
          type: 'invalid_type' as VerificationStepType,
          status: 'pending' as StepStatus,
          completedAt: null,
          failureReason: null,
          isRequired: true,
          order: 1,
        },
      ]
      const result = VerificationProgress.create(steps)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.message).toContain('Invalid step type')
      }
    })

    it('should fail for invalid step status', () => {
      const steps = [
        {
          type: 'email_verification' as VerificationStepType,
          status: 'invalid_status' as StepStatus,
          completedAt: null,
          failureReason: null,
          isRequired: true,
          order: 1,
        },
      ]
      const result = VerificationProgress.create(steps)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.message).toContain('Invalid step status')
      }
    })

    it('should fail for duplicate step types', () => {
      const steps: VerificationStep[] = [
        createStep('email_verification', 'pending', true, 1),
        createStep('email_verification', 'completed', true, 2),
      ]
      const result = VerificationProgress.create(steps)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.message).toContain('Duplicate step types')
      }
    })

    it('should fail for negative order', () => {
      const steps = [
        {
          type: 'email_verification' as VerificationStepType,
          status: 'pending' as StepStatus,
          completedAt: null,
          failureReason: null,
          isRequired: true,
          order: -1,
        },
      ]
      const result = VerificationProgress.create(steps)

      expect(Result.isErr(result)).toBe(true)
    })

    it.each(VERIFICATION_STEP_TYPES)('should accept valid step type: %s', (type) => {
      const steps: VerificationStep[] = [createStep(type, 'pending', true, 1)]
      const result = VerificationProgress.create(steps)

      expect(Result.isOk(result)).toBe(true)
    })

    it.each(STEP_STATUSES)('should accept valid step status: %s', (status) => {
      const steps: VerificationStep[] = [createStep('email_verification', status, true, 1)]
      const result = VerificationProgress.create(steps)

      expect(Result.isOk(result)).toBe(true)
    })
  })

  describe('fromTrusted', () => {
    it('should create VerificationProgress without validation', () => {
      const steps: VerificationStep[] = [createStep('email_verification', 'completed', true, 1)]
      const progress = VerificationProgress.fromTrusted(steps)

      expect(progress.steps.length).toBe(1)
    })
  })

  describe('createDefault', () => {
    it('should create progress with all default steps', () => {
      const progress = VerificationProgress.createDefault()

      expect(progress.steps.length).toBe(VERIFICATION_STEP_TYPES.length)
      expect(progress.steps.every((s) => s.status === 'pending')).toBe(true)
    })
  })

  describe('empty', () => {
    it('should create empty progress', () => {
      const progress = VerificationProgress.empty()

      expect(progress.steps.length).toBe(0)
    })
  })

  describe('progressPercentage', () => {
    it('should return 0 for no completed steps', () => {
      const steps: VerificationStep[] = [
        createStep('email_verification', 'pending', true, 1),
        createStep('profile_completion', 'pending', true, 2),
      ]
      const progress = VerificationProgress.fromTrusted(steps)

      expect(progress.progressPercentage).toBe(0)
    })

    it('should return 50 for half completed steps', () => {
      const steps: VerificationStep[] = [
        createStep('email_verification', 'completed', true, 1),
        createStep('profile_completion', 'pending', true, 2),
      ]
      const progress = VerificationProgress.fromTrusted(steps)

      expect(progress.progressPercentage).toBe(50)
    })

    it('should return 100 for all completed steps', () => {
      const steps: VerificationStep[] = [
        createStep('email_verification', 'completed', true, 1),
        createStep('profile_completion', 'completed', true, 2),
      ]
      const progress = VerificationProgress.fromTrusted(steps)

      expect(progress.progressPercentage).toBe(100)
    })

    it('should count skipped steps as completed', () => {
      const steps: VerificationStep[] = [
        createStep('email_verification', 'completed', true, 1),
        createStep('profile_completion', 'skipped', true, 2),
      ]
      const progress = VerificationProgress.fromTrusted(steps)

      expect(progress.progressPercentage).toBe(100)
    })

    it('should only count required steps', () => {
      const steps: VerificationStep[] = [
        createStep('email_verification', 'completed', true, 1),
        createStep('profile_completion', 'pending', false, 2), // not required
      ]
      const progress = VerificationProgress.fromTrusted(steps)

      expect(progress.progressPercentage).toBe(100)
    })

    it('should return 100 for empty progress', () => {
      const progress = VerificationProgress.empty()

      expect(progress.progressPercentage).toBe(100)
    })
  })

  describe('isComplete', () => {
    it('should return false when required steps are pending', () => {
      const steps: VerificationStep[] = [
        createStep('email_verification', 'pending', true, 1),
      ]
      const progress = VerificationProgress.fromTrusted(steps)

      expect(progress.isComplete).toBe(false)
    })

    it('should return true when all required steps are completed', () => {
      const steps: VerificationStep[] = [
        createStep('email_verification', 'completed', true, 1),
        createStep('profile_completion', 'completed', true, 2),
      ]
      const progress = VerificationProgress.fromTrusted(steps)

      expect(progress.isComplete).toBe(true)
    })

    it('should ignore non-required steps', () => {
      const steps: VerificationStep[] = [
        createStep('email_verification', 'completed', true, 1),
        createStep('academic_verification', 'pending', false, 2),
      ]
      const progress = VerificationProgress.fromTrusted(steps)

      expect(progress.isComplete).toBe(true)
    })
  })

  describe('currentStep', () => {
    it('should return first pending required step', () => {
      const steps: VerificationStep[] = [
        createStep('email_verification', 'completed', true, 1),
        createStep('profile_completion', 'pending', true, 2),
        createStep('identity_verification', 'pending', true, 3),
      ]
      const progress = VerificationProgress.fromTrusted(steps)

      expect(progress.currentStep?.type).toBe('profile_completion')
    })

    it('should return null when all steps completed', () => {
      const steps: VerificationStep[] = [
        createStep('email_verification', 'completed', true, 1),
        createStep('profile_completion', 'completed', true, 2),
      ]
      const progress = VerificationProgress.fromTrusted(steps)

      expect(progress.currentStep).toBeNull()
    })

    it('should sort by order when finding current step', () => {
      const steps: VerificationStep[] = [
        createStep('profile_completion', 'pending', true, 2),
        createStep('email_verification', 'pending', true, 1),
      ]
      const progress = VerificationProgress.fromTrusted(steps)

      expect(progress.currentStep?.type).toBe('email_verification')
    })
  })

  describe('step counts', () => {
    it('should count completed steps', () => {
      const steps: VerificationStep[] = [
        createStep('email_verification', 'completed', true, 1),
        createStep('profile_completion', 'completed', true, 2),
        createStep('identity_verification', 'pending', true, 3),
      ]
      const progress = VerificationProgress.fromTrusted(steps)

      expect(progress.completedStepCount).toBe(2)
    })

    it('should count required steps', () => {
      const steps: VerificationStep[] = [
        createStep('email_verification', 'pending', true, 1),
        createStep('profile_completion', 'pending', false, 2),
        createStep('identity_verification', 'pending', true, 3),
      ]
      const progress = VerificationProgress.fromTrusted(steps)

      expect(progress.requiredStepCount).toBe(2)
    })

    it('should count failed steps', () => {
      const steps: VerificationStep[] = [
        createStep('email_verification', 'completed', true, 1),
        createStep('profile_completion', 'failed', true, 2),
        createStep('identity_verification', 'failed', true, 3),
      ]
      const progress = VerificationProgress.fromTrusted(steps)

      expect(progress.failedStepCount).toBe(2)
      expect(progress.hasFailures).toBe(true)
    })
  })

  describe('getStep', () => {
    it('should return step by type', () => {
      const steps: VerificationStep[] = [
        createStep('email_verification', 'completed', true, 1),
        createStep('profile_completion', 'pending', true, 2),
      ]
      const progress = VerificationProgress.fromTrusted(steps)

      const step = progress.getStep('email_verification')
      expect(step?.type).toBe('email_verification')
      expect(step?.status).toBe('completed')
    })

    it('should return undefined for non-existent step', () => {
      const progress = VerificationProgress.empty()

      expect(progress.getStep('email_verification')).toBeUndefined()
    })
  })

  describe('isStepCompleted', () => {
    it('should return true for completed step', () => {
      const steps: VerificationStep[] = [createStep('email_verification', 'completed', true, 1)]
      const progress = VerificationProgress.fromTrusted(steps)

      expect(progress.isStepCompleted('email_verification')).toBe(true)
    })

    it('should return false for pending step', () => {
      const steps: VerificationStep[] = [createStep('email_verification', 'pending', true, 1)]
      const progress = VerificationProgress.fromTrusted(steps)

      expect(progress.isStepCompleted('email_verification')).toBe(false)
    })
  })

  describe('getStepMetadata', () => {
    it('should return metadata for step type', () => {
      const metadata = VerificationProgress.getStepMetadata('email_verification')

      expect(metadata.label).toBe('Email Verification')
      expect(metadata.defaultRequired).toBe(true)
    })
  })

  describe('step status updates', () => {
    it('should complete a step', () => {
      const steps: VerificationStep[] = [createStep('email_verification', 'pending', true, 1)]
      const progress = VerificationProgress.fromTrusted(steps)
      const result = progress.completeStep('email_verification')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.isStepCompleted('email_verification')).toBe(true)
      }
    })

    it('should fail a step with reason', () => {
      const steps: VerificationStep[] = [createStep('email_verification', 'pending', true, 1)]
      const progress = VerificationProgress.fromTrusted(steps)
      const result = progress.failStep('email_verification', 'Invalid email')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const step = result.value.getStep('email_verification')
        expect(step?.status).toBe('failed')
        expect(step?.failureReason).toBe('Invalid email')
      }
    })

    it('should skip a step', () => {
      const steps: VerificationStep[] = [createStep('academic_verification', 'pending', false, 1)]
      const progress = VerificationProgress.fromTrusted(steps)
      const result = progress.skipStep('academic_verification')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.getStep('academic_verification')?.status).toBe('skipped')
      }
    })

    it('should reset a step', () => {
      const steps: VerificationStep[] = [createStep('email_verification', 'completed', true, 1)]
      const progress = VerificationProgress.fromTrusted(steps)
      const result = progress.resetStep('email_verification')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.getStep('email_verification')?.status).toBe('pending')
      }
    })

    it('should fail when updating non-existent step', () => {
      const progress = VerificationProgress.empty()
      const result = progress.completeStep('email_verification')

      expect(Result.isErr(result)).toBe(true)
    })
  })

  describe('getFailedSteps', () => {
    it('should return all failed steps', () => {
      const steps: VerificationStep[] = [
        createStep('email_verification', 'failed', true, 1),
        createStep('profile_completion', 'completed', true, 2),
        createStep('identity_verification', 'failed', true, 3),
      ]
      const progress = VerificationProgress.fromTrusted(steps)

      const failed = progress.getFailedSteps()
      expect(failed.length).toBe(2)
      expect(failed.every((s) => s.status === 'failed')).toBe(true)
    })
  })

  describe('getPendingSteps', () => {
    it('should return all pending steps', () => {
      const steps: VerificationStep[] = [
        createStep('email_verification', 'completed', true, 1),
        createStep('profile_completion', 'pending', true, 2),
        createStep('identity_verification', 'pending', true, 3),
      ]
      const progress = VerificationProgress.fromTrusted(steps)

      const pending = progress.getPendingSteps()
      expect(pending.length).toBe(2)
    })
  })

  describe('getCompletedSteps', () => {
    it('should return all completed steps', () => {
      const steps: VerificationStep[] = [
        createStep('email_verification', 'completed', true, 1),
        createStep('profile_completion', 'completed', true, 2),
        createStep('identity_verification', 'pending', true, 3),
      ]
      const progress = VerificationProgress.fromTrusted(steps)

      const completed = progress.getCompletedSteps()
      expect(completed.length).toBe(2)
    })
  })

  describe('getStepsSorted', () => {
    it('should return steps sorted by order', () => {
      const steps: VerificationStep[] = [
        createStep('identity_verification', 'pending', true, 3),
        createStep('email_verification', 'pending', true, 1),
        createStep('profile_completion', 'pending', true, 2),
      ]
      const progress = VerificationProgress.fromTrusted(steps)

      const sorted = progress.getStepsSorted()
      expect(sorted[0]?.order).toBe(1)
      expect(sorted[1]?.order).toBe(2)
      expect(sorted[2]?.order).toBe(3)
    })
  })

  describe('equals', () => {
    it('should return true for equal progress', () => {
      const steps: VerificationStep[] = [createStep('email_verification', 'completed', true, 1)]
      const progress1 = VerificationProgress.fromTrusted(steps)
      const progress2 = VerificationProgress.fromTrusted(steps)

      expect(progress1.equals(progress2)).toBe(true)
    })

    it('should return false for different step counts', () => {
      const progress1 = VerificationProgress.fromTrusted([
        createStep('email_verification', 'completed', true, 1),
      ])
      const progress2 = VerificationProgress.fromTrusted([
        createStep('email_verification', 'completed', true, 1),
        createStep('profile_completion', 'pending', true, 2),
      ])

      expect(progress1.equals(progress2)).toBe(false)
    })

    it('should return false for different step statuses', () => {
      const progress1 = VerificationProgress.fromTrusted([
        createStep('email_verification', 'completed', true, 1),
      ])
      const progress2 = VerificationProgress.fromTrusted([
        createStep('email_verification', 'pending', true, 1),
      ])

      expect(progress1.equals(progress2)).toBe(false)
    })
  })

  describe('toString', () => {
    it('should return formatted progress string', () => {
      const steps: VerificationStep[] = [
        createStep('email_verification', 'completed', true, 1),
        createStep('profile_completion', 'pending', true, 2),
      ]
      const progress = VerificationProgress.fromTrusted(steps)

      expect(progress.toString()).toContain('1/2')
      expect(progress.toString()).toContain('50%')
    })
  })

  describe('toJSON', () => {
    it('should return serializable object', () => {
      const steps: VerificationStep[] = [createStep('email_verification', 'completed', true, 1)]
      const progress = VerificationProgress.fromTrusted(steps)
      const json = progress.toJSON()

      expect(json.steps).toBeDefined()
      expect(json.progressPercentage).toBe(100)
      expect(json.isComplete).toBe(true)
      expect(json.currentStep).toBeNull()
    })
  })
})
