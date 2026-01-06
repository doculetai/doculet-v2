/**
 * Onboarding Domain Events
 *
 * Events emitted during the user onboarding process.
 */

import { BaseDomainEvent } from '@/domain/shared/entities/aggregate-root'
import type { UserRoleType } from '../value-objects/user-role'
import type { OnboardingStep } from '../value-objects/onboarding-status'

/**
 * Base props for onboarding events
 */
interface OnboardingEventProps {
  aggregateId: string
  aggregateType: string
  version: number
}

/**
 * Metadata for onboarding step completion
 * Contains step-specific context information
 */
export interface OnboardingStepMetadata {
  readonly completedAt: string
  readonly source?: 'web' | 'mobile' | 'api'
  readonly skippedFields?: readonly string[]
  readonly additionalData?: Readonly<Record<string, string | number | boolean>>
}

/**
 * Fired when an onboarding step is completed
 */
export class OnboardingStepCompletedEvent extends BaseDomainEvent {
  readonly eventType = 'user.onboarding.step_completed' as const
  readonly step: OnboardingStep
  readonly role: UserRoleType
  readonly progressPercentage: number
  readonly remainingSteps: readonly OnboardingStep[]
  readonly metadata?: OnboardingStepMetadata

  constructor(
    props: OnboardingEventProps & {
      step: OnboardingStep
      role: UserRoleType
      progressPercentage: number
      remainingSteps: readonly OnboardingStep[]
      metadata?: OnboardingStepMetadata
    }
  ) {
    super(props)
    this.step = props.step
    this.role = props.role
    this.progressPercentage = props.progressPercentage
    this.remainingSteps = props.remainingSteps
    this.metadata = props.metadata
  }
}

/**
 * Fired when all onboarding steps are completed
 */
export class OnboardingCompletedEvent extends BaseDomainEvent {
  readonly eventType = 'user.onboarding.completed' as const
  readonly role: UserRoleType
  readonly completedSteps: readonly OnboardingStep[]
  readonly duration: number // Time in milliseconds from start to completion

  constructor(
    props: OnboardingEventProps & {
      role: UserRoleType
      completedSteps: readonly OnboardingStep[]
      duration: number
    }
  ) {
    super(props)
    this.role = props.role
    this.completedSteps = props.completedSteps
    this.duration = props.duration
  }
}

/**
 * Fired when an onboarding step is reset (admin action)
 */
export class OnboardingStepResetEvent extends BaseDomainEvent {
  readonly eventType = 'user.onboarding.step_reset' as const
  readonly step: OnboardingStep
  readonly resetBy: string
  readonly reason?: string

  constructor(
    props: OnboardingEventProps & {
      step: OnboardingStep
      resetBy: string
      reason?: string
    }
  ) {
    super(props)
    this.step = props.step
    this.resetBy = props.resetBy
    this.reason = props.reason
  }
}

/**
 * Fired when all onboarding progress is reset
 */
export class OnboardingResetEvent extends BaseDomainEvent {
  readonly eventType = 'user.onboarding.reset' as const
  readonly role: UserRoleType
  readonly resetBy: string
  readonly reason?: string
  readonly previouslyCompletedSteps: readonly OnboardingStep[]

  constructor(
    props: OnboardingEventProps & {
      role: UserRoleType
      resetBy: string
      reason?: string
      previouslyCompletedSteps: readonly OnboardingStep[]
    }
  ) {
    super(props)
    this.role = props.role
    this.resetBy = props.resetBy
    this.reason = props.reason
    this.previouslyCompletedSteps = props.previouslyCompletedSteps
  }
}

/**
 * Fired when user skips an optional onboarding step
 */
export class OnboardingStepSkippedEvent extends BaseDomainEvent {
  readonly eventType = 'user.onboarding.step_skipped' as const
  readonly step: OnboardingStep
  readonly role: UserRoleType
  readonly reason?: string

  constructor(
    props: OnboardingEventProps & {
      step: OnboardingStep
      role: UserRoleType
      reason?: string
    }
  ) {
    super(props)
    this.step = props.step
    this.role = props.role
    this.reason = props.reason
  }
}

/**
 * Fired when onboarding reminder is sent
 */
export class OnboardingReminderSentEvent extends BaseDomainEvent {
  readonly eventType = 'user.onboarding.reminder_sent' as const
  readonly role: UserRoleType
  readonly pendingSteps: readonly OnboardingStep[]
  readonly reminderCount: number
  readonly channel: 'email' | 'push' | 'sms'

  constructor(
    props: OnboardingEventProps & {
      role: UserRoleType
      pendingSteps: readonly OnboardingStep[]
      reminderCount: number
      channel: 'email' | 'push' | 'sms'
    }
  ) {
    super(props)
    this.role = props.role
    this.pendingSteps = props.pendingSteps
    this.reminderCount = props.reminderCount
    this.channel = props.channel
  }
}
