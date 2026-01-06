/**
 * ApplicationStatus Value Object Tests
 */

import { describe, it, expect } from 'vitest'
import { ApplicationStatus, APPLICATION_STATUSES } from '../application-status'
import { Result } from '@/domain/shared/types'

describe('ApplicationStatus', () => {
  describe('create', () => {
    it('should create ApplicationStatus from valid string', () => {
      const result = ApplicationStatus.create('draft')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('draft')
      }
    })

    it('should fail for invalid status', () => {
      const result = ApplicationStatus.create('invalid_status')

      expect(Result.isErr(result)).toBe(true)
    })

    it.each(APPLICATION_STATUSES)('should accept valid status: %s', (status) => {
      const result = ApplicationStatus.create(status)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe(status)
      }
    })
  })

  describe('factory methods', () => {
    it('should create draft status', () => {
      const status = ApplicationStatus.draft()
      expect(status.value).toBe('draft')
      expect(status.isDraft()).toBe(true)
    })

    it('should create submitted status', () => {
      const status = ApplicationStatus.submitted()
      expect(status.value).toBe('submitted')
      expect(status.isSubmitted()).toBe(true)
    })

    it('should create under_review status', () => {
      const status = ApplicationStatus.underReview()
      expect(status.value).toBe('under_review')
      expect(status.isUnderReview()).toBe(true)
    })

    it('should create accepted status', () => {
      const status = ApplicationStatus.accepted()
      expect(status.value).toBe('accepted')
      expect(status.isAccepted()).toBe(true)
    })

    it('should create rejected status', () => {
      const status = ApplicationStatus.rejected()
      expect(status.value).toBe('rejected')
      expect(status.isRejected()).toBe(true)
    })

    it('should create enrolled status', () => {
      const status = ApplicationStatus.enrolled()
      expect(status.value).toBe('enrolled')
      expect(status.isEnrolled()).toBe(true)
    })

    it('should create withdrawn status', () => {
      const status = ApplicationStatus.withdrawn()
      expect(status.value).toBe('withdrawn')
      expect(status.isWithdrawn()).toBe(true)
    })

    it('should create documents_requested status', () => {
      const status = ApplicationStatus.documentsRequested()
      expect(status.value).toBe('documents_requested')
      expect(status.isDocumentsRequested()).toBe(true)
    })

    it('should create waitlisted status', () => {
      const status = ApplicationStatus.waitlisted()
      expect(status.value).toBe('waitlisted')
      expect(status.isWaitlisted()).toBe(true)
    })
  })

  describe('metadata', () => {
    it('should return correct label', () => {
      const status = ApplicationStatus.draft()
      expect(status.label).toBe('Draft')
    })

    it('should return correct description', () => {
      const status = ApplicationStatus.draft()
      expect(status.description).toContain('in progress')
    })

    it('should indicate terminal states', () => {
      expect(ApplicationStatus.rejected().isTerminal).toBe(true)
      expect(ApplicationStatus.enrolled().isTerminal).toBe(true)
      expect(ApplicationStatus.withdrawn().isTerminal).toBe(true)
      expect(ApplicationStatus.draft().isTerminal).toBe(false)
    })

    it('should indicate who requires action', () => {
      expect(ApplicationStatus.draft().requiresAction).toBe('student')
      expect(ApplicationStatus.submitted().requiresAction).toBe('university')
      expect(ApplicationStatus.underReview().requiresAction).toBe('university')
      expect(ApplicationStatus.accepted().requiresAction).toBe('student')
      expect(ApplicationStatus.rejected().requiresAction).toBe('none')
    })
  })

  describe('predicates', () => {
    it('should correctly identify pending statuses', () => {
      expect(ApplicationStatus.draft().isPending()).toBe(true)
      expect(ApplicationStatus.submitted().isPending()).toBe(true)
      expect(ApplicationStatus.underReview().isPending()).toBe(true)
      expect(ApplicationStatus.documentsRequested().isPending()).toBe(true)
      expect(ApplicationStatus.waitlisted().isPending()).toBe(true)
      expect(ApplicationStatus.accepted().isPending()).toBe(false)
      expect(ApplicationStatus.rejected().isPending()).toBe(false)
    })

    it('should correctly identify active statuses', () => {
      expect(ApplicationStatus.draft().isActive()).toBe(true)
      expect(ApplicationStatus.submitted().isActive()).toBe(true)
      expect(ApplicationStatus.rejected().isActive()).toBe(false)
      expect(ApplicationStatus.withdrawn().isActive()).toBe(false)
    })

    it('should correctly identify editable status', () => {
      expect(ApplicationStatus.draft().canBeEdited()).toBe(true)
      expect(ApplicationStatus.submitted().canBeEdited()).toBe(false)
      expect(ApplicationStatus.accepted().canBeEdited()).toBe(false)
    })

    it('should correctly identify withdrawable statuses', () => {
      expect(ApplicationStatus.draft().canBeWithdrawn()).toBe(true)
      expect(ApplicationStatus.submitted().canBeWithdrawn()).toBe(true)
      expect(ApplicationStatus.underReview().canBeWithdrawn()).toBe(true)
      expect(ApplicationStatus.accepted().canBeWithdrawn()).toBe(true)
      expect(ApplicationStatus.withdrawn().canBeWithdrawn()).toBe(false)
    })
  })

  describe('state machine', () => {
    it('should allow valid transition from draft to submitted', () => {
      const current = ApplicationStatus.draft()
      const target = ApplicationStatus.submitted()

      expect(current.canTransitionTo(target)).toBe(true)
    })

    it('should allow valid transition from submitted to under_review', () => {
      const current = ApplicationStatus.submitted()
      const target = ApplicationStatus.underReview()

      expect(current.canTransitionTo(target)).toBe(true)
    })

    it('should allow valid transition from under_review to accepted', () => {
      const current = ApplicationStatus.underReview()
      const target = ApplicationStatus.accepted()

      expect(current.canTransitionTo(target)).toBe(true)
    })

    it('should allow valid transition from under_review to rejected', () => {
      const current = ApplicationStatus.underReview()
      const target = ApplicationStatus.rejected()

      expect(current.canTransitionTo(target)).toBe(true)
    })

    it('should allow valid transition from under_review to waitlisted', () => {
      const current = ApplicationStatus.underReview()
      const target = ApplicationStatus.waitlisted()

      expect(current.canTransitionTo(target)).toBe(true)
    })

    it('should allow valid transition from under_review to documents_requested', () => {
      const current = ApplicationStatus.underReview()
      const target = ApplicationStatus.documentsRequested()

      expect(current.canTransitionTo(target)).toBe(true)
    })

    it('should allow valid transition from waitlisted to accepted', () => {
      const current = ApplicationStatus.waitlisted()
      const target = ApplicationStatus.accepted()

      expect(current.canTransitionTo(target)).toBe(true)
    })

    it('should allow valid transition from accepted to enrolled', () => {
      const current = ApplicationStatus.accepted()
      const target = ApplicationStatus.enrolled()

      expect(current.canTransitionTo(target)).toBe(true)
    })

    it('should disallow invalid transition from draft to accepted', () => {
      const current = ApplicationStatus.draft()
      const target = ApplicationStatus.accepted()

      expect(current.canTransitionTo(target)).toBe(false)
    })

    it('should disallow transition from terminal state', () => {
      const current = ApplicationStatus.withdrawn()
      const target = ApplicationStatus.draft()

      expect(current.canTransitionTo(target)).toBe(false)
    })

    it('should successfully transition when valid', () => {
      const current = ApplicationStatus.draft()
      const target = ApplicationStatus.submitted()
      const result = current.transitionTo(target)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('submitted')
      }
    })

    it('should fail transition when invalid', () => {
      const current = ApplicationStatus.draft()
      const target = ApplicationStatus.accepted()
      const result = current.transitionTo(target)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.currentState).toBe('draft')
        expect(result.error.attemptedState).toBe('accepted')
      }
    })

    it('should return valid transitions', () => {
      const status = ApplicationStatus.underReview()
      const validTransitions = status.getValidTransitions()

      expect(validTransitions).toContain('documents_requested')
      expect(validTransitions).toContain('waitlisted')
      expect(validTransitions).toContain('accepted')
      expect(validTransitions).toContain('rejected')
      expect(validTransitions).toContain('withdrawn')
    })
  })

  describe('equals', () => {
    it('should return true for equal statuses', () => {
      const status1 = ApplicationStatus.draft()
      const status2 = ApplicationStatus.draft()

      expect(status1.equals(status2)).toBe(true)
    })

    it('should return false for different statuses', () => {
      const status1 = ApplicationStatus.draft()
      const status2 = ApplicationStatus.submitted()

      expect(status1.equals(status2)).toBe(false)
    })
  })

  describe('toString', () => {
    it('should return the status value', () => {
      const status = ApplicationStatus.draft()
      expect(status.toString()).toBe('draft')
    })
  })

  describe('toJSON', () => {
    it('should return serializable object', () => {
      const status = ApplicationStatus.draft()
      const json = status.toJSON()

      expect(json.value).toBe('draft')
      expect(json.label).toBe('Draft')
      expect(json.isTerminal).toBe(false)
    })
  })
})
