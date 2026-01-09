/**
 * Disbursement Aggregate Root Tests
 *
 * Comprehensive tests for the Disbursement aggregate ensuring:
 * - Factory methods work correctly
 * - State transitions follow the state machine
 * - Domain events are raised correctly
 * - Invariants are enforced
 * - Terminal states are respected
 */

import { describe, it, expect, beforeEach } from 'vitest'
import { Disbursement } from '../disbursement'
import { DisbursementId } from '../../value-objects/disbursement-id'
import { DisbursementStatus } from '../../value-objects/disbursement-status'
import { SponsorshipId } from '../../value-objects/sponsorship-id'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { Result } from '@/domain/shared/types'
import {
  DisbursementCreatedEvent,
  DisbursementApprovedEvent,
  DisbursementRejectedEvent,
  DisbursementProcessingEvent,
  DisbursementCompletedEvent,
  DisbursementFailedEvent,
  DisbursementCancelledEvent,
  DisbursementRefundedEvent,
  DisbursementStatusChangedEvent,
} from '../../events/disbursement-events'

describe('Disbursement', () => {
  let validSponsorId: UserId
  let validRecipientId: UserId
  let validSponsorshipId: SponsorshipId

  beforeEach(() => {
    validSponsorId = UserId.generate()
    validRecipientId = UserId.generate()
    validSponsorshipId = SponsorshipId.generate()
  })

  describe('create factory method', () => {
    it('should create a new disbursement with required fields', () => {
      const result = Disbursement.create({
        sponsorId: validSponsorId,
        recipientId: validRecipientId,
        amountKobo: 500000,
        currency: 'NGN',
        purpose: 'tuition',
        recipientType: 'student',
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const disbursement = result.value
        expect(disbursement.sponsorId.equals(validSponsorId)).toBe(true)
        expect(disbursement.recipientId.equals(validRecipientId)).toBe(true)
        expect(disbursement.amountKobo).toBe(500000)
        expect(disbursement.currency).toBe('NGN')
        expect(disbursement.purpose).toBe('tuition')
        expect(disbursement.recipientType).toBe('student')
        expect(disbursement.status.isPending()).toBe(true)
        expect(disbursement.requiresApproval).toBe(true)
      }
    })

    it('should fail when amount is zero or negative', () => {
      const result = Disbursement.create({
        sponsorId: validSponsorId,
        recipientId: validRecipientId,
        amountKobo: 0,
        currency: 'NGN',
        purpose: 'tuition',
        recipientType: 'student',
      })

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.message).toContain('greater than zero')
      }
    })

    it('should fail when sponsor and recipient are the same', () => {
      const sameUserId = UserId.generate()
      const result = Disbursement.create({
        sponsorId: sameUserId,
        recipientId: sameUserId,
        amountKobo: 500000,
        currency: 'NGN',
        purpose: 'tuition',
        recipientType: 'student',
      })

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.message).toContain('must be different')
      }
    })

    it('should fail when currency is empty', () => {
      const result = Disbursement.create({
        sponsorId: validSponsorId,
        recipientId: validRecipientId,
        amountKobo: 500000,
        currency: '',
        purpose: 'tuition',
        recipientType: 'student',
      })

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.message).toContain('Currency is required')
      }
    })

    it('should create disbursement with optional fields', () => {
      const scheduledDate = new Date('2026-02-01')
      const result = Disbursement.create({
        sponsorId: validSponsorId,
        recipientId: validRecipientId,
        amountKobo: 1000000,
        currency: 'NGN',
        purpose: 'accommodation',
        purposeDescription: 'Semester 1 housing',
        recipientType: 'university',
        sponsorshipId: validSponsorshipId,
        notes: 'Priority disbursement',
        scheduledFor: scheduledDate,
        requiresApproval: false,
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const disbursement = result.value
        expect(disbursement.sponsorshipId?.equals(validSponsorshipId)).toBe(true)
        expect(disbursement.purposeDescription).toBe('Semester 1 housing')
        expect(disbursement.notes).toBe('Priority disbursement')
        expect(disbursement.scheduledFor).toEqual(scheduledDate)
        expect(disbursement.requiresApproval).toBe(false)
      }
    })

    it('should raise DisbursementCreatedEvent on creation', () => {
      const result = Disbursement.create({
        sponsorId: validSponsorId,
        recipientId: validRecipientId,
        amountKobo: 500000,
        currency: 'NGN',
        purpose: 'tuition',
        recipientType: 'student',
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const events = result.value.domainEvents
        expect(events).toHaveLength(1)
        expect(events[0]).toBeInstanceOf(DisbursementCreatedEvent)
        const createdEvent = events[0] as DisbursementCreatedEvent
        expect(createdEvent.amountKobo).toBe(500000)
        expect(createdEvent.currency).toBe('NGN')
        expect(createdEvent.purpose).toBe('tuition')
      }
    })
  })

  describe('approve', () => {
    it('should approve a pending disbursement', () => {
      const createResult = Disbursement.create({
        sponsorId: validSponsorId,
        recipientId: validRecipientId,
        amountKobo: 500000,
        currency: 'NGN',
        purpose: 'tuition',
        recipientType: 'student',
      })

      expect(Result.isOk(createResult)).toBe(true)
      if (Result.isOk(createResult)) {
        const disbursement = createResult.value
        disbursement.clearDomainEvents()

        const approveResult = disbursement.approve('admin-user-123')
        expect(Result.isOk(approveResult)).toBe(true)
        expect(disbursement.status.isApproved()).toBe(true)
        expect(disbursement.approvedBy).toBe('admin-user-123')
        expect(disbursement.approvedAt).not.toBeNull()

        const events = disbursement.domainEvents
        expect(events.some(e => e instanceof DisbursementStatusChangedEvent)).toBe(true)
        expect(events.some(e => e instanceof DisbursementApprovedEvent)).toBe(true)
      }
    })

    it('should fail to approve a non-pending disbursement', () => {
      const createResult = Disbursement.create({
        sponsorId: validSponsorId,
        recipientId: validRecipientId,
        amountKobo: 500000,
        currency: 'NGN',
        purpose: 'tuition',
        recipientType: 'student',
      })

      expect(Result.isOk(createResult)).toBe(true)
      if (Result.isOk(createResult)) {
        const disbursement = createResult.value
        // Approve first
        disbursement.approve('admin-1')
        disbursement.clearDomainEvents()

        // Try to approve again
        const secondApproveResult = disbursement.approve('admin-2')
        expect(Result.isErr(secondApproveResult)).toBe(true)
      }
    })
  })

  describe('reject', () => {
    it('should reject a pending disbursement', () => {
      const createResult = Disbursement.create({
        sponsorId: validSponsorId,
        recipientId: validRecipientId,
        amountKobo: 500000,
        currency: 'NGN',
        purpose: 'tuition',
        recipientType: 'student',
      })

      expect(Result.isOk(createResult)).toBe(true)
      if (Result.isOk(createResult)) {
        const disbursement = createResult.value
        disbursement.clearDomainEvents()

        const rejectResult = disbursement.reject('admin-user-123', 'Insufficient documentation')
        expect(Result.isOk(rejectResult)).toBe(true)
        expect(disbursement.status.isCancelled()).toBe(true)
        expect(disbursement.rejectionReason).toBe('Insufficient documentation')

        const events = disbursement.domainEvents
        expect(events.some(e => e instanceof DisbursementRejectedEvent)).toBe(true)
      }
    })
  })

  describe('startProcessing', () => {
    it('should start processing an approved disbursement', () => {
      const createResult = Disbursement.create({
        sponsorId: validSponsorId,
        recipientId: validRecipientId,
        amountKobo: 500000,
        currency: 'NGN',
        purpose: 'tuition',
        recipientType: 'student',
      })

      expect(Result.isOk(createResult)).toBe(true)
      if (Result.isOk(createResult)) {
        const disbursement = createResult.value
        disbursement.approve('admin-1')
        disbursement.clearDomainEvents()

        const processResult = disbursement.startProcessing('payment-processor')
        expect(Result.isOk(processResult)).toBe(true)
        expect(disbursement.status.isProcessing()).toBe(true)
        expect(disbursement.processedAt).not.toBeNull()

        const events = disbursement.domainEvents
        expect(events.some(e => e instanceof DisbursementProcessingEvent)).toBe(true)
      }
    })

    it('should fail to start processing a pending disbursement', () => {
      const createResult = Disbursement.create({
        sponsorId: validSponsorId,
        recipientId: validRecipientId,
        amountKobo: 500000,
        currency: 'NGN',
        purpose: 'tuition',
        recipientType: 'student',
      })

      expect(Result.isOk(createResult)).toBe(true)
      if (Result.isOk(createResult)) {
        const disbursement = createResult.value
        const processResult = disbursement.startProcessing('payment-processor')
        expect(Result.isErr(processResult)).toBe(true)
      }
    })
  })

  describe('complete', () => {
    it('should complete a processing disbursement', () => {
      const createResult = Disbursement.create({
        sponsorId: validSponsorId,
        recipientId: validRecipientId,
        amountKobo: 500000,
        currency: 'NGN',
        purpose: 'tuition',
        recipientType: 'student',
      })

      expect(Result.isOk(createResult)).toBe(true)
      if (Result.isOk(createResult)) {
        const disbursement = createResult.value
        disbursement.approve('admin-1')
        disbursement.startProcessing('processor')
        disbursement.clearDomainEvents()

        const completedAt = new Date()
        const completeResult = disbursement.complete(completedAt, 'txn-123')
        expect(Result.isOk(completeResult)).toBe(true)
        expect(disbursement.status.isCompleted()).toBe(true)
        expect(disbursement.completedAt).toEqual(completedAt)
        expect(disbursement.transactionId).toBe('txn-123')
        expect(disbursement.isTerminal).toBe(true)

        const events = disbursement.domainEvents
        expect(events.some(e => e instanceof DisbursementCompletedEvent)).toBe(true)
      }
    })

    it('should fail to complete a non-processing disbursement', () => {
      const createResult = Disbursement.create({
        sponsorId: validSponsorId,
        recipientId: validRecipientId,
        amountKobo: 500000,
        currency: 'NGN',
        purpose: 'tuition',
        recipientType: 'student',
      })

      expect(Result.isOk(createResult)).toBe(true)
      if (Result.isOk(createResult)) {
        const disbursement = createResult.value
        disbursement.approve('admin-1')
        // Skip processing step

        const completeResult = disbursement.complete(new Date(), 'txn-123')
        expect(Result.isErr(completeResult)).toBe(true)
        if (Result.isErr(completeResult)) {
          expect(completeResult.error.message).toContain('processing')
        }
      }
    })
  })

  describe('fail', () => {
    it('should fail a processing disbursement', () => {
      const createResult = Disbursement.create({
        sponsorId: validSponsorId,
        recipientId: validRecipientId,
        amountKobo: 500000,
        currency: 'NGN',
        purpose: 'tuition',
        recipientType: 'student',
      })

      expect(Result.isOk(createResult)).toBe(true)
      if (Result.isOk(createResult)) {
        const disbursement = createResult.value
        disbursement.approve('admin-1')
        disbursement.startProcessing('processor')
        disbursement.clearDomainEvents()

        const failedAt = new Date()
        const failResult = disbursement.fail(failedAt, 'Bank rejected transfer')
        expect(Result.isOk(failResult)).toBe(true)
        expect(disbursement.status.isFailed()).toBe(true)
        expect(disbursement.failedAt).toEqual(failedAt)
        expect(disbursement.failureReason).toBe('Bank rejected transfer')
        expect(disbursement.isTerminal).toBe(true)

        const events = disbursement.domainEvents
        expect(events.some(e => e instanceof DisbursementFailedEvent)).toBe(true)
      }
    })

    it('should not be able to fail a non-processing disbursement', () => {
      const createResult = Disbursement.create({
        sponsorId: validSponsorId,
        recipientId: validRecipientId,
        amountKobo: 500000,
        currency: 'NGN',
        purpose: 'tuition',
        recipientType: 'student',
      })

      expect(Result.isOk(createResult)).toBe(true)
      if (Result.isOk(createResult)) {
        const disbursement = createResult.value
        const failResult = disbursement.fail(new Date(), 'Some reason')
        expect(Result.isErr(failResult)).toBe(true)
      }
    })
  })

  describe('cancel', () => {
    it('should cancel a pending disbursement', () => {
      const createResult = Disbursement.create({
        sponsorId: validSponsorId,
        recipientId: validRecipientId,
        amountKobo: 500000,
        currency: 'NGN',
        purpose: 'tuition',
        recipientType: 'student',
      })

      expect(Result.isOk(createResult)).toBe(true)
      if (Result.isOk(createResult)) {
        const disbursement = createResult.value
        disbursement.clearDomainEvents()

        const cancelResult = disbursement.cancel('sponsor-1', 'Changed my mind')
        expect(Result.isOk(cancelResult)).toBe(true)
        expect(disbursement.status.isCancelled()).toBe(true)
        expect(disbursement.rejectionReason).toBe('Changed my mind')
        expect(disbursement.isTerminal).toBe(true)

        const events = disbursement.domainEvents
        expect(events.some(e => e instanceof DisbursementCancelledEvent)).toBe(true)
      }
    })

    it('should cancel an approved disbursement', () => {
      const createResult = Disbursement.create({
        sponsorId: validSponsorId,
        recipientId: validRecipientId,
        amountKobo: 500000,
        currency: 'NGN',
        purpose: 'tuition',
        recipientType: 'student',
      })

      expect(Result.isOk(createResult)).toBe(true)
      if (Result.isOk(createResult)) {
        const disbursement = createResult.value
        disbursement.approve('admin-1')
        disbursement.clearDomainEvents()

        const cancelResult = disbursement.cancel('sponsor-1')
        expect(Result.isOk(cancelResult)).toBe(true)
        expect(disbursement.status.isCancelled()).toBe(true)
      }
    })

    it('should not cancel a processing or completed disbursement', () => {
      const createResult = Disbursement.create({
        sponsorId: validSponsorId,
        recipientId: validRecipientId,
        amountKobo: 500000,
        currency: 'NGN',
        purpose: 'tuition',
        recipientType: 'student',
      })

      expect(Result.isOk(createResult)).toBe(true)
      if (Result.isOk(createResult)) {
        const disbursement = createResult.value
        disbursement.approve('admin-1')
        disbursement.startProcessing('processor')

        const cancelResult = disbursement.cancel('sponsor-1')
        expect(Result.isErr(cancelResult)).toBe(true)
      }
    })
  })

  describe('refund', () => {
    it('should refund a completed disbursement', () => {
      const createResult = Disbursement.create({
        sponsorId: validSponsorId,
        recipientId: validRecipientId,
        amountKobo: 500000,
        currency: 'NGN',
        purpose: 'tuition',
        recipientType: 'student',
      })

      expect(Result.isOk(createResult)).toBe(true)
      if (Result.isOk(createResult)) {
        const disbursement = createResult.value
        disbursement.approve('admin-1')
        disbursement.startProcessing('processor')
        disbursement.complete(new Date(), 'txn-123')
        disbursement.clearDomainEvents()

        const refundResult = disbursement.refund('admin-2', 'University refund request')
        expect(Result.isOk(refundResult)).toBe(true)
        expect(disbursement.status.isRefunded()).toBe(true)
        expect(disbursement.isTerminal).toBe(true)

        const events = disbursement.domainEvents
        expect(events.some(e => e instanceof DisbursementRefundedEvent)).toBe(true)
      }
    })

    it('should not refund a non-completed disbursement', () => {
      const createResult = Disbursement.create({
        sponsorId: validSponsorId,
        recipientId: validRecipientId,
        amountKobo: 500000,
        currency: 'NGN',
        purpose: 'tuition',
        recipientType: 'student',
      })

      expect(Result.isOk(createResult)).toBe(true)
      if (Result.isOk(createResult)) {
        const disbursement = createResult.value
        disbursement.approve('admin-1')

        const refundResult = disbursement.refund('admin-2')
        expect(Result.isErr(refundResult)).toBe(true)
        if (Result.isErr(refundResult)) {
          expect(refundResult.error.message).toContain('completed')
        }
      }
    })
  })

  describe('terminal state enforcement', () => {
    it('should not allow modifications to completed disbursement', () => {
      const createResult = Disbursement.create({
        sponsorId: validSponsorId,
        recipientId: validRecipientId,
        amountKobo: 500000,
        currency: 'NGN',
        purpose: 'tuition',
        recipientType: 'student',
      })

      expect(Result.isOk(createResult)).toBe(true)
      if (Result.isOk(createResult)) {
        const disbursement = createResult.value
        disbursement.approve('admin-1')
        disbursement.startProcessing('processor')
        disbursement.complete(new Date(), 'txn-123')

        // These should all fail
        expect(Result.isErr(disbursement.approve('admin-2'))).toBe(true)
        expect(disbursement.canBeModified).toBe(false)
      }
    })

    it('should not allow modifications to cancelled disbursement', () => {
      const createResult = Disbursement.create({
        sponsorId: validSponsorId,
        recipientId: validRecipientId,
        amountKobo: 500000,
        currency: 'NGN',
        purpose: 'tuition',
        recipientType: 'student',
      })

      expect(Result.isOk(createResult)).toBe(true)
      if (Result.isOk(createResult)) {
        const disbursement = createResult.value
        disbursement.cancel('sponsor-1')

        expect(Result.isErr(disbursement.approve('admin-1'))).toBe(true)
        expect(disbursement.canBeModified).toBe(false)
      }
    })
  })

  describe('updatePaymentDetails', () => {
    it('should update payment details when processing', () => {
      const createResult = Disbursement.create({
        sponsorId: validSponsorId,
        recipientId: validRecipientId,
        amountKobo: 500000,
        currency: 'NGN',
        purpose: 'tuition',
        recipientType: 'student',
      })

      expect(Result.isOk(createResult)).toBe(true)
      if (Result.isOk(createResult)) {
        const disbursement = createResult.value
        disbursement.approve('admin-1')
        disbursement.startProcessing('processor')

        const updateResult = disbursement.updatePaymentDetails(
          'bank_transfer',
          'PAY-REF-123',
          'TXN-456'
        )
        expect(Result.isOk(updateResult)).toBe(true)
        expect(disbursement.paymentMethod).toBe('bank_transfer')
        expect(disbursement.paymentReference).toBe('PAY-REF-123')
        expect(disbursement.transactionId).toBe('TXN-456')
      }
    })

    it('should not update payment details when pending', () => {
      const createResult = Disbursement.create({
        sponsorId: validSponsorId,
        recipientId: validRecipientId,
        amountKobo: 500000,
        currency: 'NGN',
        purpose: 'tuition',
        recipientType: 'student',
      })

      expect(Result.isOk(createResult)).toBe(true)
      if (Result.isOk(createResult)) {
        const disbursement = createResult.value
        const updateResult = disbursement.updatePaymentDetails('bank_transfer')
        expect(Result.isErr(updateResult)).toBe(true)
      }
    })
  })

  describe('updateBankDetails', () => {
    it('should update bank details', () => {
      const createResult = Disbursement.create({
        sponsorId: validSponsorId,
        recipientId: validRecipientId,
        amountKobo: 500000,
        currency: 'NGN',
        purpose: 'tuition',
        recipientType: 'student',
      })

      expect(Result.isOk(createResult)).toBe(true)
      if (Result.isOk(createResult)) {
        const disbursement = createResult.value
        disbursement.updateBankDetails('acc-123', 'First Bank', '4567')

        expect(disbursement.bankAccountId).toBe('acc-123')
        expect(disbursement.bankName).toBe('First Bank')
        expect(disbursement.accountNumberLast4).toBe('4567')
      }
    })
  })

  describe('addNotes', () => {
    it('should add notes to disbursement', () => {
      const createResult = Disbursement.create({
        sponsorId: validSponsorId,
        recipientId: validRecipientId,
        amountKobo: 500000,
        currency: 'NGN',
        purpose: 'tuition',
        recipientType: 'student',
      })

      expect(Result.isOk(createResult)).toBe(true)
      if (Result.isOk(createResult)) {
        const disbursement = createResult.value
        disbursement.addNotes('Initial note', 'user-1')
        expect(disbursement.notes).toBe('Initial note')

        disbursement.addNotes('Follow-up note', 'user-2')
        expect(disbursement.notes).toBe('Initial note\nFollow-up note')
      }
    })
  })

  describe('query methods', () => {
    it('canBeApproved should return true for pending status', () => {
      const createResult = Disbursement.create({
        sponsorId: validSponsorId,
        recipientId: validRecipientId,
        amountKobo: 500000,
        currency: 'NGN',
        purpose: 'tuition',
        recipientType: 'student',
      })

      expect(Result.isOk(createResult)).toBe(true)
      if (Result.isOk(createResult)) {
        expect(createResult.value.canBeApproved()).toBe(true)
      }
    })

    it('canBeProcessed should return true for approved status', () => {
      const createResult = Disbursement.create({
        sponsorId: validSponsorId,
        recipientId: validRecipientId,
        amountKobo: 500000,
        currency: 'NGN',
        purpose: 'tuition',
        recipientType: 'student',
      })

      expect(Result.isOk(createResult)).toBe(true)
      if (Result.isOk(createResult)) {
        const disbursement = createResult.value
        expect(disbursement.canBeProcessed()).toBe(false)

        disbursement.approve('admin-1')
        expect(disbursement.canBeProcessed()).toBe(true)
      }
    })

    it('canBeCancelled should return true for pending or approved status', () => {
      const createResult = Disbursement.create({
        sponsorId: validSponsorId,
        recipientId: validRecipientId,
        amountKobo: 500000,
        currency: 'NGN',
        purpose: 'tuition',
        recipientType: 'student',
      })

      expect(Result.isOk(createResult)).toBe(true)
      if (Result.isOk(createResult)) {
        const disbursement = createResult.value
        expect(disbursement.canBeCancelled()).toBe(true)

        disbursement.approve('admin-1')
        expect(disbursement.canBeCancelled()).toBe(true)

        disbursement.startProcessing('processor')
        expect(disbursement.canBeCancelled()).toBe(false)
      }
    })
  })

  describe('reconstitute', () => {
    it('should reconstitute disbursement from persisted data', () => {
      const id = DisbursementId.generate()
      const auditInfo = {
        createdAt: new Date('2024-01-01'),
        createdBy: validSponsorId.value,
        updatedAt: new Date('2024-01-15'),
        updatedBy: 'admin-123',
      }

      const reconstituted = Disbursement.reconstitute({
        id,
        sponsorId: validSponsorId,
        recipientId: validRecipientId,
        sponsorshipId: validSponsorshipId,
        amountKobo: 750000,
        currency: 'NGN',
        purpose: 'accommodation',
        purposeDescription: 'Housing allowance',
        recipientType: 'university',
        status: DisbursementStatus.completed(),
        requiresApproval: true,
        approvedAt: new Date('2024-01-02'),
        approvedBy: 'admin-1',
        rejectionReason: null,
        paymentMethod: 'bank_transfer',
        paymentReference: 'REF-123',
        transactionId: 'TXN-456',
        bankAccountId: 'acc-789',
        bankName: 'First Bank',
        accountNumberLast4: '1234',
        scheduledFor: null,
        processedAt: new Date('2024-01-03'),
        completedAt: new Date('2024-01-03'),
        failedAt: null,
        failureReason: null,
        supportingDocuments: ['doc-1', 'doc-2'],
        notes: 'Test disbursement',
        auditInfo,
        version: 5,
      })

      expect(reconstituted.id.equals(id)).toBe(true)
      expect(reconstituted.amountKobo).toBe(750000)
      expect(reconstituted.status.isCompleted()).toBe(true)
      expect(reconstituted.version).toBe(5)
      expect(reconstituted.paymentReference).toBe('REF-123')
      expect(reconstituted.domainEvents).toHaveLength(0) // No events on reconstitution
    })
  })

  describe('toJSON', () => {
    it('should serialize disbursement to JSON', () => {
      const createResult = Disbursement.create({
        sponsorId: validSponsorId,
        recipientId: validRecipientId,
        amountKobo: 500000,
        currency: 'NGN',
        purpose: 'tuition',
        recipientType: 'student',
      })

      expect(Result.isOk(createResult)).toBe(true)
      if (Result.isOk(createResult)) {
        const json = createResult.value.toJSON()
        expect(json.amountKobo).toBe(500000)
        expect(json.currency).toBe('NGN')
        expect(json.purpose).toBe('tuition')
        expect(json.status).toBe('pending')
        expect(json.sponsorId).toBe(validSponsorId.value)
        expect(json.recipientId).toBe(validRecipientId.value)
      }
    })
  })

  describe('purpose types', () => {
    const purposeTypes = ['tuition', 'accommodation', 'living_expenses', 'books', 'travel', 'other'] as const

    purposeTypes.forEach((purpose) => {
      it(`should create disbursement with ${purpose} purpose`, () => {
        const result = Disbursement.create({
          sponsorId: validSponsorId,
          recipientId: validRecipientId,
          amountKobo: 500000,
          currency: 'NGN',
          purpose,
          recipientType: 'student',
        })

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.purpose).toBe(purpose)
        }
      })
    })
  })

  describe('recipient types', () => {
    const recipientTypes = ['student', 'university', 'vendor'] as const

    recipientTypes.forEach((recipientType) => {
      it(`should create disbursement with ${recipientType} recipient`, () => {
        const result = Disbursement.create({
          sponsorId: validSponsorId,
          recipientId: validRecipientId,
          amountKobo: 500000,
          currency: 'NGN',
          purpose: 'tuition',
          recipientType,
        })

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.recipientType).toBe(recipientType)
        }
      })
    })
  })
})
