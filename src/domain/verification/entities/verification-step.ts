/**
 * VerificationStep Entity
 *
 * Represents a single step in the verification process.
 * Tracks progress, timing, and results of each verification stage.
 */

import { Entity, EntityId } from '@/domain/shared/entities/entity'
import { Result } from '@/domain/shared/types'
import { ValidationError, InvalidStateTransitionError } from '@/domain/shared/errors'

/**
 * Types of verification steps
 */
export type VerificationStepType =
  | 'upload'
  | 'ocr'
  | 'ai_analysis'
  | 'fraud_check'
  | 'trust_score'
  | 'certificate'

/**
 * Status of a verification step
 */
export type VerificationStepStatus =
  | 'pending'
  | 'in_progress'
  | 'completed'
  | 'failed'
  | 'skipped'

/**
 * Valid status transitions
 */
const VALID_TRANSITIONS: Record<VerificationStepStatus, VerificationStepStatus[]> = {
  pending: ['in_progress', 'skipped'],
  in_progress: ['completed', 'failed'],
  completed: [],
  failed: ['pending', 'in_progress'], // Allow retry
  skipped: [],
}

/**
 * Step configuration
 */
interface StepConfig {
  name: string
  description: string
  order: number
}

const STEP_CONFIGS: Record<VerificationStepType, StepConfig> = {
  upload: {
    name: 'Document Upload',
    description: 'Upload and validate document file',
    order: 1,
  },
  ocr: {
    name: 'OCR Processing',
    description: 'Extract text from document using OCR',
    order: 2,
  },
  ai_analysis: {
    name: 'AI Analysis',
    description: 'Analyze document content with AI',
    order: 3,
  },
  fraud_check: {
    name: 'Fraud Detection',
    description: 'Check for fraud indicators',
    order: 4,
  },
  trust_score: {
    name: 'Trust Score Calculation',
    description: 'Calculate overall trust score',
    order: 5,
  },
  certificate: {
    name: 'Certificate Generation',
    description: 'Generate verification certificate',
    order: 6,
  },
}

interface VerificationStepProps {
  id: EntityId
  stepType: VerificationStepType
  status: VerificationStepStatus
  startedAt?: Date
  completedAt?: Date
  result?: Record<string, unknown>
  error?: string
}

interface VerificationStepJSON {
  id: string
  stepType: VerificationStepType
  status: VerificationStepStatus
  startedAt: string | null
  completedAt: string | null
  result: Record<string, unknown> | null
  error: string | null
  name: string
  description: string
  order: number
  durationMs: number | null
}

export class VerificationStep extends Entity<EntityId> {
  private readonly _stepType: VerificationStepType
  private _status: VerificationStepStatus
  private _startedAt?: Date
  private _completedAt?: Date
  private _result?: Record<string, unknown>
  private _error?: string
  private readonly _config: StepConfig

  private constructor(props: VerificationStepProps) {
    super(props.id)
    this._stepType = props.stepType
    this._status = props.status
    this._startedAt = props.startedAt
    this._completedAt = props.completedAt
    this._result = props.result
    this._error = props.error
    this._config = STEP_CONFIGS[props.stepType]
  }

  // Getters
  get stepType(): VerificationStepType {
    return this._stepType
  }

  get status(): VerificationStepStatus {
    return this._status
  }

  get startedAt(): Date | undefined {
    return this._startedAt
  }

  get completedAt(): Date | undefined {
    return this._completedAt
  }

  get result(): Record<string, unknown> | undefined {
    return this._result ? { ...this._result } : undefined
  }

  get error(): string | undefined {
    return this._error
  }

  get name(): string {
    return this._config.name
  }

  get description(): string {
    return this._config.description
  }

  get order(): number {
    return this._config.order
  }

  /**
   * Start the verification step
   */
  start(): Result<void, InvalidStateTransitionError> {
    if (!this.canTransitionTo('in_progress')) {
      return Result.fail(
        new InvalidStateTransitionError(
          this._status,
          'in_progress',
          `Cannot start step from status: ${this._status}`
        )
      )
    }

    this._status = 'in_progress'
    this._startedAt = new Date()
    this._error = undefined

    return Result.ok(undefined)
  }

  /**
   * Complete the verification step with a result
   */
  complete(result?: Record<string, unknown>): Result<void, InvalidStateTransitionError> {
    if (!this.canTransitionTo('completed')) {
      return Result.fail(
        new InvalidStateTransitionError(
          this._status,
          'completed',
          `Cannot complete step from status: ${this._status}`
        )
      )
    }

    this._status = 'completed'
    this._completedAt = new Date()
    this._result = result
    this._error = undefined

    return Result.ok(undefined)
  }

  /**
   * Mark the verification step as failed
   */
  fail(errorMessage: string): Result<void, InvalidStateTransitionError> {
    if (!this.canTransitionTo('failed')) {
      return Result.fail(
        new InvalidStateTransitionError(
          this._status,
          'failed',
          `Cannot fail step from status: ${this._status}`
        )
      )
    }

    this._status = 'failed'
    this._completedAt = new Date()
    this._error = errorMessage

    return Result.ok(undefined)
  }

  /**
   * Skip the verification step
   */
  skip(reason?: string): Result<void, InvalidStateTransitionError> {
    if (!this.canTransitionTo('skipped')) {
      return Result.fail(
        new InvalidStateTransitionError(
          this._status,
          'skipped',
          `Cannot skip step from status: ${this._status}`
        )
      )
    }

    this._status = 'skipped'
    this._completedAt = new Date()
    if (reason) {
      this._result = { skipReason: reason }
    }

    return Result.ok(undefined)
  }

  /**
   * Get the duration of the step in milliseconds
   * Returns null if step hasn't started or completed
   */
  getDuration(): number | null {
    if (!this._startedAt) return null

    const endTime = this._completedAt || new Date()
    return endTime.getTime() - this._startedAt.getTime()
  }

  /**
   * Check if the step is pending
   */
  isPending(): boolean {
    return this._status === 'pending'
  }

  /**
   * Check if the step is in progress
   */
  isInProgress(): boolean {
    return this._status === 'in_progress'
  }

  /**
   * Check if the step is completed
   */
  isCompleted(): boolean {
    return this._status === 'completed'
  }

  /**
   * Check if the step has failed
   */
  isFailed(): boolean {
    return this._status === 'failed'
  }

  /**
   * Check if the step was skipped
   */
  isSkipped(): boolean {
    return this._status === 'skipped'
  }

  /**
   * Check if the step is finished (completed, failed, or skipped)
   */
  isFinished(): boolean {
    return this._status === 'completed' || this._status === 'failed' || this._status === 'skipped'
  }

  /**
   * Check if can transition to a new status
   */
  private canTransitionTo(newStatus: VerificationStepStatus): boolean {
    return VALID_TRANSITIONS[this._status].includes(newStatus)
  }

  /**
   * Create a new verification step
   */
  static create(props: {
    stepType: VerificationStepType
    status?: VerificationStepStatus
  }): Result<VerificationStep, ValidationError> {
    if (!STEP_CONFIGS[props.stepType]) {
      return Result.fail(
        new ValidationError(`Invalid step type: ${props.stepType}`, 'stepType')
      )
    }

    return Result.ok(
      new VerificationStep({
        id: EntityId.generate(),
        stepType: props.stepType,
        status: props.status || 'pending',
      })
    )
  }

  /**
   * Create a pending step for a given type
   */
  static pending(stepType: VerificationStepType): VerificationStep {
    return new VerificationStep({
      id: EntityId.generate(),
      stepType,
      status: 'pending',
    })
  }

  /**
   * Reconstitute from persistence
   */
  static reconstitute(props: {
    id: string
    stepType: VerificationStepType
    status: VerificationStepStatus
    startedAt?: Date | string
    completedAt?: Date | string
    result?: Record<string, unknown>
    error?: string
  }): VerificationStep {
    return new VerificationStep({
      id: EntityId.fromString(props.id),
      stepType: props.stepType,
      status: props.status,
      startedAt: props.startedAt
        ? typeof props.startedAt === 'string'
          ? new Date(props.startedAt)
          : props.startedAt
        : undefined,
      completedAt: props.completedAt
        ? typeof props.completedAt === 'string'
          ? new Date(props.completedAt)
          : props.completedAt
        : undefined,
      result: props.result,
      error: props.error,
    })
  }

  /**
   * Get all step types in order
   */
  static getAllStepTypes(): VerificationStepType[] {
    return Object.entries(STEP_CONFIGS)
      .sort(([, a], [, b]) => a.order - b.order)
      .map(([type]) => type as VerificationStepType)
  }

  /**
   * Get step config
   */
  static getStepConfig(stepType: VerificationStepType): StepConfig {
    return STEP_CONFIGS[stepType]
  }

  /**
   * JSON serialization
   */
  toJSON(): VerificationStepJSON {
    return {
      id: this._id.value,
      stepType: this._stepType,
      status: this._status,
      startedAt: this._startedAt?.toISOString() ?? null,
      completedAt: this._completedAt?.toISOString() ?? null,
      result: this._result ?? null,
      error: this._error ?? null,
      name: this._config.name,
      description: this._config.description,
      order: this._config.order,
      durationMs: this.getDuration(),
    }
  }
}
