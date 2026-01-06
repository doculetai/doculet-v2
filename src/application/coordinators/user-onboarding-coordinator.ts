/**
 * User Onboarding Coordinator
 *
 * Bounded Context Facade that coordinates cross-context operations during
 * user onboarding. Orchestrates interactions between:
 * - User Context: User registration, profile, status
 * - Identity Context: BVN/NIN verification
 * - Document Context: Initial document submission
 *
 * This coordinator ensures data consistency across bounded contexts during
 * the onboarding flow, handling the complex interactions that span contexts.
 */

import { Result } from '@/domain/shared/types'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import type { IUserRepository } from '@/domain/user/repositories/user-repository'
import type { IIdentityVerificationRepository } from '@/domain/identity/repositories/identity-verification-repository'
import type { IDocumentRepository } from '@/domain/document/repositories/document-repository'
import type { IWalletRepository } from '@/domain/payment/repositories/wallet-repository'
import { UserId } from '@/domain/user/value-objects'
import type { IEventBus, EventHandler } from '@/application/shared/events'
import type { ILogger } from '@/application/shared/logging'
import type {
  IdentityVerificationCompletedEvent,
  IdentityVerificationFailedEvent,
} from '@/domain/identity/events/identity-events'
import type {
  UserRegisteredEvent,
  UserEmailVerifiedEvent,
} from '@/domain/user/events/user-events'

// ============================================================================
// Types
// ============================================================================

export interface OnboardingProgressDTO {
  userId: string
  email: string
  steps: {
    emailVerified: boolean
    profileCompleted: boolean
    identityVerified: boolean
    documentSubmitted: boolean
    walletCreated: boolean
  }
  currentStep: string
  completionPercentage: number
  isComplete: boolean
  blockers: string[]
}

export interface InitiateOnboardingInput {
  userId: string
  email: string
  role: string
  referralCode?: string
}

export interface CompleteIdentityVerificationInput {
  userId: string
  verificationId: string
  verifiedName: string
  bvnVerified: boolean
  ninVerified: boolean
  faceVerified: boolean
  overallScore: number
}

// ============================================================================
// Coordinator
// ============================================================================

export class UserOnboardingCoordinator {
  private unsubscribers: (() => void)[] = []

  constructor(
    private readonly userRepository: IUserRepository,
    private readonly identityVerificationRepository: IIdentityVerificationRepository,
    private readonly documentRepository: IDocumentRepository,
    private readonly walletRepository: IWalletRepository,
    private readonly eventBus: IEventBus,
    private readonly logger: ILogger
  ) {}

  /**
   * Initialize event listeners for cross-context coordination
   */
  registerEventHandlers(): void {
    // Listen for identity verification completion
    const unsubIdentityComplete = this.eventBus.subscribe<IdentityVerificationCompletedEvent>(
      'identity.verification_completed',
      this.handleIdentityVerificationCompleted.bind(this) as EventHandler
    )
    this.unsubscribers.push(unsubIdentityComplete)

    // Listen for identity verification failure
    const unsubIdentityFailed = this.eventBus.subscribe<IdentityVerificationFailedEvent>(
      'identity.verification_failed',
      this.handleIdentityVerificationFailed.bind(this) as EventHandler
    )
    this.unsubscribers.push(unsubIdentityFailed)

    // Listen for user registration to create wallet
    const unsubUserRegistered = this.eventBus.subscribe<UserRegisteredEvent>(
      'user.registered',
      this.handleUserRegistered.bind(this) as EventHandler
    )
    this.unsubscribers.push(unsubUserRegistered)

    // Listen for email verification to check onboarding progress
    const unsubEmailVerified = this.eventBus.subscribe<UserEmailVerifiedEvent>(
      'user.email_verified',
      this.handleEmailVerified.bind(this) as EventHandler
    )
    this.unsubscribers.push(unsubEmailVerified)
  }

  /**
   * Clean up event listeners
   */
  dispose(): void {
    for (const unsub of this.unsubscribers) {
      unsub()
    }
    this.unsubscribers = []
  }

  // ============================================================================
  // Public Coordination Methods
  // ============================================================================

  /**
   * Get the current onboarding progress for a user
   */
  async getOnboardingProgress(
    userId: string
  ): Promise<Result<OnboardingProgressDTO, ApplicationError>> {
    // 1. Get user
    const userIdResult = UserId.create(userId)
    if (!Result.isOk(userIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid user ID'
        )
      )
    }

    const userResult = await this.userRepository.findById(userIdResult.value)
    if (!Result.isOk(userResult)) {
      return Result.fail(
        new ApplicationError(AppErrorCodes.NOT_FOUND, 'User not found')
      )
    }
    const user = userResult.value

    // 2. Check identity verification status
    const hasIdentityVerification =
      await this.identityVerificationRepository.hasCompletedVerification(userId)

    // 3. Check document submission
    const docStats = await this.documentRepository.getStatsByUser(userId)
    const hasDocument = docStats.total > 0

    // 4. Check wallet creation
    const hasWallet = await this.walletRepository.existsByUserId(userId)

    // 5. Build progress DTO
    const steps = {
      emailVerified: user.onboarding.emailVerified,
      profileCompleted: user.onboarding.profileCompleted,
      identityVerified: hasIdentityVerification,
      documentSubmitted: hasDocument,
      walletCreated: hasWallet,
    }

    const completedSteps = Object.values(steps).filter(Boolean).length
    const totalSteps = Object.keys(steps).length
    const completionPercentage = Math.round((completedSteps / totalSteps) * 100)

    const blockers: string[] = []
    let currentStep = 'complete'

    if (!steps.emailVerified) {
      currentStep = 'email_verification'
      blockers.push('Email not verified')
    } else if (!steps.profileCompleted) {
      currentStep = 'profile_completion'
      blockers.push('Profile not completed')
    } else if (!steps.identityVerified) {
      currentStep = 'identity_verification'
      blockers.push('Identity not verified')
    } else if (!steps.walletCreated) {
      currentStep = 'wallet_setup'
      blockers.push('Wallet not created')
    } else if (!steps.documentSubmitted) {
      currentStep = 'document_submission'
      blockers.push('No documents submitted')
    }

    return Result.ok({
      userId,
      email: user.email.value,
      steps,
      currentStep,
      completionPercentage,
      isComplete: completionPercentage === 100,
      blockers,
    })
  }

  /**
   * Complete identity verification and update user's verification status
   */
  async completeIdentityVerification(
    input: CompleteIdentityVerificationInput
  ): Promise<Result<void, ApplicationError>> {
    // 1. Validate user exists
    const userIdResult = UserId.create(input.userId)
    if (!Result.isOk(userIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid user ID'
        )
      )
    }

    const userResult = await this.userRepository.findById(userIdResult.value)
    if (!Result.isOk(userResult)) {
      return Result.fail(
        new ApplicationError(AppErrorCodes.NOT_FOUND, 'User not found')
      )
    }
    const user = userResult.value

    // 2. Update user's identity verification status
    const markResult = user.markIdentityVerified()
    if (!Result.isOk(markResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          markResult.error.message
        )
      )
    }

    // 3. Update profile with verified name if not already set
    if (!user.profile.firstName || !user.profile.lastName) {
      const nameParts = input.verifiedName.split(' ')
      const firstName = nameParts[0] || ''
      const lastName = nameParts.slice(1).join(' ') || ''

      user.updateProfile({
        firstName,
        lastName,
      })
    }

    // 4. Save user
    const saveResult = await this.userRepository.update(user)
    if (!Result.isOk(saveResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          'Failed to update user'
        )
      )
    }

    // 5. Publish user's domain events (copy to avoid readonly issue)
    const events = [...user.domainEvents]
    await this.eventBus.publishAll(events)
    user.clearDomainEvents()

    return Result.ok(undefined)
  }

  /**
   * Check if user can proceed to next onboarding step
   */
  async canProceedToStep(
    userId: string,
    targetStep: string
  ): Promise<Result<{ canProceed: boolean; reason?: string }, ApplicationError>> {
    const progressResult = await this.getOnboardingProgress(userId)
    if (!Result.isOk(progressResult)) {
      return progressResult
    }

    const progress = progressResult.value
    const stepOrder = [
      'email_verification',
      'profile_completion',
      'identity_verification',
      'wallet_setup',
      'document_submission',
      'complete',
    ]

    const currentIndex = stepOrder.indexOf(progress.currentStep)
    const targetIndex = stepOrder.indexOf(targetStep)

    if (targetIndex === -1) {
      return Result.ok({
        canProceed: false,
        reason: `Unknown step: ${targetStep}`,
      })
    }

    if (targetIndex <= currentIndex || progress.currentStep === targetStep) {
      return Result.ok({ canProceed: true })
    }

    return Result.ok({
      canProceed: false,
      reason: `Must complete ${progress.currentStep} first`,
    })
  }

  // ============================================================================
  // Event Handlers (Cross-Context Coordination)
  // ============================================================================

  /**
   * Handle identity verification completion
   * Updates user's onboarding status across contexts
   */
  private async handleIdentityVerificationCompleted(
    event: IdentityVerificationCompletedEvent
  ): Promise<void> {
    try {
      await this.completeIdentityVerification({
        userId: event.userId,
        verificationId: event.aggregateId,
        verifiedName: event.verifiedName,
        bvnVerified: event.bvnVerified,
        ninVerified: event.ninVerified,
        faceVerified: event.faceVerified,
        overallScore: event.overallScore,
      })
    } catch (err) {
      this.logger.error(
        '[UserOnboardingCoordinator] Failed to handle identity verification completed',
        err instanceof Error ? err : new Error(String(err))
      )
    }
  }

  /**
   * Handle identity verification failure
   * Could trigger notifications or retry flows
   */
  private async handleIdentityVerificationFailed(
    event: IdentityVerificationFailedEvent
  ): Promise<void> {
    try {
      // Log the failure for monitoring
      this.logger.warn(
        '[UserOnboardingCoordinator] Identity verification failed',
        { userId: event.userId, failureReason: event.failureReason }
      )

      // Could trigger notification to user about failure
      // This would be done through the notification service
    } catch (err) {
      this.logger.error(
        '[UserOnboardingCoordinator] Failed to handle identity verification failed',
        err instanceof Error ? err : new Error(String(err))
      )
    }
  }

  /**
   * Handle user registration
   * Creates wallet and initializes onboarding resources
   */
  private async handleUserRegistered(
    event: UserRegisteredEvent
  ): Promise<void> {
    try {
      // Check if wallet already exists
      const walletExists = await this.walletRepository.existsByUserId(
        event.aggregateId
      )

      if (!walletExists) {
        // Note: Wallet creation should be handled by PaymentCoordinator
        // This handler is for logging/monitoring cross-context state
        console.info(
          `[UserOnboardingCoordinator] User ${event.aggregateId} registered, awaiting wallet creation`
        )
      }
    } catch (error) {
      console.error(
        '[UserOnboardingCoordinator] Failed to handle user registration:',
        error
      )
    }
  }

  /**
   * Handle email verification
   * Checks if user can proceed to next onboarding step
   */
  private async handleEmailVerified(
    event: UserEmailVerifiedEvent
  ): Promise<void> {
    try {
      const progressResult = await this.getOnboardingProgress(event.aggregateId)
      if (Result.isOk(progressResult)) {
        console.info(
          `[UserOnboardingCoordinator] Email verified for user ${event.aggregateId}, progress: ${progressResult.value.completionPercentage}%`
        )
      }
    } catch (error) {
      console.error(
        '[UserOnboardingCoordinator] Failed to handle email verified:',
        error
      )
    }
  }
}

// ============================================================================
// Factory
// ============================================================================

export interface UserOnboardingCoordinatorDependencies {
  userRepository: IUserRepository
  identityVerificationRepository: IIdentityVerificationRepository
  documentRepository: IDocumentRepository
  walletRepository: IWalletRepository
  eventBus: IEventBus
  logger: ILogger
}

export function createUserOnboardingCoordinator(
  deps: UserOnboardingCoordinatorDependencies
): UserOnboardingCoordinator {
  return new UserOnboardingCoordinator(
    deps.userRepository,
    deps.identityVerificationRepository,
    deps.documentRepository,
    deps.walletRepository,
    deps.eventBus,
    deps.logger
  )
}
