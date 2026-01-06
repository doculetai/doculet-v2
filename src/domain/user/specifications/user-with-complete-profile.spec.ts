/**
 * UserWithCompleteProfileSpec
 *
 * Specification for identifying users who have completed their profile.
 * Profile completeness can be configured with different requirements.
 */

import { CompositeSpecification } from '@/domain/shared/specifications'
import type { User } from '../aggregates/user'

/**
 * Configuration for profile completeness requirements
 */
export interface ProfileCompletenessConfig {
  /**
   * Whether first name is required (default: true)
   */
  requireFirstName: boolean

  /**
   * Whether last name is required (default: true)
   */
  requireLastName: boolean

  /**
   * Whether date of birth is required (default: false)
   */
  requireDateOfBirth: boolean

  /**
   * Whether nationality is required (default: false)
   */
  requireNationality: boolean

  /**
   * Whether address is required (default: false)
   */
  requireAddress: boolean

  /**
   * Whether phone number is required (default: false)
   */
  requirePhone: boolean

  /**
   * Whether avatar is required (default: false)
   */
  requireAvatar: boolean

  /**
   * Whether role-specific data must be complete (default: true)
   */
  requireRoleSpecificData: boolean
}

const DEFAULT_CONFIG: ProfileCompletenessConfig = {
  requireFirstName: true,
  requireLastName: true,
  requireDateOfBirth: false,
  requireNationality: false,
  requireAddress: false,
  requirePhone: false,
  requireAvatar: false,
  requireRoleSpecificData: true,
}

/**
 * Matches users who have completed their profile based on configuration
 */
export class UserWithCompleteProfileSpec extends CompositeSpecification<User> {
  private readonly config: ProfileCompletenessConfig

  constructor(config: Partial<ProfileCompletenessConfig> = {}) {
    super()
    this.config = { ...DEFAULT_CONFIG, ...config }
  }

  isSatisfiedBy(candidate: User): boolean {
    const profile = candidate.profile

    // Check first name
    if (this.config.requireFirstName && !profile.firstName?.trim()) {
      return false
    }

    // Check last name
    if (this.config.requireLastName && !profile.lastName?.trim()) {
      return false
    }

    // Check date of birth
    if (this.config.requireDateOfBirth && !profile.dateOfBirth) {
      return false
    }

    // Check nationality
    if (this.config.requireNationality && !profile.nationality?.trim()) {
      return false
    }

    // Check address
    if (this.config.requireAddress) {
      const address = profile.address
      if (!address || !this.isAddressComplete(address)) {
        return false
      }
    }

    // Check phone
    if (this.config.requirePhone && !candidate.phone) {
      return false
    }

    // Check avatar
    if (this.config.requireAvatar && !profile.avatar?.trim()) {
      return false
    }

    // Check role-specific data
    if (this.config.requireRoleSpecificData) {
      if (!this.isRoleSpecificDataComplete(candidate)) {
        return false
      }
    }

    return true
  }

  private isAddressComplete(address: NonNullable<typeof this.config extends object ? {
    street?: string
    city?: string
    state?: string
    postalCode?: string
    country?: string
  } : never>): boolean {
    return !!(
      address.street?.trim() &&
      address.city?.trim() &&
      address.country?.trim()
    )
  }

  private isRoleSpecificDataComplete(user: User): boolean {
    if (user.role.isStudent()) {
      const data = user.studentData
      return !!(data?.universityTarget && data?.programOfStudy)
    }

    if (user.role.isSponsor()) {
      const data = user.sponsorData
      return !!(data?.relationshipToStudent && data?.kycStatus !== 'pending')
    }

    if (user.role.isUniversity()) {
      const data = user.universityData
      return !!(data?.institutionName)
    }

    // Admin or other roles - no specific data required
    return true
  }
}

/**
 * Convenience specification for basic profile completion (name only)
 */
export class UserWithBasicProfileSpec extends UserWithCompleteProfileSpec {
  constructor() {
    super({
      requireFirstName: true,
      requireLastName: true,
      requireRoleSpecificData: false,
    })
  }
}

/**
 * Convenience specification for full profile completion
 */
export class UserWithFullProfileSpec extends UserWithCompleteProfileSpec {
  constructor() {
    super({
      requireFirstName: true,
      requireLastName: true,
      requireDateOfBirth: true,
      requireNationality: true,
      requirePhone: true,
      requireRoleSpecificData: true,
    })
  }
}

/**
 * Specification for incomplete profiles (users needing to complete their profile)
 */
export class UserWithIncompleteProfileSpec extends CompositeSpecification<User> {
  private readonly completeSpec: UserWithCompleteProfileSpec

  constructor(config: Partial<ProfileCompletenessConfig> = {}) {
    super()
    this.completeSpec = new UserWithCompleteProfileSpec(config)
  }

  isSatisfiedBy(candidate: User): boolean {
    // Must not be deleted
    if (candidate.status.isDeleted()) {
      return false
    }
    return !this.completeSpec.isSatisfiedBy(candidate)
  }
}
