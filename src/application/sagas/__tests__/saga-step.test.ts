/**
 * Saga Step Tests
 *
 * Tests for:
 * - SagaStep interface implementation
 * - SagaStepBuilder fluent API
 * - sagaStep helper function
 * - noOpCompensation utility
 * - Execution context handling
 */

import { describe, it, expect } from 'vitest'
import { Result, DomainError } from '@/domain/shared/types'
import {
  SagaStepBuilder,
  createStep,
  sagaStep,
  noOpCompensation,
  type SagaExecutionContext,
} from '../saga-step'

// ============================================================================
// Test Types
// ============================================================================

interface TestState {
  count: number
  data: string[]
  executed: boolean
  compensated: boolean
}

// ============================================================================
// Test Error Class
// ============================================================================

// Create a concrete implementation of DomainError for testing
class TestDomainError extends DomainError {
  readonly code = 'TEST_ERROR'

  constructor(message: string) {
    super(message)
  }
}

// ============================================================================
// Helper to create mock execution context
// ============================================================================

function createMockContext(overrides?: Partial<SagaExecutionContext>): SagaExecutionContext {
  return {
    sagaId: 'test-saga-123',
    sagaName: 'TestSaga',
    correlationId: 'correlation-456',
    startedAt: new Date(),
    stepIndex: 0,
    attemptNumber: 1,
    ...overrides,
  }
}

// ============================================================================
// Tests
// ============================================================================

describe('SagaStep Interface', () => {
  describe('sagaStep Helper', () => {
    it('should create a valid saga step with all properties', () => {
      const step = sagaStep<TestState>({
        name: 'TestStep',
        description: 'A test step',
        execute: async (state) => Result.ok({ ...state, executed: true }),
        compensate: async (state) => Result.ok({ ...state, compensated: true }),
        shouldSkip: (state) => state.count > 10,
        shouldSkipCompensation: (state) => !state.executed,
      })

      expect(step.name).toBe('TestStep')
      expect(step.description).toBe('A test step')
      expect(step.execute).toBeDefined()
      expect(step.compensate).toBeDefined()
      expect(step.shouldSkip).toBeDefined()
      expect(step.shouldSkipCompensation).toBeDefined()
    })

    it('should execute step and return updated state', async () => {
      const step = sagaStep<TestState>({
        name: 'IncrementStep',
        execute: async (state) =>
          Result.ok({
            ...state,
            count: state.count + 1,
          }),
        compensate: async (state) =>
          Result.ok({
            ...state,
            count: state.count - 1,
          }),
      })

      const initialState: TestState = {
        count: 0,
        data: [],
        executed: false,
        compensated: false,
      }

      const result = await step.execute(initialState, createMockContext())

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.count).toBe(1)
      }
    })

    it('should compensate step and return updated state', async () => {
      const step = sagaStep<TestState>({
        name: 'DataStep',
        execute: async (state) =>
          Result.ok({
            ...state,
            data: [...state.data, 'new-item'],
          }),
        compensate: async (state) =>
          Result.ok({
            ...state,
            data: state.data.slice(0, -1),
          }),
      })

      const stateWithData: TestState = {
        count: 0,
        data: ['item1', 'item2'],
        executed: true,
        compensated: false,
      }

      const result = await step.compensate(stateWithData, createMockContext())

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.data).toEqual(['item1'])
      }
    })

    it('should return error result on failure', async () => {
      const step = sagaStep<TestState>({
        name: 'FailingStep',
        execute: async () => Result.fail(new TestDomainError('Execution failed')),
        compensate: async (state) => Result.ok(state),
      })

      const result = await step.execute(
        { count: 0, data: [], executed: false, compensated: false },
        createMockContext()
      )

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.message).toBe('Execution failed')
      }
    })

    it('should properly evaluate shouldSkip', () => {
      const step = sagaStep<TestState>({
        name: 'ConditionalStep',
        execute: async (state) => Result.ok(state),
        compensate: async (state) => Result.ok(state),
        shouldSkip: (state) => state.count >= 5,
      })

      const shouldSkip = step.shouldSkip
      if (!shouldSkip) throw new Error('shouldSkip should be defined')
      expect(shouldSkip({ count: 3, data: [], executed: false, compensated: false })).toBe(false)
      expect(shouldSkip({ count: 5, data: [], executed: false, compensated: false })).toBe(true)
      expect(shouldSkip({ count: 10, data: [], executed: false, compensated: false })).toBe(true)
    })

    it('should properly evaluate shouldSkipCompensation', () => {
      const step = sagaStep<TestState>({
        name: 'ConditionalCompensationStep',
        execute: async (state) => Result.ok(state),
        compensate: async (state) => Result.ok(state),
        shouldSkipCompensation: (state) => !state.executed,
      })

      const shouldSkipCompensation = step.shouldSkipCompensation
      if (!shouldSkipCompensation) throw new Error('shouldSkipCompensation should be defined')
      expect(shouldSkipCompensation({ count: 0, data: [], executed: true, compensated: false })).toBe(false)
      expect(shouldSkipCompensation({ count: 0, data: [], executed: false, compensated: false })).toBe(true)
    })

    it('should create step without optional properties', () => {
      const step = sagaStep<TestState>({
        name: 'MinimalStep',
        execute: async (state) => Result.ok(state),
        compensate: async (state) => Result.ok(state),
      })

      expect(step.description).toBeUndefined()
      expect(step.shouldSkip).toBeUndefined()
      expect(step.shouldSkipCompensation).toBeUndefined()
    })
  })

  describe('noOpCompensation', () => {
    it('should return the same state', async () => {
      const state: TestState = {
        count: 42,
        data: ['a', 'b'],
        executed: true,
        compensated: false,
      }

      const result = await noOpCompensation(state, createMockContext())

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value).toEqual(state)
      }
    })

    it('should work with any state type', async () => {
      const stringState = 'hello'
      const result = await noOpCompensation(stringState, createMockContext())

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value).toBe('hello')
      }
    })
  })
})

describe('SagaStepBuilder', () => {
  describe('Fluent API', () => {
    it('should build step with all properties', () => {
      const builder = new SagaStepBuilder<TestState>()

      const step = builder
        .name('BuilderStep')
        .description('Built with builder')
        .execute(async (state) => Result.ok({ ...state, executed: true }))
        .compensate(async (state) => Result.ok({ ...state, compensated: true }))
        .skipIf((state) => state.count > 10)
        .skipCompensationIf((state) => !state.executed)
        .build()

      expect(step.name).toBe('BuilderStep')
      expect(step.description).toBe('Built with builder')
      expect(step.execute).toBeDefined()
      expect(step.compensate).toBeDefined()
      expect(step.shouldSkip).toBeDefined()
      expect(step.shouldSkipCompensation).toBeDefined()
    })

    it('should return this for chaining', () => {
      const builder = new SagaStepBuilder<TestState>()

      const chain = builder
        .name('ChainStep')
        .description('Testing chaining')
        .execute(async (state) => Result.ok(state))
        .compensate(async (state) => Result.ok(state))

      expect(chain).toBe(builder)
    })

    it('should execute built step correctly', async () => {
      const step = new SagaStepBuilder<TestState>()
        .name('ExecutableStep')
        .execute(async (state, context) =>
          Result.ok({
            ...state,
            data: [...state.data, `executed-${context.attemptNumber}`],
          })
        )
        .compensate(async (state) => Result.ok(state))
        .build()

      const result = await step.execute(
        { count: 0, data: [], executed: false, compensated: false },
        createMockContext({ attemptNumber: 3 })
      )

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.data).toContain('executed-3')
      }
    })
  })

  describe('Builder Validation', () => {
    it('should throw error if name is missing', () => {
      const builder = new SagaStepBuilder<TestState>()
        .execute(async (state) => Result.ok(state))
        .compensate(async (state) => Result.ok(state))

      expect(() => builder.build()).toThrow('Saga step must have a name')
    })

    it('should throw error if execute is missing', () => {
      const builder = new SagaStepBuilder<TestState>()
        .name('NoExecuteStep')
        .compensate(async (state) => Result.ok(state))

      expect(() => builder.build()).toThrow('Saga step must have an execute function')
    })

    it('should throw error if compensate is missing', () => {
      const builder = new SagaStepBuilder<TestState>()
        .name('NoCompensateStep')
        .execute(async (state) => Result.ok(state))

      expect(() => builder.build()).toThrow('Saga step must have a compensate function')
    })

    it('should throw error if name is empty string', () => {
      const builder = new SagaStepBuilder<TestState>()
        .name('')
        .execute(async (state) => Result.ok(state))
        .compensate(async (state) => Result.ok(state))

      expect(() => builder.build()).toThrow('Saga step must have a name')
    })
  })

  describe('createStep Factory', () => {
    it('should create a new builder instance', () => {
      const builder = createStep<TestState>()

      expect(builder).toBeInstanceOf(SagaStepBuilder)
    })

    it('should create independent builder instances', () => {
      const builder1 = createStep<TestState>()
      const builder2 = createStep<TestState>()

      builder1.name('Step1')
      builder2.name('Step2')

      // Building builder2 should work independently
      builder2
        .execute(async (state) => Result.ok(state))
        .compensate(async (state) => Result.ok(state))

      const step2 = builder2.build()
      expect(step2.name).toBe('Step2')
    })
  })
})

describe('Execution Context', () => {
  it('should provide saga identification', async () => {
    let capturedContext: SagaExecutionContext | null = null

    const step = sagaStep<TestState>({
      name: 'ContextCapture',
      execute: async (state, context) => {
        capturedContext = context
        return Result.ok(state)
      },
      compensate: async (state) => Result.ok(state),
    })

    await step.execute(
      { count: 0, data: [], executed: false, compensated: false },
      createMockContext({
        sagaId: 'saga-abc',
        sagaName: 'MySaga',
        correlationId: 'corr-xyz',
      })
    )

    expect(capturedContext).not.toBeNull()
    if (!capturedContext) throw new Error('capturedContext should not be null')
    expect(capturedContext.sagaId).toBe('saga-abc')
    expect(capturedContext.sagaName).toBe('MySaga')
    expect(capturedContext.correlationId).toBe('corr-xyz')
  })

  it('should provide step index', async () => {
    let capturedIndex: number | null = null

    const step = sagaStep<TestState>({
      name: 'IndexCapture',
      execute: async (state, context) => {
        capturedIndex = context.stepIndex
        return Result.ok(state)
      },
      compensate: async (state) => Result.ok(state),
    })

    await step.execute(
      { count: 0, data: [], executed: false, compensated: false },
      createMockContext({ stepIndex: 5 })
    )

    expect(capturedIndex).toBe(5)
  })

  it('should provide attempt number', async () => {
    let capturedAttempt: number | null = null

    const step = sagaStep<TestState>({
      name: 'AttemptCapture',
      execute: async (state, context) => {
        capturedAttempt = context.attemptNumber
        return Result.ok(state)
      },
      compensate: async (state) => Result.ok(state),
    })

    await step.execute(
      { count: 0, data: [], executed: false, compensated: false },
      createMockContext({ attemptNumber: 3 })
    )

    expect(capturedAttempt).toBe(3)
  })

  it('should provide start time', async () => {
    let capturedStartTime: Date | null = null
    const expectedTime = new Date('2024-01-15T10:30:00Z')

    const step = sagaStep<TestState>({
      name: 'TimeCapture',
      execute: async (state, context) => {
        capturedStartTime = context.startedAt
        return Result.ok(state)
      },
      compensate: async (state) => Result.ok(state),
    })

    await step.execute(
      { count: 0, data: [], executed: false, compensated: false },
      createMockContext({ startedAt: expectedTime })
    )

    expect(capturedStartTime).toEqual(expectedTime)
  })

  it('should use context in compensation', async () => {
    let compensationContext: SagaExecutionContext | null = null

    const step = sagaStep<TestState>({
      name: 'CompensationContext',
      execute: async (state) => Result.ok(state),
      compensate: async (state, context) => {
        compensationContext = context
        return Result.ok(state)
      },
    })

    await step.compensate(
      { count: 0, data: [], executed: true, compensated: false },
      createMockContext({ stepIndex: 2, attemptNumber: 1 })
    )

    expect(compensationContext).not.toBeNull()
    if (!compensationContext) throw new Error('compensationContext should not be null')
    expect(compensationContext.stepIndex).toBe(2)
  })
})

describe('Step Async Behavior', () => {
  it('should handle async operations in execute', async () => {
    const step = sagaStep<TestState>({
      name: 'AsyncExecute',
      execute: async (state) => {
        // Simulate async operation
        await new Promise((resolve) => setTimeout(resolve, 10))
        return Result.ok({ ...state, data: [...state.data, 'async-result'] })
      },
      compensate: async (state) => Result.ok(state),
    })

    const result = await step.execute(
      { count: 0, data: [], executed: false, compensated: false },
      createMockContext()
    )

    expect(Result.isOk(result)).toBe(true)
    if (Result.isOk(result)) {
      expect(result.value.data).toContain('async-result')
    }
  })

  it('should handle async operations in compensate', async () => {
    const step = sagaStep<TestState>({
      name: 'AsyncCompensate',
      execute: async (state) => Result.ok(state),
      compensate: async (state) => {
        // Simulate async cleanup
        await new Promise((resolve) => setTimeout(resolve, 10))
        return Result.ok({ ...state, compensated: true })
      },
    })

    const result = await step.compensate(
      { count: 0, data: [], executed: true, compensated: false },
      createMockContext()
    )

    expect(Result.isOk(result)).toBe(true)
    if (Result.isOk(result)) {
      expect(result.value.compensated).toBe(true)
    }
  })

  it('should handle errors thrown during execution', async () => {
    const step = sagaStep<TestState>({
      name: 'ThrowingStep',
      execute: async () => {
        throw new Error('Unexpected error')
      },
      compensate: async (state) => Result.ok(state),
    })

    await expect(
      step.execute({ count: 0, data: [], executed: false, compensated: false }, createMockContext())
    ).rejects.toThrow('Unexpected error')
  })
})

describe('State Transformation', () => {
  it('should allow complex state transformations', async () => {
    const step = sagaStep<TestState>({
      name: 'TransformStep',
      execute: async (state) =>
        Result.ok({
          count: state.count * 2,
          data: state.data.map((d) => d.toUpperCase()),
          executed: true,
          compensated: false,
        }),
      compensate: async (state) =>
        Result.ok({
          count: state.count / 2,
          data: state.data.map((d) => d.toLowerCase()),
          executed: false,
          compensated: true,
        }),
    })

    const initialState: TestState = {
      count: 5,
      data: ['hello', 'world'],
      executed: false,
      compensated: false,
    }

    const executeResult = await step.execute(initialState, createMockContext())

    expect(Result.isOk(executeResult)).toBe(true)
    if (Result.isOk(executeResult)) {
      expect(executeResult.value.count).toBe(10)
      expect(executeResult.value.data).toEqual(['HELLO', 'WORLD'])
      expect(executeResult.value.executed).toBe(true)

      // Now compensate
      const compensateResult = await step.compensate(executeResult.value, createMockContext())

      expect(Result.isOk(compensateResult)).toBe(true)
      if (Result.isOk(compensateResult)) {
        expect(compensateResult.value.count).toBe(5)
        expect(compensateResult.value.data).toEqual(['hello', 'world'])
        expect(compensateResult.value.compensated).toBe(true)
      }
    }
  })

  it('should preserve unmodified state properties', async () => {
    interface ExtendedState extends TestState {
      readonly immutableProp: string
    }

    const step = sagaStep<ExtendedState>({
      name: 'PartialUpdate',
      execute: async (state) =>
        Result.ok({
          ...state,
          count: state.count + 1,
        }),
      compensate: async (state) => Result.ok(state),
    })

    const result = await step.execute(
      {
        count: 0,
        data: ['preserved'],
        executed: false,
        compensated: false,
        immutableProp: 'should-not-change',
      },
      createMockContext()
    )

    expect(Result.isOk(result)).toBe(true)
    if (Result.isOk(result)) {
      expect(result.value.immutableProp).toBe('should-not-change')
      expect(result.value.data).toEqual(['preserved'])
    }
  })
})
