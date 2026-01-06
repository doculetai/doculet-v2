/**
 * UserEligibleForPremiumSpec
 *
 * Specification for identifying users who are eligible for premium features.
 * Premium eligibility requires specific conditions to be met.
 */

import { CompositeSpecification } from '@/domain/shared/specifications'
import type { User } from '../aggregates/user'

/**
 * Configuration for premium eligibility requirements
 */
export interface PremiumEligibilityConfig {
  /**
   * Whether identity verification is required (default: true)
   */
  requireIdentityVerification: boolean

  /**
   * Whether email verification is required (default: true)
   */
  requireEmailVerification: boolean

  /**
   * Whether profile completion is required (default: true)
   */
  requireCompleteProfile: boolean

  /**
   * Whether phone verification is required (default: false)
   */
  requirePhoneVerification: boolean

  /**
   * Minimum days since account creation (default: 0)
   */
  minAccountAgeDays: number

  /**
   * Allowed roles for premium (default: all roles)
   */
  allowedRoles?: ('student' | 'sponsor' | 'university' | 'admin')[]
}

const DEFAULT_CONFIG: PremiumEligibilityConfig = {
  requireIdentityVerification: true,
  requireEmailVerification: true,
  requireCompleteProfile: true,
  requirePhoneVerification: false,
  minAccountAgeDays: 0,
}

/**
 * Matches users who are eligible for premium features
 *
 * A user is eligible for premium if:
 * - Account is active (not suspended, deactivated, or deleted)
 * - Email is verified (if required)
 * - Identity is verified (if required)
 * - Profile is complete (if required)
 * - Phone is verified (if required)
 * - Account age meets minimum requirement
 * - User role is in allowed roles (if specified)
 */
export class UserEligibleForPremiumSpec extends CompositeSpecification<User> {
  private readonly config: PremiumEligibilityConfig

  constructor(config: Partial<PremiumEligibilityConfig> = {}) {
    super()
    this.config = { ...DEFAULT_CONFIG, ...config }
  }

  isSatisfiedBy(candidate: User): boolean {
    // Must be active
    if (!candidate.isActive) {
      return false
    }

    // Check role restrictions
    if (this.config.allowedRoles && this.config.allowedRoles.length > 0) {
      const roleValue = candidate.role.value
      if (!this.config.allowedRoles.includes(roleValue as 'student' | 'sponsor' | 'university' | 'admin')) {
        return false
      }
    }

    // Check email verification
    if (this.config.requireEmailVerification && !candidate.onboarding.emailVerified) {
      return false
    }

    // Check identity verification
    if (this.config.requireIdentityVerification && !candidate.onboarding.identityVerified) {
      return false
    }

    // Check profile completion
    if (this.config.requireCompleteProfile && !candidate.onboarding.profileCompleted) {
      return false
    }

    // Check phone verification
    if (this.config.requirePhoneVerification && !candidate.onboarding.phoneVerified) {
      return false
    }

    // Check account age
    if (this.config.minAccountAgeDays > 0) {
      const accountAgeMs = Date.now() - candidate.createdAt.getTime()
      const accountAgeDays = accountAgeMs / (1000 * 60 * 60 * 24)
      if (accountAgeDays < this.config.minAccountAgeDays) {
        return false
      }
    }

    return true
  }
}
