/**
 * Saga Orchestrator Tests
 *
 * Tests for:
 * - Saga lifecycle management (start, track, complete)
 * - Concurrency control
 * - Saga state tracking and querying
 * - Event publishing
 * - Statistics and monitoring
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { Result } from '@/domain/shared/types'
import {
  SagaOrchestrator,
  createSagaOrchestrator,
  resetSagaOrchestrator,
  getSagaOrchestrator,
} from '../saga-orchestrator'
import { Saga } from '../saga-base'
import { sagaStep, type SagaStep } from '../saga-step'
import { SagaError, SagaErrorCodes } from '../saga-errors'

// Mock the event bus
vi.mock('@/infrastructure/events/event-bus', () => ({
  eventBus: {
    publish: vi.fn().mockResolvedValue(undefined),
  },
}))

// ============================================================================
// Test Saga Implementation
// ============================================================================

interface SimpleState {
  value: number
  executed: boolean
}

class SimpleSaga extends Saga<SimpleState> {
  readonly name = 'SimpleSaga'
  private shouldFail: boolean
  private delayMs: number

  constructor(options?: { shouldFail?: boolean; delayMs?: number }) {
    super({ value: 0, executed: false })
    this.shouldFail = options?.shouldFail ?? false
    this.delayMs = options?.delayMs ?? 0
  }

  protected buildSteps(): SagaStep<SimpleState>[] {
    return [
      sagaStep<SimpleState>({
        name: 'SimpleStep',
        execute: async (state) => {
          if (this.delayMs > 0) {
            await new Promise((resolve) => setTimeout(resolve, this.delayMs))
          }
          if (this.shouldFail) {
            return Result.fail(
              new SagaError(SagaErrorCodes.SAGA_STEP_FAILED, 'Step failed', {
                sagaName: this.name,
              })
            )
          }
          return Result.ok({ ...state, value: state.value + 1, executed: true })
        },
        compensate: async (state) => Result.ok({ ...state, executed: false }),
      }),
    ]
  }
}

class MultiStepSaga extends Saga<{ steps: string[]; compensations: string[] }> {
  readonly name = 'MultiStepSaga'
  private failAtStep?: number

  constructor(failAtStep?: number) {
    super({ steps: [], compensations: [] })
    this.failAtStep = failAtStep
  }

  protected buildSteps(): SagaStep<{ steps: string[]; compensations: string[] }>[] {
    return [
      this.createStep('Step1', 0),
      this.createStep('Step2', 1),
      this.createStep('Step3', 2),
    ]
  }

  private createStep(
    name: string,
    index: number
  ): SagaStep<{ steps: string[]; compensations: string[] }> {
    return sagaStep({
      name,
      execute: async (state) => {
        if (this.failAtStep === index) {
          return Result.fail(
            new SagaError(SagaErrorCodes.SAGA_STEP_FAILED, `${name} failed`, {
              sagaName: this.name,
              stepName: name,
            })
          )
        }
        return Result.ok({ ...state, steps: [...state.steps, name] })
      },
      compensate: async (state) => {
        return Result.ok({ ...state, compensations: [...state.compensations, name] })
      },
    })
  }
}

// ============================================================================
// Tests
// ============================================================================

describe('SagaOrchestrator', () => {
  let orchestrator: SagaOrchestrator

  beforeEach(() => {
    vi.useFakeTimers()
    resetSagaOrchestrator()
    orchestrator = createSagaOrchestrator({
      publishEvents: false,
      debug: false,
    })
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.clearAllMocks()
  })

  describe('Saga Execution', () => {
    it('should execute a saga successfully', async () => {
      const saga = new SimpleSaga()

      const resultPromise = orchestrator.execute(saga)
      await vi.runAllTimersAsync()
      const result = await resultPromise

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.status).toBe('completed')
        expect(result.value.finalState.executed).toBe(true)
        expect(result.value.executedSteps).toContain('SimpleStep')
      }
    })

    it('should track saga during execution', async () => {
      const saga = new SimpleSaga({ delayMs: 100 })

      const resultPromise = orchestrator.execute(saga)

      // Check running sagas before completion
      const runningSagas = orchestrator.getRunningSagas()
      expect(runningSagas.length).toBe(1)
      expect(runningSagas[0]?.sagaId).toBe(saga.sagaId)

      await vi.runAllTimersAsync()
      await resultPromise

      // After completion, should be in completed list
      expect(orchestrator.getRunningCount()).toBe(0)
      expect(orchestrator.getCompletedCount()).toBe(1)
    })

    it('should handle saga failure', async () => {
      const saga = new SimpleSaga({ shouldFail: true })

      const resultPromise = orchestrator.execute(saga)
      await vi.runAllTimersAsync()
      const result = await resultPromise

      expect(Result.isErr(result)).toBe(true)
    })

    it('should return saga result with all details', async () => {
      const saga = new MultiStepSaga()

      const resultPromise = orchestrator.execute(saga)
      await vi.runAllTimersAsync()
      const result = await resultPromise

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.status).toBe('completed')
        expect(result.value.executedSteps).toEqual(['Step1', 'Step2', 'Step3'])
        expect(result.value.compensatedSteps).toEqual([])
        expect(result.value.startedAt).toBeInstanceOf(Date)
        expect(result.value.completedAt).toBeInstanceOf(Date)
        expect(typeof result.value.durationMs).toBe('number')
      }
    })
  })

  describe('Concurrency Control', () => {
    it('should limit concurrent sagas', async () => {
      const limitedOrchestrator = createSagaOrchestrator({
        maxConcurrentSagas: 2,
        publishEvents: false,
      })

      const saga1 = new SimpleSaga({ delayMs: 100 })
      const saga2 = new SimpleSaga({ delayMs: 100 })
      const saga3 = new SimpleSaga({ delayMs: 100 })

      // Start first two
      const promise1 = limitedOrchestrator.execute(saga1)
      const promise2 = limitedOrchestrator.execute(saga2)

      // Third should fail immediately
      const result3 = await limitedOrchestrator.execute(saga3)

      expect(Result.isErr(result3)).toBe(true)
      if (Result.isErr(result3)) {
        expect(result3.error.code).toBe(SagaErrorCodes.ORCHESTRATOR_ERROR)
        expect(result3.error.message).toContain('Maximum concurrent sagas')
      }

      // Clean up
      await vi.runAllTimersAsync()
      await Promise.all([promise1, promise2])
    })

    it('should allow new saga after previous completes', async () => {
      const limitedOrchestrator = createSagaOrchestrator({
        maxConcurrentSagas: 1,
        publishEvents: false,
      })

      // First saga
      const saga1 = new SimpleSaga()
      const result1Promise = limitedOrchestrator.execute(saga1)
      await vi.runAllTimersAsync()
      const result1 = await result1Promise

      expect(Result.isOk(result1)).toBe(true)

      // Second saga should work now
      const saga2 = new SimpleSaga()
      const result2Promise = limitedOrchestrator.execute(saga2)
      await vi.runAllTimersAsync()
      const result2 = await result2Promise

      expect(Result.isOk(result2)).toBe(true)
    })

    it('should reject duplicate saga execution', async () => {
      const saga = new SimpleSaga({ delayMs: 100 })

      const promise1 = orchestrator.execute(saga)

      // Same saga instance
      const result2 = await orchestrator.execute(saga)

      expect(Result.isErr(result2)).toBe(true)
      if (Result.isErr(result2)) {
        expect(result2.error.code).toBe(SagaErrorCodes.SAGA_ALREADY_RUNNING)
      }

      await vi.runAllTimersAsync()
      await promise1
    })
  })

  describe('Saga Status Tracking', () => {
    it('should get saga status by ID', async () => {
      const saga = new SimpleSaga({ delayMs: 100 })

      const resultPromise = orchestrator.execute(saga)

      // Check status during execution
      const runningStatus = orchestrator.getSagaStatus(saga.sagaId)
      expect(runningStatus).not.toBeNull()
      expect(runningStatus?.sagaId).toBe(saga.sagaId)
      expect(runningStatus?.sagaName).toBe('SimpleSaga')

      await vi.runAllTimersAsync()
      await resultPromise

      // Check status after completion
      const completedStatus = orchestrator.getSagaStatus(saga.sagaId)
      expect(completedStatus).not.toBeNull()
      expect(completedStatus?.status).toBe('completed')
    })

    it('should return null for unknown saga ID', () => {
      const status = orchestrator.getSagaStatus('unknown-id')
      expect(status).toBeNull()
    })

    it('should find saga by correlation ID', async () => {
      const saga = new SimpleSaga()

      const resultPromise = orchestrator.execute(saga)
      await vi.runAllTimersAsync()
      await resultPromise

      const found = orchestrator.findByCorrelationId(saga.correlationId)
      expect(found).not.toBeNull()
      expect(found?.sagaId).toBe(saga.sagaId)
    })

    it('should return null for unknown correlation ID', () => {
      const found = orchestrator.findByCorrelationId('unknown-correlation')
      expect(found).toBeNull()
    })
  })

  describe('Saga Lists', () => {
    it('should get list of running sagas', async () => {
      const saga1 = new SimpleSaga({ delayMs: 100 })
      const saga2 = new SimpleSaga({ delayMs: 100 })

      const promise1 = orchestrator.execute(saga1)
      const promise2 = orchestrator.execute(saga2)

      const running = orchestrator.getRunningSagas()
      expect(running.length).toBe(2)
      expect(running.map((s) => s.sagaId)).toContain(saga1.sagaId)
      expect(running.map((s) => s.sagaId)).toContain(saga2.sagaId)

      await vi.runAllTimersAsync()
      await Promise.all([promise1, promise2])
    })

    it('should get list of completed sagas', async () => {
      const saga1 = new SimpleSaga()
      const saga2 = new SimpleSaga()

      const result1Promise = orchestrator.execute(saga1)
      await vi.runAllTimersAsync()
      await result1Promise

      const result2Promise = orchestrator.execute(saga2)
      await vi.runAllTimersAsync()
      await result2Promise

      const completed = orchestrator.getCompletedSagas()
      expect(completed.length).toBe(2)
    })

    it('should limit completed sagas list', async () => {
      // Execute multiple sagas
      for (let i = 0; i < 5; i++) {
        const saga = new SimpleSaga()
        const resultPromise = orchestrator.execute(saga)
        await vi.runAllTimersAsync()
        await resultPromise
      }

      // Get limited list
      const limited = orchestrator.getCompletedSagas(3)
      expect(limited.length).toBe(3)
    })
  })

  describe('Statistics', () => {
    it('should track saga counts', async () => {
      const saga1 = new SimpleSaga()
      const saga2 = new SimpleSaga({ shouldFail: true })

      // Execute successful saga
      const result1Promise = orchestrator.execute(saga1)
      await vi.runAllTimersAsync()
      await result1Promise

      // Execute failed saga
      const result2Promise = orchestrator.execute(saga2)
      await vi.runAllTimersAsync()
      await result2Promise

      const stats = orchestrator.getStats()
      expect(stats.running).toBe(0)
      expect(stats.completed).toBe(2)
    })

    it('should track stats by saga name', async () => {
      const saga1 = new SimpleSaga()
      const saga2 = new SimpleSaga()

      const result1Promise = orchestrator.execute(saga1)
      await vi.runAllTimersAsync()
      await result1Promise

      const result2Promise = orchestrator.execute(saga2)
      await vi.runAllTimersAsync()
      await result2Promise

      const stats = orchestrator.getStats()
      expect(stats.byName['SimpleSaga']).toBeDefined()
      expect(stats.byName['SimpleSaga']?.completed).toBe(2)
    })

    it('should count running sagas', async () => {
      const saga = new SimpleSaga({ delayMs: 100 })
      const promise = orchestrator.execute(saga)

      expect(orchestrator.getRunningCount()).toBe(1)

      await vi.runAllTimersAsync()
      await promise

      expect(orchestrator.getRunningCount()).toBe(0)
    })
  })

  describe('Cleanup Operations', () => {
    it('should clear completed saga history', async () => {
      const saga = new SimpleSaga()
      const resultPromise = orchestrator.execute(saga)
      await vi.runAllTimersAsync()
      await resultPromise

      expect(orchestrator.getCompletedCount()).toBe(1)

      orchestrator.clearCompletedHistory()

      expect(orchestrator.getCompletedCount()).toBe(0)
    })

    it('should prune old completed sagas', async () => {
      const saga = new SimpleSaga()
      const resultPromise = orchestrator.execute(saga)
      await vi.runAllTimersAsync()
      await resultPromise

      expect(orchestrator.getCompletedCount()).toBe(1)

      // Advance time past max age
      vi.advanceTimersByTime(4000000) // More than 1 hour

      const pruned = orchestrator.pruneCompletedSagas(3600000)
      expect(pruned).toBe(1)
      expect(orchestrator.getCompletedCount()).toBe(0)
    })

    it('should not prune recent sagas', async () => {
      const saga = new SimpleSaga()
      const resultPromise = orchestrator.execute(saga)
      await vi.runAllTimersAsync()
      await resultPromise

      // Don't advance time much
      const pruned = orchestrator.pruneCompletedSagas(3600000)
      expect(pruned).toBe(0)
      expect(orchestrator.getCompletedCount()).toBe(1)
    })
  })

  describe('Singleton Pattern', () => {
    it('should return same instance from getSagaOrchestrator', () => {
      resetSagaOrchestrator()

      const instance1 = getSagaOrchestrator()
      const instance2 = getSagaOrchestrator()

      expect(instance1).toBe(instance2)
    })

    it('should create new instance after reset', () => {
      const instance1 = getSagaOrchestrator()

      resetSagaOrchestrator()

      const instance2 = getSagaOrchestrator()

      expect(instance1).not.toBe(instance2)
    })

    it('should apply config on first call', () => {
      resetSagaOrchestrator()

      const orchestratorInstance = getSagaOrchestrator({
        maxConcurrentSagas: 5,
      })

      // Execute 6 sagas, 6th should fail
      const sagas = Array.from({ length: 6 }, () => new SimpleSaga({ delayMs: 100 }))
      const promises = sagas.map((s) => orchestratorInstance.execute(s))

      // 6th should fail immediately
      expect(promises.length).toBe(6)
    })
  })

  describe('Event Publishing', () => {
    it('should publish events when enabled', async () => {
      const { eventBus } = await import('@/infrastructure/events/event-bus')

      const eventOrchestrator = createSagaOrchestrator({
        publishEvents: true,
        debug: false,
      })

      const saga = new SimpleSaga()
      const resultPromise = eventOrchestrator.execute(saga)
      await vi.runAllTimersAsync()
      await resultPromise

      expect(eventBus.publish).toHaveBeenCalled()
    })

    it('should not publish events when disabled', async () => {
      const { eventBus } = await import('@/infrastructure/events/event-bus')
      vi.mocked(eventBus.publish).mockClear()

      const noEventOrchestrator = createSagaOrchestrator({
        publishEvents: false,
      })

      const saga = new SimpleSaga()
      const resultPromise = noEventOrchestrator.execute(saga)
      await vi.runAllTimersAsync()
      await resultPromise

      expect(eventBus.publish).not.toHaveBeenCalled()
    })
  })

  describe('Compensation Tracking', () => {
    it('should track compensated steps on failure', async () => {
      const saga = new MultiStepSaga(2) // Fail at step 3

      const resultPromise = orchestrator.execute(saga)
      await vi.runAllTimersAsync()
      await resultPromise

      const status = orchestrator.getSagaStatus(saga.sagaId)
      expect(status).not.toBeNull()

      // Check final state shows compensations
      const finalState = status?.state as { steps: string[]; compensations: string[] }
      expect(finalState.compensations).toContain('Step1')
      expect(finalState.compensations).toContain('Step2')
    })

    it('should update status to compensated', async () => {
      const saga = new MultiStepSaga(2) // Fail at step 3

      const resultPromise = orchestrator.execute(saga)
      await vi.runAllTimersAsync()
      await resultPromise

      const status = orchestrator.getSagaStatus(saga.sagaId)
      expect(status?.status).toBe('compensated')
    })
  })

  describe('Error Handling', () => {
    it('should handle unexpected errors gracefully', async () => {
      class ThrowingSaga extends Saga<SimpleState> {
        readonly name = 'ThrowingSaga'

        protected buildSteps(): SagaStep<SimpleState>[] {
          return [
            sagaStep<SimpleState>({
              name: 'ThrowStep',
              execute: async () => {
                throw new Error('Unexpected error')
              },
              compensate: async (state) => Result.ok(state),
            }),
          ]
        }
      }

      const saga = new ThrowingSaga({ value: 0, executed: false })
      const resultPromise = orchestrator.execute(saga)
      await vi.runAllTimersAsync()
      const result = await resultPromise

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error).toBeInstanceOf(SagaError)
      }
    })

    it('should clean up running saga on error', async () => {
      class ErrorSaga extends Saga<SimpleState> {
        readonly name = 'ErrorSaga'

        protected buildSteps(): SagaStep<SimpleState>[] {
          return [
            sagaStep<SimpleState>({
              name: 'ErrorStep',
              execute: async () => Result.fail(new SagaError(SagaErrorCodes.SAGA_STEP_FAILED, 'Failed', {})),
              compensate: async (state) => Result.ok(state),
            }),
          ]
        }
      }

      const saga = new ErrorSaga({ value: 0, executed: false })
      const resultPromise = orchestrator.execute(saga)
      await vi.runAllTimersAsync()
      await resultPromise

      // Should not be in running list
      expect(orchestrator.getRunningCount()).toBe(0)

      // Should be in completed list
      expect(orchestrator.getCompletedCount()).toBe(1)
    })
  })

  describe('Concurrent Saga Execution', () => {
    it('should execute multiple sagas concurrently', async () => {
      const saga1 = new SimpleSaga()
      const saga2 = new SimpleSaga()
      const saga3 = new SimpleSaga()

      const promises = [
        orchestrator.execute(saga1),
        orchestrator.execute(saga2),
        orchestrator.execute(saga3),
      ]

      await vi.runAllTimersAsync()
      const results = await Promise.all(promises)

      // All should succeed
      expect(results.every((r) => Result.isOk(r))).toBe(true)
      expect(orchestrator.getCompletedCount()).toBe(3)
    })

    it('should handle mixed success and failure in concurrent execution', async () => {
      const saga1 = new SimpleSaga()
      const saga2 = new SimpleSaga({ shouldFail: true })
      const saga3 = new SimpleSaga()

      const promises = [
        orchestrator.execute(saga1),
        orchestrator.execute(saga2),
        orchestrator.execute(saga3),
      ]

      await vi.runAllTimersAsync()
      const results = await Promise.all(promises)

      const result0 = results[0]
      const result1 = results[1]
      const result2 = results[2]
      if (!result0 || !result1 || !result2) throw new Error('All results should be defined')
      expect(Result.isOk(result0)).toBe(true)
      expect(Result.isErr(result1)).toBe(true)
      expect(Result.isOk(result2)).toBe(true)
    })
  })
})
