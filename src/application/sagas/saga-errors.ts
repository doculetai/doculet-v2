/**
 * Saga Errors
 *
 * Error types specific to saga execution and compensation.
 */

import { DomainError, Result } from '@/domain/shared/types'

/**
 * Saga error codes
 */
export const SagaErrorCodes = {
  // Execution errors
  SAGA_EXECUTION_FAILED: 'SAGA_EXECUTION_FAILED',
  SAGA_STEP_FAILED: 'SAGA_STEP_FAILED',
  SAGA_TIMEOUT: 'SAGA_TIMEOUT',

  // Compensation errors
  COMPENSATION_FAILED: 'COMPENSATION_FAILED',
  PARTIAL_COMPENSATION: 'PARTIAL_COMPENSATION',

  // State errors
  SAGA_ALREADY_RUNNING: 'SAGA_ALREADY_RUNNING',
  SAGA_ALREADY_COMPLETED: 'SAGA_ALREADY_COMPLETED',
  SAGA_NOT_FOUND: 'SAGA_NOT_FOUND',
  INVALID_SAGA_STATE: 'INVALID_SAGA_STATE',

  // Orchestration errors
  ORCHESTRATOR_ERROR: 'ORCHESTRATOR_ERROR',
  SAGA_REGISTRATION_FAILED: 'SAGA_REGISTRATION_FAILED',
} as const

export type SagaErrorCode = (typeof SagaErrorCodes)[keyof typeof SagaErrorCodes]

/**
 * Base saga error
 *
 * Note: This class properly extends DomainError and can be used
 * with Result.fail() which expects DomainError.
 */
export class SagaError extends DomainError {
  // Satisfies abstract code from DomainError
  override readonly code: string
  readonly sagaCode: SagaErrorCode
  readonly sagaName?: string
  readonly stepName?: string
  readonly sagaCause?: Error

  constructor(
    code: SagaErrorCode,
    message: string,
    options?: {
      sagaName?: string
      stepName?: string
      cause?: Error
    }
  ) {
    super(message)
    this.name = 'SagaError'
    this.code = code
    this.sagaCode = code
    this.sagaName = options?.sagaName
    this.stepName = options?.stepName
    this.sagaCause = options?.cause
  }

  override toJSON(): { code: string; message: string; name: string } {
    return {
      ...super.toJSON(),
    }
  }

  /**
   * Extended JSON representation with saga-specific details
   */
  toDetailedJSON(): Record<string, unknown> {
    return {
      ...super.toJSON(),
      sagaName: this.sagaName,
      stepName: this.stepName,
    }
  }
}

/**
 * Error during saga step execution
 */
export class SagaStepError extends SagaError {
  readonly stepIndex: number
  readonly originalError?: Error

  constructor(
    stepName: string,
    stepIndex: number,
    message: string,
    originalError?: Error
  ) {
    super(SagaErrorCodes.SAGA_STEP_FAILED, message, {
      stepName,
      cause: originalError,
    })
    this.name = 'SagaStepError'
    this.stepIndex = stepIndex
    this.originalError = originalError
  }
}

/**
 * Error during saga compensation
 */
export class SagaCompensationError extends SagaError {
  readonly failedCompensations: Array<{
    stepName: string
    stepIndex: number
    error: Error
  }>
  readonly successfulCompensations: string[]

  constructor(
    sagaName: string,
    failedCompensations: Array<{
      stepName: string
      stepIndex: number
      error: Error
    }>,
    successfulCompensations: string[] = []
  ) {
    const failedSteps = failedCompensations.map((c) => c.stepName).join(', ')
    super(
      failedCompensations.length === 1
        ? SagaErrorCodes.COMPENSATION_FAILED
        : SagaErrorCodes.PARTIAL_COMPENSATION,
      `Compensation failed for steps: ${failedSteps}`,
      { sagaName }
    )
    this.name = 'SagaCompensationError'
    this.failedCompensations = failedCompensations
    this.successfulCompensations = successfulCompensations
  }
}

/**
 * Saga execution timeout error
 */
export class SagaTimeoutError extends SagaError {
  readonly timeoutMs: number

  constructor(sagaName: string, stepName: string, timeoutMs: number) {
    super(
      SagaErrorCodes.SAGA_TIMEOUT,
      `Saga step '${stepName}' timed out after ${timeoutMs}ms`,
      { sagaName, stepName }
    )
    this.name = 'SagaTimeoutError'
    this.timeoutMs = timeoutMs
  }
}

/**
 * Saga state validation error
 */
export class InvalidSagaStateError extends SagaError {
  readonly currentState: string
  readonly requiredState?: string

  constructor(sagaName: string, currentState: string, message: string, requiredState?: string) {
    super(SagaErrorCodes.INVALID_SAGA_STATE, message, { sagaName })
    this.name = 'InvalidSagaStateError'
    this.currentState = currentState
    this.requiredState = requiredState
  }
}

/**
 * Helper function to create a failure Result with a SagaError.
 * This provides proper typing since SagaError extends DomainError.
 */
export function sagaFail<T>(error: SagaError): Result<T, DomainError> {
  return Result.fail(error)
}
