/**
 * DocumentStatus Value Object Tests
 *
 * Comprehensive tests for the DocumentStatus value object ensuring:
 * - Factory methods work correctly
 * - State transitions are validated
 * - Status metadata is correct
 * - Value object equality works correctly
 */

import { describe, it, expect } from 'vitest'
import { DocumentStatus, DOCUMENT_STATUSES } from '../document-status'
import { Result } from '@/domain/shared/types'
import { ValidationError, InvalidStateTransitionError } from '@/domain/shared/errors'

describe('DocumentStatus', () => {
  describe('create factory method', () => {
    it('should create valid status for all status types', () => {
      for (const statusValue of DOCUMENT_STATUSES) {
        const result = DocumentStatus.create(statusValue)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.value).toBe(statusValue)
        }
      }
    })

    it('should reject invalid status', () => {
      const result = DocumentStatus.create('invalid' as any)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error).toBeInstanceOf(ValidationError)
      }
    })
  })

  describe('state transitions', () => {
    it('should allow valid transitions', () => {
      const draft = DocumentStatus.create('draft').value
      const uploading = DocumentStatus.create('uploading').value

      const result = draft.transitionTo(uploading)

      expect(Result.isOk(result)).toBe(true)
    })

    it('should reject invalid transitions', () => {
      const draft = DocumentStatus.create('draft').value
      const verified = DocumentStatus.create('verified').value

      const result = draft.transitionTo(verified)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error).toBeInstanceOf(InvalidStateTransitionError)
      }
    })

    it('should allow transition from uploaded to processing', () => {
      const uploaded = DocumentStatus.create('uploaded').value
      const processing = DocumentStatus.create('processing').value

      const result = uploaded.transitionTo(processing)

      expect(Result.isOk(result)).toBe(true)
    })

    it('should allow transition from processing to analyzed', () => {
      const processing = DocumentStatus.create('processing').value
      const analyzed = DocumentStatus.create('analyzed').value

      const result = processing.transitionTo(analyzed)

      expect(Result.isOk(result)).toBe(true)
    })

    it('should allow transition from analyzed to verified', () => {
      const analyzed = DocumentStatus.create('analyzed').value
      const verified = DocumentStatus.create('verified').value

      const result = analyzed.transitionTo(verified)

      expect(Result.isOk(result)).toBe(true)
    })

    it('should not allow transition from archived (terminal state)', () => {
      const archived = DocumentStatus.create('archived').value
      const uploaded = DocumentStatus.create('uploaded').value

      const result = archived.transitionTo(uploaded)

      expect(Result.isErr(result)).toBe(true)
    })
  })

  describe('status metadata', () => {
    it('should return correct label for all statuses', () => {
      for (const statusValue of DOCUMENT_STATUSES) {
        const status = DocumentStatus.create(statusValue).value

        expect(status.label).toBeTruthy()
        expect(typeof status.label).toBe('string')
      }
    })

    it('should return correct description for all statuses', () => {
      for (const statusValue of DOCUMENT_STATUSES) {
        const status = DocumentStatus.create(statusValue).value

        expect(status.description).toBeTruthy()
        expect(typeof status.description).toBe('string')
      }
    })

    it('should identify terminal states correctly', () => {
      const archived = DocumentStatus.create('archived').value
      expect(archived.isTerminal).toBe(true)

      const verified = DocumentStatus.create('verified').value
      expect(verified.isTerminal).toBe(false)
    })

    it('should identify shareable statuses correctly', () => {
      const analyzed = DocumentStatus.create('analyzed').value
      expect(analyzed.canShare).toBe(true)

      const verified = DocumentStatus.create('verified').value
      expect(verified.canShare).toBe(true)

      const draft = DocumentStatus.create('draft').value
      expect(draft.canShare).toBe(false)
    })

    it('should identify deletable statuses correctly', () => {
      const draft = DocumentStatus.create('draft').value
      expect(draft.canDelete).toBe(true)

      const uploaded = DocumentStatus.create('uploaded').value
      expect(uploaded.canDelete).toBe(true)

      const processing = DocumentStatus.create('processing').value
      expect(processing.canDelete).toBe(false)
    })
  })

  describe('equality', () => {
    it('should be equal to another status with same value', () => {
      const status1 = DocumentStatus.create('verified').value
      const status2 = DocumentStatus.create('verified').value

      expect(status1.equals(status2)).toBe(true)
    })

    it('should not be equal to status with different value', () => {
      const status1 = DocumentStatus.create('draft').value
      const status2 = DocumentStatus.create('verified').value

      expect(status1.equals(status2)).toBe(false)
    })
  })

  describe('isPending, isProcessing, isVerified, etc.', () => {
    it('should correctly identify pending status', () => {
      const uploaded = DocumentStatus.create('uploaded').value
      expect(uploaded.isPending()).toBe(true)

      const verified = DocumentStatus.create('verified').value
      expect(verified.isPending()).toBe(false)
    })

    it('should correctly identify processing status', () => {
      const processing = DocumentStatus.create('processing').value
      expect(processing.isProcessing()).toBe(true)

      // Note: analyzed is not processing, it's the step after processing
      const uploaded = DocumentStatus.create('uploaded').value
      expect(uploaded.isProcessing()).toBe(false)
    })

    it('should correctly identify verified status', () => {
      const verified = DocumentStatus.create('verified').value
      expect(verified.isVerified()).toBe(true)

      const rejected = DocumentStatus.create('rejected').value
      expect(rejected.isVerified()).toBe(false)
    })

    it('should correctly identify rejected status', () => {
      const rejected = DocumentStatus.create('rejected').value
      expect(rejected.isRejected()).toBe(true)

      const verified = DocumentStatus.create('verified').value
      expect(verified.isRejected()).toBe(false)
    })
  })
})

