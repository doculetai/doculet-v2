/**
 * OnboardingStatus Value Object
 *
 * Tracks completed onboarding steps with role-based steps.
 * Each role has different required onboarding steps.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'
import type { UserRoleType } from './user-role'

/**
 * Onboarding steps for each role
 */
export const STUDENT_ONBOARDING_STEPS = [
  'profile',
  'kyc_bvn',
  'kyc_nin',
  'first_document',
] as const

export const SPONSOR_ONBOARDING_STEPS = [
  'profile',
  'kyc_bvn',
  'company_info',
] as const

export const UNIVERSITY_ONBOARDING_STEPS = [
  'profile',
  'institution_info',
  'team_setup',
] as const

export const ADMIN_ONBOARDING_STEPS = ['profile'] as const

export type StudentOnboardingStep = (typeof STUDENT_ONBOARDING_STEPS)[number]
export type SponsorOnboardingStep = (typeof SPONSOR_ONBOARDING_STEPS)[number]
export type UniversityOnboardingStep = (typeof UNIVERSITY_ONBOARDING_STEPS)[number]
export type AdminOnboardingStep = (typeof ADMIN_ONBOARDING_STEPS)[number]
export type OnboardingStep =
  | StudentOnboardingStep
  | SponsorOnboardingStep
  | UniversityOnboardingStep
  | AdminOnboardingStep

/**
 * Get required steps for a role
 */
export function getOnboardingStepsForRole(
  role: UserRoleType
): readonly OnboardingStep[] {
  switch (role) {
    case 'student':
      return STUDENT_ONBOARDING_STEPS
    case 'sponsor':
      return SPONSOR_ONBOARDING_STEPS
    case 'university':
      return UNIVERSITY_ONBOARDING_STEPS
    case 'admin':
      return ADMIN_ONBOARDING_STEPS
    default:
      return []
  }
}

/**
 * Onboarding step completion record
 */
export interface OnboardingStepRecord {
  readonly step: OnboardingStep
  readonly completedAt: Date
  readonly metadata?: Record<string, unknown>
}

/**
 * OnboardingStatus state for serialization
 */
export interface OnboardingStatusState {
  readonly role: UserRoleType
  readonly completedSteps: OnboardingStepRecord[]
  readonly startedAt: Date
  readonly completedAt?: Date
}

export class OnboardingStatus {
  private readonly _role: UserRoleType
  private readonly _completedSteps: ReadonlyMap<OnboardingStep, OnboardingStepRecord>
  private readonly _requiredSteps: readonly OnboardingStep[]
  private readonly _startedAt: Date
  private readonly _completedAt?: Date

  private constructor(
    role: UserRoleType,
    completedSteps: Map<OnboardingStep, OnboardingStepRecord>,
    startedAt: Date,
    completedAt?: Date
  ) {
    this._role = role
    this._completedSteps = completedSteps
    this._requiredSteps = getOnboardingStepsForRole(role)
    this._startedAt = startedAt
    this._completedAt = completedAt
  }

  get role(): UserRoleType {
    return this._role
  }

  get requiredSteps(): readonly OnboardingStep[] {
    return this._requiredSteps
  }

  get completedSteps(): OnboardingStepRecord[] {
    return Array.from(this._completedSteps.values())
  }

  get completedStepNames(): OnboardingStep[] {
    return Array.from(this._completedSteps.keys())
  }

  get pendingSteps(): OnboardingStep[] {
    return this._requiredSteps.filter(
      (step) => !this._completedSteps.has(step)
    )
  }

  /**
   * Get the started timestamp (returns a copy to preserve immutability)
   */
  get startedAt(): Date {
    return new Date(this._startedAt.getTime())
  }

  /**
   * Get the completed timestamp (returns a copy to preserve immutability)
   */
  get completedAt(): Date | undefined {
    return this._completedAt ? new Date(this._completedAt.getTime()) : undefined
  }

  get isComplete(): boolean {
    return this._completedAt !== undefined
  }

  get progressPercentage(): number {
    if (this._requiredSteps.length === 0) return 100
    return Math.round(
      (this._completedSteps.size / this._requiredSteps.length) * 100
    )
  }

  get currentStep(): OnboardingStep | null {
    const pending = this.pendingSteps
    return pending[0] ?? null
  }

  /**
   * Create a new OnboardingStatus for a role
   */
  static create(role: UserRoleType): Result<OnboardingStatus, ValidationError> {
    const validRoles: UserRoleType[] = ['student', 'sponsor', 'university', 'admin']
    if (!validRoles.includes(role)) {
      return Result.fail(
        new ValidationError(`Invalid role for onboarding: ${role}`, 'role')
      )
    }

    return Result.ok(
      new OnboardingStatus(role, new Map(), new Date(), undefined)
    )
  }

  /**
   * Reconstitute from persistence
   */
  static fromState(
    state: OnboardingStatusState
  ): Result<OnboardingStatus, ValidationError> {
    const stepMap = new Map<OnboardingStep, OnboardingStepRecord>()
    for (const record of state.completedSteps) {
      stepMap.set(record.step, record)
    }

    return Result.ok(
      new OnboardingStatus(
        state.role,
        stepMap,
        state.startedAt,
        state.completedAt
      )
    )
  }

  /**
   * Check if a specific step is completed
   */
  isStepCompleted(step: OnboardingStep): boolean {
    return this._completedSteps.has(step)
  }

  /**
   * Get completion record for a step
   */
  getStepRecord(step: OnboardingStep): OnboardingStepRecord | undefined {
    return this._completedSteps.get(step)
  }

  /**
   * Complete a step and return new status
   */
  completeStep(
    step: OnboardingStep,
    metadata?: Record<string, unknown>
  ): Result<OnboardingStatus, ValidationError> {
    // Validate step is required for this role
    if (!this._requiredSteps.includes(step)) {
      return Result.fail(
        new ValidationError(
          `Step '${step}' is not required for role '${this._role}'`,
          'step'
        )
      )
    }

    // Check if already completed
    if (this._completedSteps.has(step)) {
      return Result.fail(
        new ValidationError(`Step '${step}' is already completed`, 'step')
      )
    }

    // Create new map with completed step
    const newSteps = new Map(this._completedSteps)
    newSteps.set(step, {
      step,
      completedAt: new Date(),
      metadata,
    })

    // Check if all steps are now complete
    const allComplete = this._requiredSteps.every((s) => newSteps.has(s))
    const completedAt = allComplete ? new Date() : undefined

    return Result.ok(
      new OnboardingStatus(this._role, newSteps, this._startedAt, completedAt)
    )
  }

  /**
   * Reset a completed step (admin action)
   */
  resetStep(step: OnboardingStep): Result<OnboardingStatus, ValidationError> {
    if (!this._completedSteps.has(step)) {
      return Result.fail(
        new ValidationError(`Step '${step}' is not completed`, 'step')
      )
    }

    const newSteps = new Map(this._completedSteps)
    newSteps.delete(step)

    // Remove completed status if a step is reset
    return Result.ok(
      new OnboardingStatus(this._role, newSteps, this._startedAt, undefined)
    )
  }

  /**
   * Reset all progress
   */
  reset(): OnboardingStatus {
    return new OnboardingStatus(this._role, new Map(), new Date(), undefined)
  }

  equals(other: OnboardingStatus): boolean {
    if (this._role !== other._role) return false
    if (this._completedSteps.size !== other._completedSteps.size) return false

    for (const key of this._completedSteps.keys()) {
      if (!other._completedSteps.has(key)) return false
    }

    return true
  }

  toState(): OnboardingStatusState {
    return {
      role: this._role,
      completedSteps: this.completedSteps,
      startedAt: this._startedAt,
      completedAt: this._completedAt,
    }
  }

  toJSON(): OnboardingStatusState {
    return this.toState()
  }
}
