/**
 * VerificationProgress Value Object
 *
 * Tracks a student's progress through the verification process.
 * Contains steps, completion status, and overall progress percentage.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

export const VERIFICATION_STEP_TYPES = [
  'email_verification',
  'profile_completion',
  'identity_verification',
  'document_upload',
  'financial_verification',
  'academic_verification',
  'address_verification',
] as const

export type VerificationStepType = (typeof VERIFICATION_STEP_TYPES)[number]

export const STEP_STATUSES = ['pending', 'in_progress', 'completed', 'failed', 'skipped'] as const
export type StepStatus = (typeof STEP_STATUSES)[number]

interface VerificationStep {
  readonly type: VerificationStepType
  readonly status: StepStatus
  readonly completedAt: Date | null
  readonly failureReason: string | null
  readonly isRequired: boolean
  readonly order: number
}

interface StepMetadata {
  readonly label: string
  readonly description: string
  readonly defaultRequired: boolean
  readonly defaultOrder: number
}

const STEP_METADATA: Record<VerificationStepType, StepMetadata> = {
  email_verification: {
    label: 'Email Verification',
    description: 'Verify your email address',
    defaultRequired: true,
    defaultOrder: 1,
  },
  profile_completion: {
    label: 'Profile Completion',
    description: 'Complete your profile information',
    defaultRequired: true,
    defaultOrder: 2,
  },
  identity_verification: {
    label: 'Identity Verification',
    description: 'Verify your identity with government ID',
    defaultRequired: true,
    defaultOrder: 3,
  },
  document_upload: {
    label: 'Document Upload',
    description: 'Upload required documents',
    defaultRequired: true,
    defaultOrder: 4,
  },
  financial_verification: {
    label: 'Financial Verification',
    description: 'Verify your financial information',
    defaultRequired: true,
    defaultOrder: 5,
  },
  academic_verification: {
    label: 'Academic Verification',
    description: 'Verify your academic credentials',
    defaultRequired: false,
    defaultOrder: 6,
  },
  address_verification: {
    label: 'Address Verification',
    description: 'Verify your current address',
    defaultRequired: false,
    defaultOrder: 7,
  },
}

interface VerificationProgressProps {
  steps: readonly VerificationStep[]
}

export class VerificationProgress {
  private readonly _steps: readonly VerificationStep[]

  private constructor(props: VerificationProgressProps) {
    this._steps = props.steps
  }

  get steps(): readonly VerificationStep[] {
    return this._steps
  }

  /**
   * Get completion percentage (0-100)
   */
  get progressPercentage(): number {
    const requiredSteps = this._steps.filter((s) => s.isRequired)
    if (requiredSteps.length === 0) {
      return 100
    }

    const completedRequired = requiredSteps.filter(
      (s) => s.status === 'completed' || s.status === 'skipped'
    ).length

    return Math.round((completedRequired / requiredSteps.length) * 100)
  }

  /**
   * Check if all required steps are complete
   */
  get isComplete(): boolean {
    return this._steps
      .filter((s) => s.isRequired)
      .every((s) => s.status === 'completed' || s.status === 'skipped')
  }

  /**
   * Get the current active step (first non-completed required step)
   */
  get currentStep(): VerificationStep | null {
    const sortedSteps = [...this._steps].sort((a, b) => a.order - b.order)
    return (
      sortedSteps.find(
        (s) => s.isRequired && s.status !== 'completed' && s.status !== 'skipped'
      ) ?? null
    )
  }

  /**
   * Get count of completed steps
   */
  get completedStepCount(): number {
    return this._steps.filter((s) => s.status === 'completed').length
  }

  /**
   * Get count of required steps
   */
  get requiredStepCount(): number {
    return this._steps.filter((s) => s.isRequired).length
  }

  /**
   * Get count of failed steps
   */
  get failedStepCount(): number {
    return this._steps.filter((s) => s.status === 'failed').length
  }

  /**
   * Check if there are any failed steps
   */
  get hasFailures(): boolean {
    return this.failedStepCount > 0
  }

  /**
   * Create a new VerificationProgress
   */
  static create(steps: readonly VerificationStep[]): Result<VerificationProgress, ValidationError> {
    if (!Array.isArray(steps)) {
      return Result.fail(new ValidationError('Steps must be an array', 'steps'))
    }

    // Validate each step
    for (const step of steps) {
      if (!VERIFICATION_STEP_TYPES.includes(step.type)) {
        return Result.fail(
          new ValidationError(
            `Invalid step type: ${step.type}. Valid: ${VERIFICATION_STEP_TYPES.join(', ')}`,
            'steps'
          )
        )
      }

      if (!STEP_STATUSES.includes(step.status)) {
        return Result.fail(
          new ValidationError(
            `Invalid step status: ${step.status}. Valid: ${STEP_STATUSES.join(', ')}`,
            'steps'
          )
        )
      }

      if (typeof step.order !== 'number' || step.order < 0) {
        return Result.fail(
          new ValidationError('Step order must be a non-negative number', 'steps')
        )
      }
    }

    // Check for duplicate step types
    const stepTypes = steps.map((s) => s.type)
    const uniqueTypes = new Set(stepTypes)
    if (stepTypes.length !== uniqueTypes.size) {
      return Result.fail(
        new ValidationError('Duplicate step types are not allowed', 'steps')
      )
    }

    return Result.ok(new VerificationProgress({ steps }))
  }

  /**
   * Create from trusted source (database)
   */
  static fromTrusted(steps: readonly VerificationStep[]): VerificationProgress {
    return new VerificationProgress({ steps })
  }

  /**
   * Create default verification progress with all standard steps
   */
  static createDefault(): VerificationProgress {
    const steps: VerificationStep[] = VERIFICATION_STEP_TYPES.map((type) => ({
      type,
      status: 'pending' as StepStatus,
      completedAt: null,
      failureReason: null,
      isRequired: STEP_METADATA[type].defaultRequired,
      order: STEP_METADATA[type].defaultOrder,
    }))

    return new VerificationProgress({ steps })
  }

  /**
   * Create an empty verification progress
   */
  static empty(): VerificationProgress {
    return new VerificationProgress({ steps: [] })
  }

  /**
   * Get a specific step by type
   */
  getStep(type: VerificationStepType): VerificationStep | undefined {
    return this._steps.find((s) => s.type === type)
  }

  /**
   * Check if a specific step is completed
   */
  isStepCompleted(type: VerificationStepType): boolean {
    const step = this.getStep(type)
    return step?.status === 'completed'
  }

  /**
   * Get metadata for a step type
   */
  static getStepMetadata(type: VerificationStepType): StepMetadata {
    return STEP_METADATA[type]
  }

  /**
   * Create a new progress with updated step status
   */
  withStepStatus(
    type: VerificationStepType,
    status: StepStatus,
    failureReason?: string
  ): Result<VerificationProgress, ValidationError> {
    const stepIndex = this._steps.findIndex((s) => s.type === type)
    if (stepIndex === -1) {
      return Result.fail(new ValidationError(`Step not found: ${type}`, 'type'))
    }

    const existingStep = this._steps[stepIndex]
    if (!existingStep) {
      return Result.fail(new ValidationError(`Step not found: ${type}`, 'type'))
    }

    const updatedSteps = [...this._steps]
    updatedSteps[stepIndex] = {
      ...existingStep,
      status,
      completedAt: status === 'completed' ? new Date() : existingStep.completedAt,
      failureReason: status === 'failed' ? (failureReason ?? null) : null,
    }

    return VerificationProgress.create(updatedSteps)
  }

  /**
   * Create a new progress with step marked as completed
   */
  completeStep(type: VerificationStepType): Result<VerificationProgress, ValidationError> {
    return this.withStepStatus(type, 'completed')
  }

  /**
   * Create a new progress with step marked as failed
   */
  failStep(
    type: VerificationStepType,
    reason: string
  ): Result<VerificationProgress, ValidationError> {
    return this.withStepStatus(type, 'failed', reason)
  }

  /**
   * Create a new progress with step marked as skipped
   */
  skipStep(type: VerificationStepType): Result<VerificationProgress, ValidationError> {
    return this.withStepStatus(type, 'skipped')
  }

  /**
   * Create a new progress with step reset to pending
   */
  resetStep(type: VerificationStepType): Result<VerificationProgress, ValidationError> {
    return this.withStepStatus(type, 'pending')
  }

  /**
   * Get all failed steps with their failure reasons
   */
  getFailedSteps(): readonly VerificationStep[] {
    return this._steps.filter((s) => s.status === 'failed')
  }

  /**
   * Get all pending steps
   */
  getPendingSteps(): readonly VerificationStep[] {
    return this._steps.filter((s) => s.status === 'pending')
  }

  /**
   * Get all completed steps
   */
  getCompletedSteps(): readonly VerificationStep[] {
    return this._steps.filter((s) => s.status === 'completed')
  }

  /**
   * Get steps sorted by order
   */
  getStepsSorted(): readonly VerificationStep[] {
    return [...this._steps].sort((a, b) => a.order - b.order)
  }

  equals(other: VerificationProgress): boolean {
    if (this._steps.length !== other._steps.length) {
      return false
    }

    return this._steps.every((step, index) => {
      const otherStep = other._steps[index]
      if (!otherStep) return false
      return (
        step.type === otherStep.type &&
        step.status === otherStep.status &&
        step.isRequired === otherStep.isRequired
      )
    })
  }

  toString(): string {
    return `${this.completedStepCount}/${this.requiredStepCount} steps (${this.progressPercentage}%)`
  }

  toJSON(): {
    steps: readonly VerificationStep[]
    progressPercentage: number
    isComplete: boolean
    currentStep: VerificationStep | null
  } {
    return {
      steps: this._steps,
      progressPercentage: this.progressPercentage,
      isComplete: this.isComplete,
      currentStep: this.currentStep,
    }
  }
}

export type { VerificationStep, StepMetadata }
