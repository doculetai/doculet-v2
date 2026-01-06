/**
 * Bounded Context Coordinators
 *
 * Coordinators (also known as Facades) manage cross-context communication
 * in a Domain-Driven Design architecture. They:
 *
 * 1. Orchestrate operations that span multiple bounded contexts
 * 2. Listen to domain events and trigger cross-context updates
 * 3. Maintain eventual consistency across context boundaries
 * 4. Provide a clean API for complex multi-context workflows
 *
 * Each coordinator:
 * - Lives in the application layer (not domain)
 * - Depends only on domain interfaces (repositories, services)
 * - Uses domain events or direct calls to coordinate
 * - Follows the Result pattern for error handling
 *
 * Usage:
 * ```typescript
 * import { createUserOnboardingCoordinator, createPaymentCoordinator } from '@/application/coordinators'
 *
 * // Create coordinators with dependencies
 * const onboardingCoordinator = createUserOnboardingCoordinator({
 *   userRepository,
 *   identityVerificationRepository,
 *   documentRepository,
 *   walletRepository,
 * })
 *
 * // Register event handlers for cross-context coordination
 * onboardingCoordinator.registerEventHandlers()
 *
 * // Use coordinator for cross-context queries
 * const progress = await onboardingCoordinator.getOnboardingProgress(userId)
 * ```
 */

// User Onboarding Coordinator
export {
  UserOnboardingCoordinator,
  createUserOnboardingCoordinator,
  type UserOnboardingCoordinatorDependencies,
  type OnboardingProgressDTO,
  type InitiateOnboardingInput,
  type CompleteIdentityVerificationInput,
} from './user-onboarding-coordinator'

// Payment Coordinator
export {
  PaymentCoordinator,
  createPaymentCoordinator,
  type PaymentCoordinatorDependencies,
  type PaymentSummaryDTO,
  type ProcessPaymentCompletionInput,
  type AllocateCreditsInput,
  type RefundPaymentInput,
} from './payment-coordinator'

// Verification Coordinator
export {
  VerificationCoordinator,
  createVerificationCoordinator,
  type VerificationCoordinatorDependencies,
  type UserVerificationSummaryDTO,
  type DocumentVerificationResultDTO,
  type CompleteVerificationInput,
  type RejectVerificationInput,
  type RecalculateUserTrustScoreInput,
} from './verification-coordinator'

// Sponsorship Coordinator
export {
  SponsorshipCoordinator,
  createSponsorshipCoordinator,
  type SponsorshipCoordinatorDependencies,
  type SponsorshipOverviewDTO,
  type SponsorshipDetailDTO,
  type CreateSponsorshipInput,
  type SendInvitationInput,
  type AcceptInvitationInput,
  type EnrollStudentInput,
} from './sponsorship-coordinator'

// ============================================================================
// Coordinator Registration Helper
// ============================================================================

import type { UserOnboardingCoordinator } from './user-onboarding-coordinator'
import type { PaymentCoordinator } from './payment-coordinator'
import type { VerificationCoordinator } from './verification-coordinator'
import type { SponsorshipCoordinator } from './sponsorship-coordinator'

export interface AllCoordinators {
  userOnboarding: UserOnboardingCoordinator
  payment: PaymentCoordinator
  verification: VerificationCoordinator
  sponsorship: SponsorshipCoordinator
}

/**
 * Register all coordinator event handlers
 * Call this once during application startup after coordinators are created
 */
export function registerAllCoordinatorEventHandlers(
  coordinators: AllCoordinators
): () => void {
  coordinators.userOnboarding.registerEventHandlers()
  coordinators.payment.registerEventHandlers()
  coordinators.verification.registerEventHandlers()
  coordinators.sponsorship.registerEventHandlers()

  if (process.env.NODE_ENV === 'development') {
    // eslint-disable-next-line no-console -- Intentional development logging
    console.info('[Coordinators] All coordinator event handlers registered')
  }

  // Return cleanup function
  return () => {
    coordinators.userOnboarding.dispose()
    coordinators.payment.dispose()
    coordinators.verification.dispose()
    coordinators.sponsorship.dispose()

    if (process.env.NODE_ENV === 'development') {
      // eslint-disable-next-line no-console -- Intentional development logging
      console.info('[Coordinators] All coordinator event handlers disposed')
    }
  }
}
