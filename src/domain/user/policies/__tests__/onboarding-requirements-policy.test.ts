/**
 * Onboarding Requirements Policy Tests
 *
 * Tests for the policy that determines required onboarding steps
 * based on user type/role.
 */

import { describe, it, expect } from 'vitest'
import {
  OnboardingRequirementsPolicy,
  type OnboardingContext,
  type StepStatus,
  type PolicyOnboardingStep,
} from '../onboarding-requirements-policy'
import { Result } from '@/domain/shared/types'

describe('OnboardingRequirementsPolicy', () => {
  const now = new Date()
  const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)

  const createStepStatus = (
    step: PolicyOnboardingStep,
    completed: boolean,
    skipped: boolean = false
  ): StepStatus => ({
    step,
    completed,
    completedAt: completed ? oneWeekAgo : undefined,
    skipped,
    skippedAt: skipped ? oneWeekAgo : undefined,
  })

  const createBaseContext = (overrides: Partial<OnboardingContext> = {}): OnboardingContext => ({
    userRole: 'student',
    currentSteps: [],
    accountCreatedAt: oneWeekAgo,
    wasReferred: false,
    isPartnerUser: false,
    country: 'NG',
    currentDate: now,
    isReturningUser: false,
    ...overrides,
  })

  describe('evaluate', () => {
    describe('student role requirements', () => {
      it('should return correct required steps for student', () => {
        const context = createBaseContext({ userRole: 'student' })
        const result = OnboardingRequirementsPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const requiredStepIds = result.value.requiredSteps.map(s => s.id)
          expect(requiredStepIds).toContain('email_verification')
          expect(requiredStepIds).toContain('profile_completion')
          expect(requiredStepIds).toContain('identity_verification')
          expect(requiredStepIds).toContain('university_target_selection')
          expect(requiredStepIds).toContain('program_selection')
          expect(requiredStepIds).toContain('terms_acceptance')
        }
      })

      it('should return correct optional steps for student', () => {
        const context = createBaseContext({ userRole: 'student' })
        const result = OnboardingRequirementsPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const optionalStepIds = result.value.optionalSteps.map(s => s.id)
          expect(optionalStepIds).toContain('phone_verification')
          expect(optionalStepIds).toContain('bank_account_linking')
          expect(optionalStepIds).toContain('document_upload')
          expect(optionalStepIds).toContain('sponsorship_setup')
          expect(optionalStepIds).toContain('tutorial_completion')
        }
      })
    })

    describe('sponsor role requirements', () => {
      it('should return correct required steps for sponsor', () => {
        const context = createBaseContext({ userRole: 'sponsor' })
        const result = OnboardingRequirementsPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const requiredStepIds = result.value.requiredSteps.map(s => s.id)
          expect(requiredStepIds).toContain('email_verification')
          expect(requiredStepIds).toContain('profile_completion')
          expect(requiredStepIds).toContain('identity_verification')
          expect(requiredStepIds).toContain('kyc_submission')
          expect(requiredStepIds).toContain('terms_acceptance')
        }
      })
    })

    describe('university role requirements', () => {
      it('should return correct required steps for university', () => {
        const context = createBaseContext({ userRole: 'university' })
        const result = OnboardingRequirementsPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const requiredStepIds = result.value.requiredSteps.map(s => s.id)
          expect(requiredStepIds).toContain('email_verification')
          expect(requiredStepIds).toContain('profile_completion')
          expect(requiredStepIds).toContain('organization_verification')
          expect(requiredStepIds).toContain('terms_acceptance')
        }
      })

      it('should include api_key_setup as optional for university', () => {
        const context = createBaseContext({ userRole: 'university' })
        const result = OnboardingRequirementsPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const optionalStepIds = result.value.optionalSteps.map(s => s.id)
          expect(optionalStepIds).toContain('api_key_setup')
        }
      })
    })

    describe('admin role requirements', () => {
      it('should have minimal requirements for admin', () => {
        const context = createBaseContext({ userRole: 'admin' })
        const result = OnboardingRequirementsPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const requiredStepIds = result.value.requiredSteps.map(s => s.id)
          expect(requiredStepIds).toContain('email_verification')
          expect(requiredStepIds).toContain('profile_completion')
          expect(requiredStepIds).toContain('terms_acceptance')
          expect(requiredStepIds).not.toContain('identity_verification')
        }
      })
    })

    describe('partner user adjustments', () => {
      it('should make identity_verification optional for partner users', () => {
        const context = createBaseContext({
          userRole: 'student',
          isPartnerUser: true,
          partnerOrganizationId: 'partner_123',
        })
        const result = OnboardingRequirementsPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const requiredStepIds = result.value.requiredSteps.map(s => s.id)
          const optionalStepIds = result.value.optionalSteps.map(s => s.id)
          expect(requiredStepIds).not.toContain('identity_verification')
          expect(optionalStepIds).toContain('identity_verification')
        }
      })
    })

    describe('returning user adjustments', () => {
      it('should make identity_verification optional for returning users with prior verification', () => {
        const context = createBaseContext({
          userRole: 'student',
          isReturningUser: true,
          previousAccountData: {
            hadVerifiedIdentity: true,
            hadLinkedBank: false,
            previousRole: 'student',
          },
        })
        const result = OnboardingRequirementsPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const requiredStepIds = result.value.requiredSteps.map(s => s.id)
          const optionalStepIds = result.value.optionalSteps.map(s => s.id)
          expect(requiredStepIds).not.toContain('identity_verification')
          expect(optionalStepIds).toContain('identity_verification')
        }
      })
    })

    describe('progress calculation', () => {
      it('should calculate 0% progress when no steps completed', () => {
        const context = createBaseContext({ currentSteps: [] })
        const result = OnboardingRequirementsPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.progressPercent).toBe(0)
          expect(result.value.isComplete).toBe(false)
        }
      })

      it('should calculate correct progress with some steps completed', () => {
        const context = createBaseContext({
          currentSteps: [
            createStepStatus('email_verification', true),
            createStepStatus('profile_completion', true),
          ],
        })
        const result = OnboardingRequirementsPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          // 2 out of 6 required steps = 33%
          expect(result.value.progressPercent).toBe(33)
          expect(result.value.isComplete).toBe(false)
        }
      })

      it('should calculate 100% progress when all required steps completed', () => {
        const context = createBaseContext({
          currentSteps: [
            createStepStatus('email_verification', true),
            createStepStatus('profile_completion', true),
            createStepStatus('identity_verification', true),
            createStepStatus('university_target_selection', true),
            createStepStatus('program_selection', true),
            createStepStatus('terms_acceptance', true),
          ],
        })
        const result = OnboardingRequirementsPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.progressPercent).toBe(100)
          expect(result.value.isComplete).toBe(true)
        }
      })
    })

    describe('current step determination', () => {
      it('should identify first step as current when nothing completed', () => {
        const context = createBaseContext({ currentSteps: [] })
        const result = OnboardingRequirementsPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.currentStep?.id).toBe('email_verification')
        }
      })

      it('should identify next step after completed step', () => {
        const context = createBaseContext({
          currentSteps: [createStepStatus('email_verification', true)],
        })
        const result = OnboardingRequirementsPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.currentStep?.id).toBe('profile_completion')
        }
      })

      it('should skip steps with unmet prerequisites', () => {
        const context = createBaseContext({
          currentSteps: [
            createStepStatus('email_verification', true),
            // profile_completion not done, so identity_verification can't be current
          ],
        })
        const result = OnboardingRequirementsPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.currentStep?.id).toBe('profile_completion')
        }
      })

      it('should skip over skipped steps', () => {
        const context = createBaseContext({
          userRole: 'student',
          currentSteps: [
            createStepStatus('email_verification', true),
            createStepStatus('profile_completion', true),
            createStepStatus('identity_verification', true),
            createStepStatus('university_target_selection', false, true), // skipped
          ],
        })
        const result = OnboardingRequirementsPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          // Should move to program_selection since university_target_selection is skipped
          expect(result.value.currentStep?.id).not.toBe('university_target_selection')
        }
      })

      it('should return null when all steps complete', () => {
        const context = createBaseContext({
          currentSteps: [
            createStepStatus('email_verification', true),
            createStepStatus('profile_completion', true),
            createStepStatus('identity_verification', true),
            createStepStatus('university_target_selection', true),
            createStepStatus('program_selection', true),
            createStepStatus('terms_acceptance', true),
          ],
        })
        const result = OnboardingRequirementsPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.currentStep).toBeNull()
        }
      })
    })

    describe('next steps calculation', () => {
      it('should return up to 3 next steps', () => {
        const context = createBaseContext({
          currentSteps: [createStepStatus('email_verification', true)],
        })
        const result = OnboardingRequirementsPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.nextSteps.length).toBeLessThanOrEqual(3)
        }
      })

      it('should not include current step in next steps', () => {
        const context = createBaseContext({ currentSteps: [] })
        const result = OnboardingRequirementsPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const nextStepIds = result.value.nextSteps.map(s => s.id)
          expect(nextStepIds).not.toContain(result.value.currentStep?.id)
        }
      })
    })

    describe('estimated remaining time', () => {
      it('should calculate total remaining time', () => {
        const context = createBaseContext({ currentSteps: [] })
        const result = OnboardingRequirementsPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.estimatedRemainingMinutes).toBeGreaterThan(0)
        }
      })

      it('should be zero when all steps complete', () => {
        const context = createBaseContext({
          currentSteps: [
            createStepStatus('email_verification', true),
            createStepStatus('profile_completion', true),
            createStepStatus('identity_verification', true),
            createStepStatus('university_target_selection', true),
            createStepStatus('program_selection', true),
            createStepStatus('terms_acceptance', true),
          ],
        })
        const result = OnboardingRequirementsPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.estimatedRemainingMinutes).toBe(0)
        }
      })
    })

    describe('deadline handling', () => {
      it('should calculate days remaining for student (30-day deadline)', () => {
        const context = createBaseContext({
          userRole: 'student',
          accountCreatedAt: oneWeekAgo,
        })
        const result = OnboardingRequirementsPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.daysRemaining).toBe(23) // 30 - 7 = 23
        }
      })

      it('should calculate days remaining for sponsor (14-day deadline)', () => {
        const context = createBaseContext({
          userRole: 'sponsor',
          accountCreatedAt: oneWeekAgo,
        })
        const result = OnboardingRequirementsPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.daysRemaining).toBe(7) // 14 - 7 = 7
        }
      })

      it('should calculate days remaining for university (7-day deadline)', () => {
        const context = createBaseContext({
          userRole: 'university',
          accountCreatedAt: oneWeekAgo,
        })
        const result = OnboardingRequirementsPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.daysRemaining).toBe(0) // 7 - 7 = 0
        }
      })

      it('should not have deadline for admin', () => {
        const context = createBaseContext({ userRole: 'admin' })
        const result = OnboardingRequirementsPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.daysRemaining).toBeUndefined()
        }
      })

      it('should not go below 0 days remaining', () => {
        const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
        const context = createBaseContext({
          userRole: 'university',
          accountCreatedAt: thirtyDaysAgo,
        })
        const result = OnboardingRequirementsPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.daysRemaining).toBe(0)
        }
      })
    })

    describe('status message generation', () => {
      it('should generate completion message when done', () => {
        const context = createBaseContext({
          currentSteps: [
            createStepStatus('email_verification', true),
            createStepStatus('profile_completion', true),
            createStepStatus('identity_verification', true),
            createStepStatus('university_target_selection', true),
            createStepStatus('program_selection', true),
            createStepStatus('terms_acceptance', true),
          ],
        })
        const result = OnboardingRequirementsPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.statusMessage).toContain('complete')
        }
      })

      it('should include progress percentage in status', () => {
        const context = createBaseContext({
          currentSteps: [createStepStatus('email_verification', true)],
        })
        const result = OnboardingRequirementsPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.statusMessage).toContain('%')
        }
      })

      it('should mention next step in status', () => {
        const context = createBaseContext({ currentSteps: [] })
        const result = OnboardingRequirementsPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.statusMessage).toContain('Next')
        }
      })

      it('should warn about approaching deadline', () => {
        const almostDeadline = new Date(now.getTime() - 28 * 24 * 60 * 60 * 1000)
        const context = createBaseContext({
          userRole: 'student',
          accountCreatedAt: almostDeadline,
          currentSteps: [],
        })
        const result = OnboardingRequirementsPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.statusMessage).toContain('day')
        }
      })
    })

    describe('recommendations', () => {
      it('should recommend bank linking for students with verified identity', () => {
        const context = createBaseContext({
          userRole: 'student',
          currentSteps: [
            createStepStatus('email_verification', true),
            createStepStatus('profile_completion', true),
            createStepStatus('identity_verification', true),
          ],
        })
        const result = OnboardingRequirementsPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.recommendations.some(r => r.includes('bank'))).toBe(true)
        }
      })

      it('should recommend phone verification when not done', () => {
        const context = createBaseContext({ currentSteps: [] })
        const result = OnboardingRequirementsPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.recommendations.some(r => r.includes('phone'))).toBe(true)
        }
      })

      it('should recommend sponsorship setup for students', () => {
        const context = createBaseContext({
          userRole: 'student',
          currentSteps: [],
        })
        const result = OnboardingRequirementsPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.recommendations.some(r => r.includes('sponsor'))).toBe(true)
        }
      })

      it('should limit recommendations to 3', () => {
        const context = createBaseContext({ currentSteps: [] })
        const result = OnboardingRequirementsPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.recommendations.length).toBeLessThanOrEqual(3)
        }
      })
    })

    describe('step ordering', () => {
      it('should return steps sorted by order', () => {
        const context = createBaseContext()
        const result = OnboardingRequirementsPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const orders = result.value.requiredSteps.map(s => s.order)
          for (let i = 1; i < orders.length; i++) {
            const currentOrder = orders[i]
            const previousOrder = orders[i - 1]
            if (currentOrder !== undefined && previousOrder !== undefined) {
              expect(currentOrder).toBeGreaterThanOrEqual(previousOrder)
            }
          }
        }
      })
    })
  })

  describe('canSkipStep', () => {
    it('should allow skipping optional steps', () => {
      const result = OnboardingRequirementsPolicy.canSkipStep('phone_verification', 'student')
      expect(result.canSkip).toBe(true)
    })

    it('should not allow skipping required non-skippable steps', () => {
      const result = OnboardingRequirementsPolicy.canSkipStep('email_verification', 'student')
      expect(result.canSkip).toBe(false)
      expect(result.reason).toContain('required')
    })

    it('should return false for unknown step', () => {
      const result = OnboardingRequirementsPolicy.canSkipStep('unknown_step' as PolicyOnboardingStep, 'student')
      expect(result.canSkip).toBe(false)
      expect(result.reason).toContain('Unknown')
    })
  })

  describe('getStepDefinition', () => {
    it('should return step definition for valid step', () => {
      const definition = OnboardingRequirementsPolicy.getStepDefinition('email_verification')
      expect(definition).toBeDefined()
      expect(definition?.id).toBe('email_verification')
      expect(definition?.name).toBe('Verify Email')
    })

    it('should return undefined for invalid step', () => {
      const definition = OnboardingRequirementsPolicy.getStepDefinition('invalid' as PolicyOnboardingStep)
      expect(definition).toBeUndefined()
    })
  })

  describe('getAllStepDefinitions', () => {
    it('should return all step definitions', () => {
      const definitions = OnboardingRequirementsPolicy.getAllStepDefinitions()
      expect(Object.keys(definitions).length).toBeGreaterThan(10)
      expect(definitions.email_verification).toBeDefined()
      expect(definitions.terms_acceptance).toBeDefined()
    })
  })

  describe('getRoleRequirements', () => {
    it('should return requirements for student role', () => {
      const requirements = OnboardingRequirementsPolicy.getRoleRequirements('student')

      expect(requirements.required).toContain('email_verification')
      expect(requirements.required).toContain('identity_verification')
      expect(requirements.optional).toContain('bank_account_linking')
      expect(requirements.deadlineDays).toBe(30)
    })

    it('should return requirements for sponsor role', () => {
      const requirements = OnboardingRequirementsPolicy.getRoleRequirements('sponsor')

      expect(requirements.required).toContain('kyc_submission')
      expect(requirements.deadlineDays).toBe(14)
    })

    it('should return requirements for university role', () => {
      const requirements = OnboardingRequirementsPolicy.getRoleRequirements('university')

      expect(requirements.required).toContain('organization_verification')
      expect(requirements.optional).toContain('api_key_setup')
      expect(requirements.deadlineDays).toBe(7)
    })

    it('should return requirements for admin role', () => {
      const requirements = OnboardingRequirementsPolicy.getRoleRequirements('admin')

      expect(requirements.required).not.toContain('identity_verification')
      expect(requirements.deadlineDays).toBeNull()
    })
  })
})
