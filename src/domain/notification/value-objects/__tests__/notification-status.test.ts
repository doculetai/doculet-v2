/**
 * NotificationStatus Value Object Tests
 */

import { describe, it, expect } from 'vitest'
import { NotificationStatus, NOTIFICATION_STATUSES } from '../notification-status'
import { Result } from '@/domain/shared/types'

describe('NotificationStatus', () => {
  describe('create', () => {
    it('should create pending status', () => {
      const result = NotificationStatus.create('pending')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('pending')
        expect(result.value.isPending()).toBe(true)
      }
    })

    it('should create queued status', () => {
      const result = NotificationStatus.create('queued')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('queued')
        expect(result.value.isQueued()).toBe(true)
      }
    })

    it('should create sent status', () => {
      const result = NotificationStatus.create('sent')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('sent')
        expect(result.value.isSent()).toBe(true)
      }
    })

    it('should create delivered status', () => {
      const result = NotificationStatus.create('delivered')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('delivered')
        expect(result.value.isDelivered()).toBe(true)
      }
    })

    it('should create failed status', () => {
      const result = NotificationStatus.create('failed')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('failed')
        expect(result.value.isFailed()).toBe(true)
      }
    })

    it('should create retry_pending status', () => {
      const result = NotificationStatus.create('retry_pending')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('retry_pending')
        expect(result.value.isRetryPending()).toBe(true)
      }
    })

    it('should create cancelled status', () => {
      const result = NotificationStatus.create('cancelled')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('cancelled')
        expect(result.value.isCancelled()).toBe(true)
      }
    })

    it('should normalize case and whitespace', () => {
      const result = NotificationStatus.create('  PENDING  ')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('pending')
      }
    })

    it('should fail for empty string', () => {
      const result = NotificationStatus.create('')

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.message).toBe('Status is required')
      }
    })

    it('should fail for null value', () => {
      const result = NotificationStatus.create(null as unknown as string)

      expect(Result.isErr(result)).toBe(true)
    })

    it('should fail for invalid status', () => {
      const result = NotificationStatus.create('invalid_status')

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.message).toContain('Invalid status')
      }
    })
  })

  describe('fromString', () => {
    it('should create status from string (alias for create)', () => {
      const result = NotificationStatus.fromString('pending')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('pending')
      }
    })
  })

  describe('factory methods', () => {
    it('should create pending status', () => {
      const status = NotificationStatus.pending()
      expect(status.value).toBe('pending')
      expect(status.isPending()).toBe(true)
    })

    it('should create queued status', () => {
      const status = NotificationStatus.queued()
      expect(status.value).toBe('queued')
      expect(status.isQueued()).toBe(true)
    })

    it('should create sent status', () => {
      const status = NotificationStatus.sent()
      expect(status.value).toBe('sent')
      expect(status.isSent()).toBe(true)
    })

    it('should create delivered status', () => {
      const status = NotificationStatus.delivered()
      expect(status.value).toBe('delivered')
      expect(status.isDelivered()).toBe(true)
    })

    it('should create failed status', () => {
      const status = NotificationStatus.failed()
      expect(status.value).toBe('failed')
      expect(status.isFailed()).toBe(true)
    })

    it('should create retryPending status', () => {
      const status = NotificationStatus.retryPending()
      expect(status.value).toBe('retry_pending')
      expect(status.isRetryPending()).toBe(true)
    })

    it('should create cancelled status', () => {
      const status = NotificationStatus.cancelled()
      expect(status.value).toBe('cancelled')
      expect(status.isCancelled()).toBe(true)
    })
  })

  describe('predicates', () => {
    const statuses = {
      pending: NotificationStatus.pending(),
      queued: NotificationStatus.queued(),
      sent: NotificationStatus.sent(),
      delivered: NotificationStatus.delivered(),
      failed: NotificationStatus.failed(),
      retryPending: NotificationStatus.retryPending(),
      cancelled: NotificationStatus.cancelled(),
    }

    it('isPending should only return true for pending status', () => {
      expect(statuses.pending.isPending()).toBe(true)
      expect(statuses.queued.isPending()).toBe(false)
      expect(statuses.sent.isPending()).toBe(false)
      expect(statuses.delivered.isPending()).toBe(false)
      expect(statuses.failed.isPending()).toBe(false)
      expect(statuses.retryPending.isPending()).toBe(false)
      expect(statuses.cancelled.isPending()).toBe(false)
    })

    it('isQueued should only return true for queued status', () => {
      expect(statuses.pending.isQueued()).toBe(false)
      expect(statuses.queued.isQueued()).toBe(true)
      expect(statuses.sent.isQueued()).toBe(false)
    })

    it('isSent should only return true for sent status', () => {
      expect(statuses.sent.isSent()).toBe(true)
      expect(statuses.pending.isSent()).toBe(false)
    })

    it('isDelivered should only return true for delivered status', () => {
      expect(statuses.delivered.isDelivered()).toBe(true)
      expect(statuses.sent.isDelivered()).toBe(false)
    })

    it('isFailed should only return true for failed status', () => {
      expect(statuses.failed.isFailed()).toBe(true)
      expect(statuses.delivered.isFailed()).toBe(false)
    })

    it('isRetryPending should only return true for retry_pending status', () => {
      expect(statuses.retryPending.isRetryPending()).toBe(true)
      expect(statuses.failed.isRetryPending()).toBe(false)
    })

    it('isCancelled should only return true for cancelled status', () => {
      expect(statuses.cancelled.isCancelled()).toBe(true)
      expect(statuses.pending.isCancelled()).toBe(false)
    })
  })

  describe('metadata', () => {
    it('pending status should have correct metadata', () => {
      const status = NotificationStatus.pending()

      expect(status.label).toBe('Pending')
      expect(status.description).toBe('Notification created, awaiting queue')
      expect(status.isTerminal).toBe(false)
      expect(status.isRetryable).toBe(false)
      expect(status.color).toBe('gray')
    })

    it('delivered status should be terminal', () => {
      const status = NotificationStatus.delivered()

      expect(status.isTerminal).toBe(true)
      expect(status.isRetryable).toBe(false)
      expect(status.color).toBe('green')
    })

    it('failed status should be retryable', () => {
      const status = NotificationStatus.failed()

      expect(status.isTerminal).toBe(false)
      expect(status.isRetryable).toBe(true)
      expect(status.color).toBe('red')
    })

    it('cancelled status should be terminal', () => {
      const status = NotificationStatus.cancelled()

      expect(status.isTerminal).toBe(true)
      expect(status.isRetryable).toBe(false)
    })
  })

  describe('state transitions', () => {
    describe('canTransitionTo', () => {
      it('pending can transition to queued', () => {
        const pending = NotificationStatus.pending()
        expect(pending.canTransitionTo(NotificationStatus.queued())).toBe(true)
      })

      it('pending can transition to cancelled', () => {
        const pending = NotificationStatus.pending()
        expect(pending.canTransitionTo(NotificationStatus.cancelled())).toBe(true)
      })

      it('pending cannot transition to sent', () => {
        const pending = NotificationStatus.pending()
        expect(pending.canTransitionTo(NotificationStatus.sent())).toBe(false)
      })

      it('queued can transition to sent', () => {
        const queued = NotificationStatus.queued()
        expect(queued.canTransitionTo(NotificationStatus.sent())).toBe(true)
      })

      it('queued can transition to failed', () => {
        const queued = NotificationStatus.queued()
        expect(queued.canTransitionTo(NotificationStatus.failed())).toBe(true)
      })

      it('queued can transition to cancelled', () => {
        const queued = NotificationStatus.queued()
        expect(queued.canTransitionTo(NotificationStatus.cancelled())).toBe(true)
      })

      it('sent can transition to delivered', () => {
        const sent = NotificationStatus.sent()
        expect(sent.canTransitionTo(NotificationStatus.delivered())).toBe(true)
      })

      it('sent can transition to failed', () => {
        const sent = NotificationStatus.sent()
        expect(sent.canTransitionTo(NotificationStatus.failed())).toBe(true)
      })

      it('delivered cannot transition to any status (terminal)', () => {
        const delivered = NotificationStatus.delivered()
        expect(delivered.canTransitionTo(NotificationStatus.pending())).toBe(false)
        expect(delivered.canTransitionTo(NotificationStatus.queued())).toBe(false)
        expect(delivered.canTransitionTo(NotificationStatus.sent())).toBe(false)
        expect(delivered.canTransitionTo(NotificationStatus.failed())).toBe(false)
      })

      it('failed can transition to retry_pending', () => {
        const failed = NotificationStatus.failed()
        expect(failed.canTransitionTo(NotificationStatus.retryPending())).toBe(true)
      })

      it('retry_pending can transition to queued', () => {
        const retryPending = NotificationStatus.retryPending()
        expect(retryPending.canTransitionTo(NotificationStatus.queued())).toBe(true)
      })

      it('retry_pending can transition to cancelled', () => {
        const retryPending = NotificationStatus.retryPending()
        expect(retryPending.canTransitionTo(NotificationStatus.cancelled())).toBe(true)
      })

      it('cancelled cannot transition to any status (terminal)', () => {
        const cancelled = NotificationStatus.cancelled()
        expect(cancelled.canTransitionTo(NotificationStatus.pending())).toBe(false)
        expect(cancelled.canTransitionTo(NotificationStatus.queued())).toBe(false)
      })
    })

    describe('transitionTo', () => {
      it('should return Ok with new status on valid transition', () => {
        const pending = NotificationStatus.pending()
        const result = pending.transitionTo(NotificationStatus.queued())

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isQueued()).toBe(true)
        }
      })

      it('should return Err on invalid transition', () => {
        const pending = NotificationStatus.pending()
        const result = pending.transitionTo(NotificationStatus.delivered())

        expect(Result.isErr(result)).toBe(true)
        if (Result.isErr(result)) {
          expect(result.error.message).toContain('Cannot transition notification from pending to delivered')
        }
      })

      it('should return Err when transitioning from terminal state', () => {
        const delivered = NotificationStatus.delivered()
        const result = delivered.transitionTo(NotificationStatus.pending())

        expect(Result.isErr(result)).toBe(true)
      })
    })

    describe('getValidTransitions', () => {
      it('pending should have queued and cancelled as valid transitions', () => {
        const pending = NotificationStatus.pending()
        const validTransitions = pending.getValidTransitions()

        expect(validTransitions).toHaveLength(2)
        expect(validTransitions.some((s) => s.isQueued())).toBe(true)
        expect(validTransitions.some((s) => s.isCancelled())).toBe(true)
      })

      it('delivered should have no valid transitions', () => {
        const delivered = NotificationStatus.delivered()
        const validTransitions = delivered.getValidTransitions()

        expect(validTransitions).toHaveLength(0)
      })

      it('failed should have retry_pending as valid transition', () => {
        const failed = NotificationStatus.failed()
        const validTransitions = failed.getValidTransitions()

        expect(validTransitions).toHaveLength(1)
        expect(validTransitions[0].isRetryPending()).toBe(true)
      })
    })
  })

  describe('equals', () => {
    it('should return true for equal statuses', () => {
      const status1 = NotificationStatus.pending()
      const status2 = NotificationStatus.pending()

      expect(status1.equals(status2)).toBe(true)
    })

    it('should return false for different statuses', () => {
      const status1 = NotificationStatus.pending()
      const status2 = NotificationStatus.queued()

      expect(status1.equals(status2)).toBe(false)
    })
  })

  describe('toString', () => {
    it('should return the status value as string', () => {
      expect(NotificationStatus.pending().toString()).toBe('pending')
      expect(NotificationStatus.queued().toString()).toBe('queued')
      expect(NotificationStatus.sent().toString()).toBe('sent')
      expect(NotificationStatus.delivered().toString()).toBe('delivered')
      expect(NotificationStatus.failed().toString()).toBe('failed')
      expect(NotificationStatus.retryPending().toString()).toBe('retry_pending')
      expect(NotificationStatus.cancelled().toString()).toBe('cancelled')
    })
  })

  describe('toJSON', () => {
    it('should return the status value for JSON serialization', () => {
      const status = NotificationStatus.pending()

      expect(status.toJSON()).toBe('pending')
      expect(JSON.stringify({ status })).toBe('{"status":"pending"}')
    })
  })

  describe('NOTIFICATION_STATUSES constant', () => {
    it('should contain all valid statuses', () => {
      expect(NOTIFICATION_STATUSES).toContain('pending')
      expect(NOTIFICATION_STATUSES).toContain('queued')
      expect(NOTIFICATION_STATUSES).toContain('sent')
      expect(NOTIFICATION_STATUSES).toContain('delivered')
      expect(NOTIFICATION_STATUSES).toContain('failed')
      expect(NOTIFICATION_STATUSES).toContain('retry_pending')
      expect(NOTIFICATION_STATUSES).toContain('cancelled')
      expect(NOTIFICATION_STATUSES.length).toBe(7)
    })
  })

  describe('complete state machine flow', () => {
    it('should allow happy path: pending -> queued -> sent -> delivered', () => {
      let status = NotificationStatus.pending()

      // pending -> queued
      let result = status.transitionTo(NotificationStatus.queued())
      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) status = result.value

      // queued -> sent
      result = status.transitionTo(NotificationStatus.sent())
      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) status = result.value

      // sent -> delivered
      result = status.transitionTo(NotificationStatus.delivered())
      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) status = result.value

      expect(status.isDelivered()).toBe(true)
      expect(status.isTerminal).toBe(true)
    })

    it('should allow retry path: pending -> queued -> sent -> failed -> retry_pending -> queued', () => {
      let status = NotificationStatus.pending()

      // pending -> queued
      let result = status.transitionTo(NotificationStatus.queued())
      if (Result.isOk(result)) status = result.value

      // queued -> sent
      result = status.transitionTo(NotificationStatus.sent())
      if (Result.isOk(result)) status = result.value

      // sent -> failed
      result = status.transitionTo(NotificationStatus.failed())
      if (Result.isOk(result)) status = result.value
      expect(status.isFailed()).toBe(true)
      expect(status.isRetryable).toBe(true)

      // failed -> retry_pending
      result = status.transitionTo(NotificationStatus.retryPending())
      if (Result.isOk(result)) status = result.value
      expect(status.isRetryPending()).toBe(true)

      // retry_pending -> queued
      result = status.transitionTo(NotificationStatus.queued())
      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) status = result.value
      expect(status.isQueued()).toBe(true)
    })

    it('should allow cancellation from pending', () => {
      const status = NotificationStatus.pending()
      const result = status.transitionTo(NotificationStatus.cancelled())

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.isCancelled()).toBe(true)
        expect(result.value.isTerminal).toBe(true)
      }
    })
  })
})
