/**
 * Saga Base Class
 *
 * Abstract base class for implementing the Saga pattern for distributed transactions
 * that span multiple bounded contexts. Provides:
 *
 * - Step-by-step execution with state tracking
 * - Automatic compensation on failure
 * - Execution logging and monitoring
 * - Timeout handling
 *
 * @example
 * ```typescript
 * class UserOnboardingSaga extends Saga<OnboardingState> {
 *   readonly name = 'UserOnboardingSaga'
 *
 *   protected buildSteps(): SagaStep<OnboardingState>[] {
 *     return [
 *       this.createUserProfileStep(),
 *       this.sendWelcomeEmailStep(),
 *       this.initializeSettingsStep(),
 *     ]
 *   }
 * }
 * ```
 */

import { Result, DomainError } from '@/domain/shared/types'
import type { SagaStep, SagaExecutionContext } from './saga-step'
import {
  SagaError,
  SagaErrorCodes,
  SagaStepError,
  SagaCompensationError,
  SagaTimeoutError,
} from './saga-errors'


/**
 * Saga execution status
 */
export type SagaStatus =
  | 'pending'
  | 'running'
  | 'completed'
  | 'failed'
  | 'compensating'
  | 'compensated'
  | 'compensation_failed'

/**
 * Saga execution result with detailed information
 */
export interface SagaExecutionResult<TState> {
  readonly status: SagaStatus
  readonly finalState: TState
  readonly executedSteps: string[]
  readonly failedStep?: string
  readonly compensatedSteps: string[]
  readonly error?: SagaError
  readonly startedAt: Date
  readonly completedAt: Date
  readonly durationMs: number
}

/**
 * Saga configuration options
 */
export interface SagaOptions {
  /** Timeout for the entire saga in milliseconds */
  timeoutMs?: number
  /** Timeout for individual steps in milliseconds */
  stepTimeoutMs?: number
  /** Maximum retry attempts for failed steps */
  maxRetries?: number
  /** Delay between retries in milliseconds */
  retryDelayMs?: number
  /** Whether to continue compensation if a compensation step fails */
  continueCompensationOnError?: boolean
}

const DEFAULT_OPTIONS: Required<SagaOptions> = {
  timeoutMs: 300000, // 5 minutes
  stepTimeoutMs: 60000, // 1 minute
  maxRetries: 0,
  retryDelayMs: 1000,
  continueCompensationOnError: true,
}

/**
 * Saga log entry for monitoring
 */
export interface SagaLogEntry {
  timestamp: Date
  level: 'info' | 'warn' | 'error'
  message: string
  stepName?: string
  durationMs?: number
  error?: Error
}

/**
 * Abstract base class for sagas
 */
export abstract class Saga<TState> {
  /**
   * Unique name identifying this saga type
   */
  abstract readonly name: string

  /**
   * Current saga state
   */
  protected state: TState

  /**
   * Saga execution status
   */
  protected status: SagaStatus = 'pending'

  /**
   * Saga configuration options
   */
  protected readonly options: Required<SagaOptions>

  /**
   * Saga steps (built lazily)
   */
  private _steps?: SagaStep<TState>[]

  /**
   * Execution log entries
   */
  private readonly logEntries: SagaLogEntry[] = []

  /**
   * Executed step names (for compensation tracking)
   */
  private executedSteps: string[] = []

  /**
   * Unique saga instance ID
   */
  readonly sagaId: string

  /**
   * Correlation ID for distributed tracing
   */
  readonly correlationId: string

  constructor(initialState: TState, options?: SagaOptions) {
    this.state = initialState
    this.options = { ...DEFAULT_OPTIONS, ...options }
    this.sagaId = crypto.randomUUID()
    this.correlationId = crypto.randomUUID()
  }

  /**
   * Build the saga steps
   * Override this to define the saga's step sequence
   */
  protected abstract buildSteps(): SagaStep<TState>[]

  /**
   * Get saga steps (lazy initialization)
   */
  protected get steps(): SagaStep<TState>[] {
    if (!this._steps) {
      this._steps = this.buildSteps()
    }
    return this._steps
  }

  /**
   * Get current state (read-only)
   */
  getState(): Readonly<TState> {
    return this.state
  }

  /**
   * Get execution status
   */
  getStatus(): SagaStatus {
    return this.status
  }

  /**
   * Get execution log
   */
  getLog(): ReadonlyArray<SagaLogEntry> {
    return [...this.logEntries]
  }

  /**
   * Execute the saga
   * Runs all steps in sequence and compensates on failure
   */
  async execute(): Promise<Result<SagaExecutionResult<TState>, DomainError>> {
    if (this.status !== 'pending') {
      return Result.fail(
        new SagaError(
          SagaErrorCodes.SAGA_ALREADY_RUNNING,
          `Saga is already ${this.status}`,
          { sagaName: this.name }
        )
      )
    }

    const startedAt = new Date()
    this.status = 'running'
    this.log('info', `Starting saga: ${this.name}`)

    const compensatedSteps: string[] = []
    let failedStep: string | undefined
    let sagaError: SagaError | undefined

    try {
      // Execute with overall timeout
      await this.withTimeout(
        this.executeSteps(),
        this.options.timeoutMs,
        `Saga ${this.name}`
      )

      this.status = 'completed'
      this.log('info', `Saga completed successfully: ${this.name}`)
    } catch (error) {
      const stepError = error as SagaStepError | SagaTimeoutError | Error
      failedStep =
        stepError instanceof SagaStepError ? stepError.stepName : undefined
      sagaError =
        stepError instanceof SagaError
          ? stepError
          : new SagaError(
              SagaErrorCodes.SAGA_EXECUTION_FAILED,
              stepError.message,
              { sagaName: this.name, cause: stepError as Error }
            )

      this.log('error', `Saga failed: ${sagaError.message}`, failedStep, undefined, stepError as Error)

      // Attempt compensation
      this.status = 'compensating'
      const compensationResult = await this.compensate()

      if (Result.isOk(compensationResult)) {
        compensatedSteps.push(...compensationResult.value)
        this.status = 'compensated'
        this.log('info', `Saga compensated successfully: ${this.name}`)
      } else {
        this.status = 'compensation_failed'
        // Compensation error is already a SagaCompensationError (extends SagaError)
        sagaError = compensationResult.error as SagaError
        this.log('error', `Saga compensation failed: ${sagaError.message}`)
      }
    }

    const completedAt = new Date()
    const durationMs = completedAt.getTime() - startedAt.getTime()

    const result: SagaExecutionResult<TState> = {
      status: this.status,
      finalState: this.state,
      executedSteps: [...this.executedSteps],
      failedStep,
      compensatedSteps,
      error: sagaError,
      startedAt,
      completedAt,
      durationMs,
    }

    if (sagaError) {
      return Result.fail(sagaError)
    }

    return Result.ok(result)
  }

  /**
   * Compensate executed steps in reverse order
   */
  async compensate(): Promise<Result<string[], DomainError>> {
    const compensatedSteps: string[] = []
    const failedCompensations: Array<{
      stepName: string
      stepIndex: number
      error: Error
    }> = []

    // Compensate in reverse order
    const stepsToCompensate = [...this.executedSteps].reverse()

    for (let i = 0; i < stepsToCompensate.length; i++) {
      const stepName = stepsToCompensate[i]
      if (!stepName) continue
      const stepIndex = this.executedSteps.indexOf(stepName)
      const step = this.steps.find((s) => s.name === stepName)

      if (!step) {
        continue
      }

      // Check if compensation should be skipped
      if (step.shouldSkipCompensation?.(this.state)) {
        this.log('info', `Skipping compensation for step: ${stepName}`)
        continue
      }

      try {
        this.log('info', `Compensating step: ${stepName}`)
        const stepStart = Date.now()

        const context = this.createContext(stepIndex)
        const result = await this.withTimeout(
          step.compensate(this.state, context),
          this.options.stepTimeoutMs,
          `Step ${stepName} compensation`
        )

        if (Result.isOk(result)) {
          this.state = result.value
          compensatedSteps.push(stepName)
          this.log(
            'info',
            `Step compensated: ${stepName}`,
            stepName,
            Date.now() - stepStart
          )
        } else {
          throw result.error
        }
      } catch (error) {
        const err = error instanceof Error ? error : new Error(String(error))
        failedCompensations.push({ stepName, stepIndex, error: err })
        this.log('error', `Compensation failed: ${stepName}`, stepName, undefined, err)

        if (!this.options.continueCompensationOnError) {
          break
        }
      }
    }

    if (failedCompensations.length > 0) {
      return Result.fail(
        new SagaCompensationError(this.name, failedCompensations, compensatedSteps)
      )
    }

    return Result.ok(compensatedSteps)
  }

  /**
   * Execute all steps in sequence
   */
  private async executeSteps(): Promise<void> {
    for (let i = 0; i < this.steps.length; i++) {
      const step = this.steps[i]
      if (!step) continue

      // Check if step should be skipped
      if (step.shouldSkip?.(this.state)) {
        this.log('info', `Skipping step: ${step.name}`)
        continue
      }

      await this.executeStep(step, i)
    }
  }

  /**
   * Execute a single step with retry logic
   */
  private async executeStep(step: SagaStep<TState>, stepIndex: number): Promise<void> {
    let lastError: Error | undefined
    let attempts = 0
    const maxAttempts = this.options.maxRetries + 1

    while (attempts < maxAttempts) {
      attempts++
      const context = this.createContext(stepIndex, attempts)

      try {
        this.log('info', `Executing step: ${step.name} (attempt ${attempts})`)
        const stepStart = Date.now()

        const result = await this.withTimeout(
          step.execute(this.state, context),
          this.options.stepTimeoutMs,
          `Step ${step.name}`
        )

        if (Result.isOk(result)) {
          this.state = result.value
          this.executedSteps.push(step.name)
          this.log(
            'info',
            `Step completed: ${step.name}`,
            step.name,
            Date.now() - stepStart
          )
          return
        } else {
          throw result.error
        }
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error))

        if (attempts < maxAttempts) {
          this.log(
            'warn',
            `Step failed, retrying: ${step.name}`,
            step.name,
            undefined,
            lastError
          )
          await this.delay(this.options.retryDelayMs)
        }
      }
    }

    throw new SagaStepError(step.name, stepIndex, `Step failed after ${attempts} attempts`, lastError)
  }

  /**
   * Create execution context for a step
   */
  private createContext(stepIndex: number, attemptNumber: number = 1): SagaExecutionContext {
    return {
      sagaId: this.sagaId,
      sagaName: this.name,
      correlationId: this.correlationId,
      startedAt: new Date(),
      stepIndex,
      attemptNumber,
    }
  }

  /**
   * Execute with timeout
   */
  private async withTimeout<T>(
    promise: Promise<T>,
    timeoutMs: number,
    operationName: string
  ): Promise<T> {
    let timeoutId: NodeJS.Timeout | undefined

    const timeoutPromise = new Promise<never>((_, reject) => {
      timeoutId = setTimeout(() => {
        reject(new SagaTimeoutError(this.name, operationName, timeoutMs))
      }, timeoutMs)
    })

    try {
      return await Promise.race([promise, timeoutPromise])
    } finally {
      if (timeoutId !== undefined) {
        clearTimeout(timeoutId)
      }
    }
  }

  /**
   * Delay helper for retries
   */
  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms))
  }

  /**
   * Add a log entry
   */
  protected log(
    level: 'info' | 'warn' | 'error',
    message: string,
    stepName?: string,
    durationMs?: number,
    error?: Error
  ): void {
    this.logEntries.push({
      timestamp: new Date(),
      level,
      message,
      stepName,
      durationMs,
      error,
    })

    // Also log to console for observability
    const prefix = `[Saga:${this.name}]`
    const stepInfo = stepName ? ` [Step:${stepName}]` : ''
    const durationInfo = durationMs !== undefined ? ` (${durationMs}ms)` : ''
    const fullMessage = `${prefix}${stepInfo} ${message}${durationInfo}`

     
    switch (level) {
      case 'info':
        console.warn(fullMessage)
        break
      case 'warn':
        console.warn(fullMessage)
        break
      case 'error':
        console.error(fullMessage, error)
        break
    }
  }
}
