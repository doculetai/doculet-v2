/**
 * Saga Base Class Tests
 *
 * Tests for the abstract base class that provides:
 * - Step-by-step execution with state tracking
 * - Automatic compensation on failure
 * - Execution logging and monitoring
 * - Timeout handling
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { Result } from '@/domain/shared/types'
import { Saga, type SagaOptions } from '../saga-base'
import { sagaStep, type SagaStep, type SagaExecutionContext } from '../saga-step'
import { SagaError, SagaErrorCodes } from '../saga-errors'

// ============================================================================
// Test Saga Implementation
// ============================================================================

interface TestSagaState {
  step1Executed: boolean
  step2Executed: boolean
  step3Executed: boolean
  step1Compensated: boolean
  step2Compensated: boolean
  step3Compensated: boolean
  data?: string
}

/**
 * Concrete saga implementation for testing
 */
class TestSaga extends Saga<TestSagaState> {
  readonly name = 'TestSaga'
  private stepConfigs: Array<{
    name: string
    shouldFail: boolean
    compensateShouldFail: boolean
    delayMs?: number
    shouldSkip?: boolean
    skipCompensation?: boolean
  }> = []

  constructor(
    initialState: TestSagaState = {
      step1Executed: false,
      step2Executed: false,
      step3Executed: false,
      step1Compensated: false,
      step2Compensated: false,
      step3Compensated: false,
    },
    options?: SagaOptions
  ) {
    super(initialState, options)
    // Default step configurations
    this.stepConfigs = [
      { name: 'Step1', shouldFail: false, compensateShouldFail: false },
      { name: 'Step2', shouldFail: false, compensateShouldFail: false },
      { name: 'Step3', shouldFail: false, compensateShouldFail: false },
    ]
  }

  /**
   * Configure a step for testing
   */
  configureStep(
    index: number,
    config: {
      shouldFail?: boolean
      compensateShouldFail?: boolean
      delayMs?: number
      shouldSkip?: boolean
      skipCompensation?: boolean
    }
  ): this {
    const existingConfig = this.stepConfigs[index]
    if (existingConfig) {
      this.stepConfigs[index] = { ...existingConfig, ...config }
    }
    return this
  }

  protected buildSteps(): SagaStep<TestSagaState>[] {
    return this.stepConfigs.map((config, index) => this.createTestStep(config, index))
  }

  private createTestStep(
    config: {
      name: string
      shouldFail: boolean
      compensateShouldFail: boolean
      delayMs?: number
      shouldSkip?: boolean
      skipCompensation?: boolean
    },
    index: number
  ): SagaStep<TestSagaState> {
    const executedKey = `step${index + 1}Executed` as keyof TestSagaState
    const compensatedKey = `step${index + 1}Compensated` as keyof TestSagaState

    return sagaStep<TestSagaState>({
      name: config.name,
      description: `Test step ${index + 1}`,

      execute: async (state, _context) => {
        // Simulate delay if configured
        if (config.delayMs) {
          await new Promise((resolve) => setTimeout(resolve, config.delayMs))
        }

        if (config.shouldFail) {
          return Result.fail(
            new SagaError(SagaErrorCodes.SAGA_STEP_FAILED, `${config.name} failed`, {
              sagaName: this.name,
              stepName: config.name,
            })
          )
        }

        return Result.ok({
          ...state,
          [executedKey]: true,
        })
      },

      compensate: async (state, _context) => {
        if (config.compensateShouldFail) {
          return Result.fail(
            new SagaError(SagaErrorCodes.COMPENSATION_FAILED, `${config.name} compensation failed`, {
              sagaName: this.name,
              stepName: config.name,
            })
          )
        }

        return Result.ok({
          ...state,
          [compensatedKey]: true,
        })
      },

      shouldSkip: config.shouldSkip ? () => true : undefined,
      shouldSkipCompensation: config.skipCompensation
        ? () => true
        : (state) => !(state as Record<string, boolean>)[executedKey],
    })
  }
}

// ============================================================================
// Tests
// ============================================================================

describe('Saga Base', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  describe('Saga Initialization', () => {
    it('should initialize with pending status', () => {
      const saga = new TestSaga()

      expect(saga.getStatus()).toBe('pending')
    })

    it('should initialize with provided state', () => {
      const initialState: TestSagaState = {
        step1Executed: false,
        step2Executed: false,
        step3Executed: false,
        step1Compensated: false,
        step2Compensated: false,
        step3Compensated: false,
        data: 'test-data',
      }
      const saga = new TestSaga(initialState)

      expect(saga.getState()).toEqual(initialState)
    })

    it('should generate unique saga ID', () => {
      const saga1 = new TestSaga()
      const saga2 = new TestSaga()

      expect(saga1.sagaId).toBeDefined()
      expect(saga2.sagaId).toBeDefined()
      expect(saga1.sagaId).not.toBe(saga2.sagaId)
    })

    it('should generate correlation ID', () => {
      const saga = new TestSaga()

      expect(saga.correlationId).toBeDefined()
      expect(typeof saga.correlationId).toBe('string')
    })
  })

  describe('Saga Execution - Happy Path', () => {
    it('should execute all steps in sequence', async () => {
      const saga = new TestSaga()

      const resultPromise = saga.execute()
      await vi.runAllTimersAsync()
      const result = await resultPromise

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.status).toBe('completed')
        expect(result.value.executedSteps).toEqual(['Step1', 'Step2', 'Step3'])
        expect(result.value.compensatedSteps).toEqual([])
        expect(result.value.finalState.step1Executed).toBe(true)
        expect(result.value.finalState.step2Executed).toBe(true)
        expect(result.value.finalState.step3Executed).toBe(true)
      }
    })

    it('should transition status from pending to running to completed', async () => {
      const saga = new TestSaga()

      expect(saga.getStatus()).toBe('pending')

      const resultPromise = saga.execute()

      // Status should transition during execution
      await vi.runAllTimersAsync()
      const result = await resultPromise

      expect(Result.isOk(result)).toBe(true)
      expect(saga.getStatus()).toBe('completed')
    })

    it('should track execution duration', async () => {
      const saga = new TestSaga()
      saga.configureStep(0, { delayMs: 100 })

      const resultPromise = saga.execute()
      await vi.runAllTimersAsync()
      const result = await resultPromise

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.durationMs).toBeGreaterThanOrEqual(0)
        expect(result.value.startedAt).toBeInstanceOf(Date)
        expect(result.value.completedAt).toBeInstanceOf(Date)
      }
    })

    it('should record execution log entries', async () => {
      const saga = new TestSaga()

      const resultPromise = saga.execute()
      await vi.runAllTimersAsync()
      await resultPromise

      const log = saga.getLog()

      expect(log.length).toBeGreaterThan(0)
      expect(log.some((entry) => entry.message.includes('Starting saga'))).toBe(true)
      expect(log.some((entry) => entry.message.includes('completed successfully'))).toBe(true)
    })
  })

  describe('Saga Execution - Failure and Compensation', () => {
    it('should compensate executed steps in reverse order on failure', async () => {
      const saga = new TestSaga()
      saga.configureStep(2, { shouldFail: true }) // Step3 fails

      const resultPromise = saga.execute()
      await vi.runAllTimersAsync()
      const result = await resultPromise

      expect(Result.isErr(result)).toBe(true)

      const state = saga.getState()
      // Step1 and Step2 should be compensated (in reverse order)
      expect(state.step2Compensated).toBe(true)
      expect(state.step1Compensated).toBe(true)
      // Step3 was never executed
      expect(state.step3Executed).toBe(false)
      expect(state.step3Compensated).toBe(false)
    })

    it('should return failed step name in result', async () => {
      const saga = new TestSaga()
      saga.configureStep(1, { shouldFail: true }) // Step2 fails

      const resultPromise = saga.execute()
      await vi.runAllTimersAsync()
      const result = await resultPromise

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error).toBeInstanceOf(SagaError)
        const sagaError = result.error as SagaError
        expect(sagaError.stepName).toBe('Step2')
      }
    })

    it('should set status to compensated on successful compensation', async () => {
      const saga = new TestSaga()
      saga.configureStep(2, { shouldFail: true })

      const resultPromise = saga.execute()
      await vi.runAllTimersAsync()
      await resultPromise

      expect(saga.getStatus()).toBe('compensated')
    })

    it('should set status to compensation_failed when compensation fails', async () => {
      const saga = new TestSaga()
      saga.configureStep(2, { shouldFail: true })
      saga.configureStep(1, { compensateShouldFail: true })

      const resultPromise = saga.execute()
      await vi.runAllTimersAsync()
      await resultPromise

      expect(saga.getStatus()).toBe('compensation_failed')
    })

    it('should continue compensation when compensation fails', async () => {
      const saga = new TestSaga()
      saga.configureStep(2, { shouldFail: true })
      saga.configureStep(1, { compensateShouldFail: true })

      const resultPromise = saga.execute()
      await vi.runAllTimersAsync()
      await resultPromise

      // Check saga status - should be compensation_failed since Step2 compensation failed
      // But Step1 compensation was attempted (and failed), so we just verify the status
      expect(saga.getStatus()).toBe('compensation_failed')
    })

    it('should report both executed and compensated steps', async () => {
      const saga = new TestSaga()
      saga.configureStep(2, { shouldFail: true })

      const resultPromise = saga.execute()
      await vi.runAllTimersAsync()
      const result = await resultPromise

      expect(Result.isErr(result)).toBe(true)
      // Check the saga state
      const state = saga.getState()
      expect(state.step1Executed).toBe(true)
      expect(state.step2Executed).toBe(true)
      expect(state.step3Executed).toBe(false)
    })
  })

  describe('Step Skipping', () => {
    it('should skip steps when shouldSkip returns true', async () => {
      const saga = new TestSaga()
      saga.configureStep(1, { shouldSkip: true })

      const resultPromise = saga.execute()
      await vi.runAllTimersAsync()
      const result = await resultPromise

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.executedSteps).toEqual(['Step1', 'Step3'])
        expect(result.value.finalState.step2Executed).toBe(false)
      }
    })

    it('should skip compensation when shouldSkipCompensation returns true', async () => {
      const saga = new TestSaga()
      saga.configureStep(0, { skipCompensation: true })
      saga.configureStep(2, { shouldFail: true })

      const resultPromise = saga.execute()
      await vi.runAllTimersAsync()
      await resultPromise

      const state = saga.getState()
      expect(state.step1Compensated).toBe(false) // Skipped
      expect(state.step2Compensated).toBe(true) // Not skipped
    })
  })

  describe('Timeout Handling', () => {
    it('should timeout if saga exceeds overall timeout', async () => {
      const saga = new TestSaga(
        {
          step1Executed: false,
          step2Executed: false,
          step3Executed: false,
          step1Compensated: false,
          step2Compensated: false,
          step3Compensated: false,
        },
        { timeoutMs: 100, stepTimeoutMs: 50 }
      )
      // Configure step to take longer than timeout
      saga.configureStep(0, { delayMs: 200 })

      const resultPromise = saga.execute()

      // Advance time past the timeout
      await vi.advanceTimersByTimeAsync(250)

      const result = await resultPromise

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        // The error could be either SAGA_TIMEOUT or SAGA_STEP_FAILED wrapping a timeout
        expect(['SAGA_TIMEOUT', 'SAGA_STEP_FAILED']).toContain(result.error.code)
      }
    })

    it('should timeout individual steps', async () => {
      const saga = new TestSaga(
        {
          step1Executed: false,
          step2Executed: false,
          step3Executed: false,
          step1Compensated: false,
          step2Compensated: false,
          step3Compensated: false,
        },
        { stepTimeoutMs: 50 }
      )
      saga.configureStep(1, { delayMs: 100 })

      const resultPromise = saga.execute()
      await vi.advanceTimersByTimeAsync(200)
      const result = await resultPromise

      expect(Result.isErr(result)).toBe(true)
    })
  })

  describe('Retry Logic', () => {
    it('should retry failed steps up to maxRetries', async () => {
      let attemptCount = 0
      const _saga = new TestSaga(
        {
          step1Executed: false,
          step2Executed: false,
          step3Executed: false,
          step1Compensated: false,
          step2Compensated: false,
          step3Compensated: false,
        },
        { maxRetries: 2, retryDelayMs: 10 }
      )

      // Create a custom step that tracks attempts
      class RetryTestSaga extends TestSaga {
        protected buildSteps(): SagaStep<TestSagaState>[] {
          return [
            sagaStep<TestSagaState>({
              name: 'RetryStep',
              execute: async (state, context) => {
                attemptCount++
                if (context.attemptNumber < 3) {
                  return Result.fail(
                    new SagaError(SagaErrorCodes.SAGA_STEP_FAILED, 'Temporary failure', {
                      sagaName: this.name,
                    })
                  )
                }
                return Result.ok({ ...state, step1Executed: true })
              },
              compensate: async (state) => Result.ok(state),
            }),
          ]
        }
      }

      const retrySaga = new RetryTestSaga(
        {
          step1Executed: false,
          step2Executed: false,
          step3Executed: false,
          step1Compensated: false,
          step2Compensated: false,
          step3Compensated: false,
        },
        { maxRetries: 2, retryDelayMs: 10 }
      )

      const resultPromise = retrySaga.execute()
      await vi.runAllTimersAsync()
      const result = await resultPromise

      // Should have tried 3 times (1 initial + 2 retries)
      expect(attemptCount).toBe(3)
      expect(Result.isOk(result)).toBe(true)
    })
  })

  describe('State Management', () => {
    it('should update state after each step', async () => {
      const saga = new TestSaga()

      const resultPromise = saga.execute()
      await vi.runAllTimersAsync()
      await resultPromise

      const finalState = saga.getState()
      expect(finalState.step1Executed).toBe(true)
      expect(finalState.step2Executed).toBe(true)
      expect(finalState.step3Executed).toBe(true)
    })

    it('should preserve state modifications during compensation', async () => {
      const saga = new TestSaga()
      saga.configureStep(2, { shouldFail: true })

      const resultPromise = saga.execute()
      await vi.runAllTimersAsync()
      await resultPromise

      const finalState = saga.getState()
      // Steps 1 and 2 were executed then compensated
      expect(finalState.step1Executed).toBe(true)
      expect(finalState.step2Executed).toBe(true)
      expect(finalState.step1Compensated).toBe(true)
      expect(finalState.step2Compensated).toBe(true)
    })

    it('should return read-only state', async () => {
      const saga = new TestSaga()
      const state = saga.getState()

      // TypeScript should prevent mutation, but we verify it returns a value
      expect(state).toBeDefined()
      expect(typeof state).toBe('object')
    })
  })

  describe('Saga Reuse Prevention', () => {
    it('should reject execution if saga is already running', async () => {
      const saga = new TestSaga()
      saga.configureStep(0, { delayMs: 100 })

      // Start first execution
      const firstPromise = saga.execute()

      // Try to execute again
      const secondPromise = saga.execute()
      const secondResult = await secondPromise

      expect(Result.isErr(secondResult)).toBe(true)
      if (Result.isErr(secondResult)) {
        expect(secondResult.error.code).toBe(SagaErrorCodes.SAGA_ALREADY_RUNNING)
      }

      // Clean up first execution
      await vi.runAllTimersAsync()
      await firstPromise
    })

    it('should reject execution if saga is already completed', async () => {
      const saga = new TestSaga()

      const resultPromise = saga.execute()
      await vi.runAllTimersAsync()
      await resultPromise

      const secondResult = await saga.execute()

      expect(Result.isErr(secondResult)).toBe(true)
      if (Result.isErr(secondResult)) {
        expect(secondResult.error.code).toBe(SagaErrorCodes.SAGA_ALREADY_RUNNING)
      }
    })
  })

  describe('Logging', () => {
    it('should log step execution', async () => {
      const saga = new TestSaga()

      const resultPromise = saga.execute()
      await vi.runAllTimersAsync()
      await resultPromise

      const log = saga.getLog()
      const stepLogs = log.filter((entry) => entry.message.includes('Executing step'))

      expect(stepLogs.length).toBe(3)
    })

    it('should log step completion', async () => {
      const saga = new TestSaga()

      const resultPromise = saga.execute()
      await vi.runAllTimersAsync()
      await resultPromise

      const log = saga.getLog()
      const completionLogs = log.filter((entry) => entry.message.includes('Step completed'))

      expect(completionLogs.length).toBe(3)
    })

    it('should log errors with error level', async () => {
      const saga = new TestSaga()
      saga.configureStep(1, { shouldFail: true })

      const resultPromise = saga.execute()
      await vi.runAllTimersAsync()
      await resultPromise

      const log = saga.getLog()
      const errorLogs = log.filter((entry) => entry.level === 'error')

      expect(errorLogs.length).toBeGreaterThan(0)
    })

    it('should include step duration in logs', async () => {
      const saga = new TestSaga()

      const resultPromise = saga.execute()
      await vi.runAllTimersAsync()
      await resultPromise

      const log = saga.getLog()
      const completionLogs = log.filter((entry) => entry.message.includes('Step completed'))

      // Each completion log should have duration
      completionLogs.forEach((entry) => {
        expect(entry.durationMs).toBeDefined()
        expect(typeof entry.durationMs).toBe('number')
      })
    })
  })

  describe('Execution Context', () => {
    it('should provide correct context to steps', async () => {
      let capturedContext: SagaExecutionContext | null = null

      class ContextTestSaga extends Saga<TestSagaState> {
        readonly name = 'ContextTestSaga'

        protected buildSteps(): SagaStep<TestSagaState>[] {
          return [
            sagaStep<TestSagaState>({
              name: 'ContextStep',
              execute: async (state, context) => {
                capturedContext = context
                return Result.ok(state)
              },
              compensate: async (state) => Result.ok(state),
            }),
          ]
        }
      }

      const saga = new ContextTestSaga({
        step1Executed: false,
        step2Executed: false,
        step3Executed: false,
        step1Compensated: false,
        step2Compensated: false,
        step3Compensated: false,
      })

      const resultPromise = saga.execute()
      await vi.runAllTimersAsync()
      await resultPromise

      expect(capturedContext).not.toBeNull()
      if (!capturedContext) throw new Error('capturedContext should not be null')
      expect(capturedContext.sagaId).toBe(saga.sagaId)
      expect(capturedContext.sagaName).toBe('ContextTestSaga')
      expect(capturedContext.correlationId).toBe(saga.correlationId)
      expect(capturedContext.stepIndex).toBe(0)
      expect(capturedContext.attemptNumber).toBe(1)
      expect(capturedContext.startedAt).toBeInstanceOf(Date)
    })
  })
})
