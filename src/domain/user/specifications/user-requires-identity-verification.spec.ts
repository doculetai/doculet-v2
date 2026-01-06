/**
 * UserRequiresIdentityVerificationSpec
 *
 * Specification for identifying users who need to complete identity verification.
 * This includes users who haven't verified their identity or whose verification is incomplete.
 */

import { CompositeSpecification } from '@/domain/shared/specifications'
import type { User } from '../aggregates/user'

/**
 * Matches users who require identity verification
 *
 * A user requires identity verification if:
 * - Their onboarding identity verification step is not complete
 * - They are not in a deleted state
 * - They are a sponsor with pending KYC (if sponsor role)
 */
export class UserRequiresIdentityVerificationSpec extends CompositeSpecification<User> {
  /**
   * @param includeSponsorKyc - Whether to also check sponsor KYC status (default: true)
   */
  constructor(private readonly includeSponsorKyc: boolean = true) {
    super()
  }

  isSatisfiedBy(candidate: User): boolean {
    // Deleted users don't need verification
    if (candidate.status.isDeleted()) {
      return false
    }

    // Check basic identity verification
    if (!candidate.onboarding.identityVerified) {
      return true
    }

    // For sponsors, also check KYC status
    if (this.includeSponsorKyc && candidate.role.isSponsor()) {
      const sponsorData = candidate.sponsorData
      if (sponsorData && sponsorData.kycStatus !== 'verified') {
        return true
      }
    }

    return false
  }
}
