/**
 * User Specification Tests
 *
 * Comprehensive tests for user-related specifications:
 * - UserRequiresIdentityVerificationSpec
 * - UserEligibleForPremiumSpec
 * - UserActiveWithinDaysSpec
 * - UserWithCompleteProfileSpec
 * - Specification composition
 */

import { describe, it, expect } from 'vitest'
import type { User } from '../../aggregates/user'
import type { OnboardingProgress, UserProfile, StudentData, SponsorData, UniversityData } from '../../aggregates/user'

import { UserRequiresIdentityVerificationSpec } from '../user-requires-identity-verification.spec'
import {
  UserEligibleForPremiumSpec,
} from '../user-eligible-for-premium.spec'
import {
  UserActiveWithinDaysSpec,
  UserActiveLastWeekSpec,
  UserActiveLastMonthSpec,
  UserActiveLastQuarterSpec,
  UserInactiveForDaysSpec,
} from '../user-active-within-days.spec'
import {
  UserWithCompleteProfileSpec,
  UserWithBasicProfileSpec,
  UserWithFullProfileSpec,
  UserWithIncompleteProfileSpec,
} from '../user-with-complete-profile.spec'

// ============================================================================
// Mock User Factory
// ============================================================================

/**
 * Creates a mock user object for testing specifications.
 * This avoids needing to create actual User aggregates which require
 * complex value object creation.
 */
interface MockUserData {
  id?: string
  email?: string
  role?: 'student' | 'sponsor' | 'university' | 'admin'
  status?: 'pending' | 'onboarding' | 'active' | 'suspended' | 'deactivated' | 'deleted'
  profile?: Partial<UserProfile>
  phone?: string
  onboarding?: Partial<OnboardingProgress>
  studentData?: Partial<StudentData>
  sponsorData?: Partial<SponsorData>
  universityData?: Partial<UniversityData>
  lastLoginAt?: Date
  createdAt?: Date
  isActive?: boolean
}

function createMockUser(data: MockUserData = {}): User {
  const defaultProfile: UserProfile = {
    firstName: data.profile?.firstName,
    lastName: data.profile?.lastName,
    dateOfBirth: data.profile?.dateOfBirth,
    nationality: data.profile?.nationality,
    address: data.profile?.address,
    avatar: data.profile?.avatar,
    timezone: data.profile?.timezone,
    language: data.profile?.language,
  }

  const defaultOnboarding: OnboardingProgress = {
    emailVerified: data.onboarding?.emailVerified ?? false,
    profileCompleted: data.onboarding?.profileCompleted ?? false,
    phoneVerified: data.onboarding?.phoneVerified ?? false,
    identityVerified: data.onboarding?.identityVerified ?? false,
    roleSpecificCompleted: data.onboarding?.roleSpecificCompleted ?? false,
    completedAt: data.onboarding?.completedAt,
  }

  const statusValue = data.status ?? 'active'

  // Create mock role object
  const roleValue = data.role ?? 'student'
  const mockRole = {
    value: roleValue,
    isStudent: () => roleValue === 'student',
    isSponsor: () => roleValue === 'sponsor',
    isUniversity: () => roleValue === 'university',
    isAdmin: () => roleValue === 'admin',
    equals: (other: { value: string }) => roleValue === other.value,
  }

  // Create mock status object
  const mockStatus = {
    value: statusValue,
    isPending: () => statusValue === 'pending',
    isOnboarding: () => statusValue === 'onboarding',
    isActive: () => statusValue === 'active',
    isSuspended: () => statusValue === 'suspended',
    isDeactivated: () => statusValue === 'deactivated',
    isDeleted: () => statusValue === 'deleted',
    canPerformActions: statusValue === 'active',
    canLogin: ['pending', 'onboarding', 'active'].includes(statusValue),
  }

  return {
    id: { value: data.id ?? 'test-user-id' },
    email: { value: data.email ?? 'test@example.com' },
    phone: data.phone ? { value: data.phone } : undefined,
    role: mockRole,
    status: mockStatus,
    profile: defaultProfile,
    onboarding: defaultOnboarding,
    studentData: data.studentData as StudentData | undefined,
    sponsorData: data.sponsorData as SponsorData | undefined,
    universityData: data.universityData as UniversityData | undefined,
    lastLoginAt: data.lastLoginAt,
    createdAt: data.createdAt ?? new Date(),
    isActive: data.isActive ?? (statusValue === 'active'),
  } as unknown as User
}

// ============================================================================
// UserRequiresIdentityVerificationSpec Tests
// ============================================================================

describe('UserRequiresIdentityVerificationSpec', () => {
  describe('basic identity verification requirements', () => {
    it('should return true for user who has not verified identity', () => {
      const spec = new UserRequiresIdentityVerificationSpec()
      const user = createMockUser({
        onboarding: { identityVerified: false },
      })

      expect(spec.isSatisfiedBy(user)).toBe(true)
    })

    it('should return false for user who has verified identity', () => {
      const spec = new UserRequiresIdentityVerificationSpec()
      const user = createMockUser({
        onboarding: { identityVerified: true },
      })

      expect(spec.isSatisfiedBy(user)).toBe(false)
    })

    it('should return false for deleted users', () => {
      const spec = new UserRequiresIdentityVerificationSpec()
      const user = createMockUser({
        status: 'deleted',
        onboarding: { identityVerified: false },
      })

      expect(spec.isSatisfiedBy(user)).toBe(false)
    })
  })

  describe('sponsor KYC requirements', () => {
    it('should return true for sponsor with pending KYC when includeSponsorKyc is true', () => {
      const spec = new UserRequiresIdentityVerificationSpec(true)
      const user = createMockUser({
        role: 'sponsor',
        onboarding: { identityVerified: true },
        sponsorData: { kycStatus: 'pending' },
      })

      expect(spec.isSatisfiedBy(user)).toBe(true)
    })

    it('should return true for sponsor with submitted KYC (not yet verified)', () => {
      const spec = new UserRequiresIdentityVerificationSpec(true)
      const user = createMockUser({
        role: 'sponsor',
        onboarding: { identityVerified: true },
        sponsorData: { kycStatus: 'submitted' },
      })

      expect(spec.isSatisfiedBy(user)).toBe(true)
    })

    it('should return false for sponsor with verified KYC', () => {
      const spec = new UserRequiresIdentityVerificationSpec(true)
      const user = createMockUser({
        role: 'sponsor',
        onboarding: { identityVerified: true },
        sponsorData: { kycStatus: 'verified' },
      })

      expect(spec.isSatisfiedBy(user)).toBe(false)
    })

    it('should return true for sponsor with rejected KYC', () => {
      const spec = new UserRequiresIdentityVerificationSpec(true)
      const user = createMockUser({
        role: 'sponsor',
        onboarding: { identityVerified: true },
        sponsorData: { kycStatus: 'rejected' },
      })

      expect(spec.isSatisfiedBy(user)).toBe(true)
    })

    it('should not check sponsor KYC when includeSponsorKyc is false', () => {
      const spec = new UserRequiresIdentityVerificationSpec(false)
      const user = createMockUser({
        role: 'sponsor',
        onboarding: { identityVerified: true },
        sponsorData: { kycStatus: 'pending' },
      })

      expect(spec.isSatisfiedBy(user)).toBe(false)
    })
  })

  describe('non-sponsor roles', () => {
    it('should not check KYC for student role', () => {
      const spec = new UserRequiresIdentityVerificationSpec(true)
      const user = createMockUser({
        role: 'student',
        onboarding: { identityVerified: true },
      })

      expect(spec.isSatisfiedBy(user)).toBe(false)
    })

    it('should not check KYC for university role', () => {
      const spec = new UserRequiresIdentityVerificationSpec(true)
      const user = createMockUser({
        role: 'university',
        onboarding: { identityVerified: true },
      })

      expect(spec.isSatisfiedBy(user)).toBe(false)
    })

    it('should not check KYC for admin role', () => {
      const spec = new UserRequiresIdentityVerificationSpec(true)
      const user = createMockUser({
        role: 'admin',
        onboarding: { identityVerified: true },
      })

      expect(spec.isSatisfiedBy(user)).toBe(false)
    })
  })

  describe('composition', () => {
    it('should work with not combinator', () => {
      const spec = new UserRequiresIdentityVerificationSpec()
      const notSpec = spec.not()
      const verifiedUser = createMockUser({
        onboarding: { identityVerified: true },
      })

      expect(notSpec.isSatisfiedBy(verifiedUser)).toBe(true)
    })
  })
})

// ============================================================================
// UserEligibleForPremiumSpec Tests
// ============================================================================

describe('UserEligibleForPremiumSpec', () => {
  describe('default configuration', () => {
    it('should return false for inactive user', () => {
      const spec = new UserEligibleForPremiumSpec()
      const user = createMockUser({
        status: 'suspended',
        isActive: false,
        onboarding: {
          emailVerified: true,
          identityVerified: true,
          profileCompleted: true,
        },
      })

      expect(spec.isSatisfiedBy(user)).toBe(false)
    })

    it('should return false for user without email verification', () => {
      const spec = new UserEligibleForPremiumSpec()
      const user = createMockUser({
        status: 'active',
        isActive: true,
        onboarding: {
          emailVerified: false,
          identityVerified: true,
          profileCompleted: true,
        },
      })

      expect(spec.isSatisfiedBy(user)).toBe(false)
    })

    it('should return false for user without identity verification', () => {
      const spec = new UserEligibleForPremiumSpec()
      const user = createMockUser({
        status: 'active',
        isActive: true,
        onboarding: {
          emailVerified: true,
          identityVerified: false,
          profileCompleted: true,
        },
      })

      expect(spec.isSatisfiedBy(user)).toBe(false)
    })

    it('should return false for user without complete profile', () => {
      const spec = new UserEligibleForPremiumSpec()
      const user = createMockUser({
        status: 'active',
        isActive: true,
        onboarding: {
          emailVerified: true,
          identityVerified: true,
          profileCompleted: false,
        },
      })

      expect(spec.isSatisfiedBy(user)).toBe(false)
    })

    it('should return true for fully eligible user', () => {
      const spec = new UserEligibleForPremiumSpec()
      const user = createMockUser({
        status: 'active',
        isActive: true,
        onboarding: {
          emailVerified: true,
          identityVerified: true,
          profileCompleted: true,
        },
      })

      expect(spec.isSatisfiedBy(user)).toBe(true)
    })
  })

  describe('custom configuration', () => {
    it('should allow users without email verification when not required', () => {
      const spec = new UserEligibleForPremiumSpec({
        requireEmailVerification: false,
      })
      const user = createMockUser({
        status: 'active',
        isActive: true,
        onboarding: {
          emailVerified: false,
          identityVerified: true,
          profileCompleted: true,
        },
      })

      expect(spec.isSatisfiedBy(user)).toBe(true)
    })

    it('should allow users without identity verification when not required', () => {
      const spec = new UserEligibleForPremiumSpec({
        requireIdentityVerification: false,
      })
      const user = createMockUser({
        status: 'active',
        isActive: true,
        onboarding: {
          emailVerified: true,
          identityVerified: false,
          profileCompleted: true,
        },
      })

      expect(spec.isSatisfiedBy(user)).toBe(true)
    })

    it('should require phone verification when configured', () => {
      const spec = new UserEligibleForPremiumSpec({
        requirePhoneVerification: true,
      })

      const userWithPhoneVerified = createMockUser({
        status: 'active',
        isActive: true,
        onboarding: {
          emailVerified: true,
          identityVerified: true,
          profileCompleted: true,
          phoneVerified: true,
        },
      })

      const userWithoutPhoneVerified = createMockUser({
        status: 'active',
        isActive: true,
        onboarding: {
          emailVerified: true,
          identityVerified: true,
          profileCompleted: true,
          phoneVerified: false,
        },
      })

      expect(spec.isSatisfiedBy(userWithPhoneVerified)).toBe(true)
      expect(spec.isSatisfiedBy(userWithoutPhoneVerified)).toBe(false)
    })
  })

  describe('role restrictions', () => {
    it('should restrict to allowed roles', () => {
      const spec = new UserEligibleForPremiumSpec({
        allowedRoles: ['student', 'sponsor'],
      })

      const student = createMockUser({
        role: 'student',
        status: 'active',
        isActive: true,
        onboarding: {
          emailVerified: true,
          identityVerified: true,
          profileCompleted: true,
        },
      })

      const university = createMockUser({
        role: 'university',
        status: 'active',
        isActive: true,
        onboarding: {
          emailVerified: true,
          identityVerified: true,
          profileCompleted: true,
        },
      })

      expect(spec.isSatisfiedBy(student)).toBe(true)
      expect(spec.isSatisfiedBy(university)).toBe(false)
    })

    it('should allow all roles when allowedRoles is not specified', () => {
      const spec = new UserEligibleForPremiumSpec()

      const admin = createMockUser({
        role: 'admin',
        status: 'active',
        isActive: true,
        onboarding: {
          emailVerified: true,
          identityVerified: true,
          profileCompleted: true,
        },
      })

      expect(spec.isSatisfiedBy(admin)).toBe(true)
    })
  })

  describe('account age requirements', () => {
    it('should reject users with accounts younger than minimum age', () => {
      const spec = new UserEligibleForPremiumSpec({
        minAccountAgeDays: 30,
      })

      // Account created 10 days ago
      const recentUser = createMockUser({
        status: 'active',
        isActive: true,
        createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
        onboarding: {
          emailVerified: true,
          identityVerified: true,
          profileCompleted: true,
        },
      })

      expect(spec.isSatisfiedBy(recentUser)).toBe(false)
    })

    it('should accept users with accounts older than minimum age', () => {
      const spec = new UserEligibleForPremiumSpec({
        minAccountAgeDays: 30,
      })

      // Account created 60 days ago
      const oldUser = createMockUser({
        status: 'active',
        isActive: true,
        createdAt: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000),
        onboarding: {
          emailVerified: true,
          identityVerified: true,
          profileCompleted: true,
        },
      })

      expect(spec.isSatisfiedBy(oldUser)).toBe(true)
    })

    it('should handle edge case at exact minimum age', () => {
      const spec = new UserEligibleForPremiumSpec({
        minAccountAgeDays: 30,
      })

      // Account created exactly 30 days ago
      const borderlineUser = createMockUser({
        status: 'active',
        isActive: true,
        createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
        onboarding: {
          emailVerified: true,
          identityVerified: true,
          profileCompleted: true,
        },
      })

      expect(spec.isSatisfiedBy(borderlineUser)).toBe(true)
    })
  })

  describe('status requirements', () => {
    const statuses: Array<'pending' | 'onboarding' | 'active' | 'suspended' | 'deactivated' | 'deleted'> = [
      'pending',
      'onboarding',
      'suspended',
      'deactivated',
      'deleted',
    ]

    it.each(statuses)('should return false for users with %s status', (status) => {
      const spec = new UserEligibleForPremiumSpec()
      const user = createMockUser({
        status,
        isActive: false,
        onboarding: {
          emailVerified: true,
          identityVerified: true,
          profileCompleted: true,
        },
      })

      expect(spec.isSatisfiedBy(user)).toBe(false)
    })
  })

  describe('composition', () => {
    it('should work with and combinator', () => {
      const premiumSpec = new UserEligibleForPremiumSpec()
      const identitySpec = new UserRequiresIdentityVerificationSpec()
      const combinedSpec = premiumSpec.and(identitySpec.not())

      const eligibleUser = createMockUser({
        status: 'active',
        isActive: true,
        onboarding: {
          emailVerified: true,
          identityVerified: true,
          profileCompleted: true,
        },
      })

      expect(combinedSpec.isSatisfiedBy(eligibleUser)).toBe(true)
    })

    it('should work with or combinator', () => {
      const strictPremiumSpec = new UserEligibleForPremiumSpec({
        minAccountAgeDays: 365,
      })
      const loosePremiumSpec = new UserEligibleForPremiumSpec({
        requireIdentityVerification: false,
        requireCompleteProfile: false,
      })
      const combinedSpec = strictPremiumSpec.or(loosePremiumSpec)

      const newUserWithEmail = createMockUser({
        status: 'active',
        isActive: true,
        createdAt: new Date(), // New account
        onboarding: {
          emailVerified: true,
          identityVerified: false,
          profileCompleted: false,
        },
      })

      expect(combinedSpec.isSatisfiedBy(newUserWithEmail)).toBe(true)
    })
  })
})

// ============================================================================
// UserActiveWithinDaysSpec Tests
// ============================================================================

describe('UserActiveWithinDaysSpec', () => {
  describe('basic activity detection', () => {
    it('should return true for user who logged in within threshold', () => {
      const spec = new UserActiveWithinDaysSpec(7)
      const user = createMockUser({
        lastLoginAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), // 3 days ago
      })

      expect(spec.isSatisfiedBy(user)).toBe(true)
    })

    it('should return false for user who logged in outside threshold', () => {
      const spec = new UserActiveWithinDaysSpec(7)
      const user = createMockUser({
        lastLoginAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000), // 14 days ago
      })

      expect(spec.isSatisfiedBy(user)).toBe(false)
    })

    it('should return true for user who logged in exactly at threshold', () => {
      const spec = new UserActiveWithinDaysSpec(7)
      const user = createMockUser({
        lastLoginAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // Exactly 7 days ago
      })

      expect(spec.isSatisfiedBy(user)).toBe(true) // >= cutoffDate
    })
  })

  describe('new user handling', () => {
    it('should return true for new user without login when includeNewUsers is true', () => {
      const spec = new UserActiveWithinDaysSpec(7, true)
      const user = createMockUser({
        lastLoginAt: undefined,
        createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), // Created 3 days ago
      })

      expect(spec.isSatisfiedBy(user)).toBe(true)
    })

    it('should return false for new user without login when includeNewUsers is false', () => {
      const spec = new UserActiveWithinDaysSpec(7, false)
      const user = createMockUser({
        lastLoginAt: undefined,
        createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
      })

      expect(spec.isSatisfiedBy(user)).toBe(false)
    })

    it('should return false for old user who never logged in when includeNewUsers is true', () => {
      const spec = new UserActiveWithinDaysSpec(7, true)
      const user = createMockUser({
        lastLoginAt: undefined,
        createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // Created 30 days ago
      })

      expect(spec.isSatisfiedBy(user)).toBe(false)
    })
  })

  describe('custom reference date', () => {
    it('should use custom reference date for calculation', () => {
      const referenceDate = new Date('2024-06-01')
      const spec = new UserActiveWithinDaysSpec(7, true, referenceDate)

      const userActiveBeforeRef = createMockUser({
        lastLoginAt: new Date('2024-05-26'), // 6 days before reference
      })

      const userInactiveBeforeRef = createMockUser({
        lastLoginAt: new Date('2024-05-20'), // 12 days before reference
      })

      expect(spec.isSatisfiedBy(userActiveBeforeRef)).toBe(true)
      expect(spec.isSatisfiedBy(userInactiveBeforeRef)).toBe(false)
    })
  })

  describe('edge cases', () => {
    it('should throw error for negative days', () => {
      expect(() => new UserActiveWithinDaysSpec(-1)).toThrow('Days must be a non-negative number')
    })

    it('should handle zero days threshold', () => {
      const spec = new UserActiveWithinDaysSpec(0)
      const user = createMockUser({
        lastLoginAt: new Date(), // Just logged in
      })

      expect(spec.isSatisfiedBy(user)).toBe(true)
    })

    it('should return cutoff date from getCutoffDate', () => {
      const referenceDate = new Date('2024-06-01T00:00:00.000Z')
      const spec = new UserActiveWithinDaysSpec(7, true, referenceDate)
      const cutoff = spec.getCutoffDate()

      expect(cutoff).toEqual(new Date('2024-05-25T00:00:00.000Z'))
    })
  })

  describe('convenience specifications', () => {
    describe('UserActiveLastWeekSpec', () => {
      it('should match users active in last 7 days', () => {
        const spec = new UserActiveLastWeekSpec()
        const activeUser = createMockUser({
          lastLoginAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
        })
        const inactiveUser = createMockUser({
          lastLoginAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
        })

        expect(spec.isSatisfiedBy(activeUser)).toBe(true)
        expect(spec.isSatisfiedBy(inactiveUser)).toBe(false)
      })
    })

    describe('UserActiveLastMonthSpec', () => {
      it('should match users active in last 30 days', () => {
        const spec = new UserActiveLastMonthSpec()
        const activeUser = createMockUser({
          lastLoginAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000),
        })
        const inactiveUser = createMockUser({
          lastLoginAt: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000),
        })

        expect(spec.isSatisfiedBy(activeUser)).toBe(true)
        expect(spec.isSatisfiedBy(inactiveUser)).toBe(false)
      })
    })

    describe('UserActiveLastQuarterSpec', () => {
      it('should match users active in last 90 days', () => {
        const spec = new UserActiveLastQuarterSpec()
        const activeUser = createMockUser({
          lastLoginAt: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000),
        })
        const inactiveUser = createMockUser({
          lastLoginAt: new Date(Date.now() - 120 * 24 * 60 * 60 * 1000),
        })

        expect(spec.isSatisfiedBy(activeUser)).toBe(true)
        expect(spec.isSatisfiedBy(inactiveUser)).toBe(false)
      })
    })
  })

  describe('UserInactiveForDaysSpec', () => {
    it('should match users inactive for specified days', () => {
      const spec = new UserInactiveForDaysSpec(30)
      const inactiveUser = createMockUser({
        lastLoginAt: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000), // 45 days ago
      })
      const activeUser = createMockUser({
        lastLoginAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000), // 15 days ago
      })

      expect(spec.isSatisfiedBy(inactiveUser)).toBe(true)
      expect(spec.isSatisfiedBy(activeUser)).toBe(false)
    })

    it('should exclude new users by default', () => {
      const spec = new UserInactiveForDaysSpec(30, true)
      const newUser = createMockUser({
        lastLoginAt: undefined,
        createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
      })

      expect(spec.isSatisfiedBy(newUser)).toBe(true) // New users are "inactive" when excludeNewUsers=true
    })

    it('should include new users when configured', () => {
      const spec = new UserInactiveForDaysSpec(30, false)
      const newUser = createMockUser({
        lastLoginAt: undefined,
        createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
      })

      expect(spec.isSatisfiedBy(newUser)).toBe(false) // New users considered "active"
    })
  })

  describe('composition', () => {
    it('should work with and combinator', () => {
      const activeSpec = new UserActiveWithinDaysSpec(30)
      const eligibleSpec = new UserEligibleForPremiumSpec({
        requireIdentityVerification: false,
        requireCompleteProfile: false,
      })
      const combinedSpec = activeSpec.and(eligibleSpec)

      const activeEligibleUser = createMockUser({
        status: 'active',
        isActive: true,
        lastLoginAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
        onboarding: { emailVerified: true },
      })

      expect(combinedSpec.isSatisfiedBy(activeEligibleUser)).toBe(true)
    })

    it('should work with not combinator', () => {
      const activeSpec = new UserActiveWithinDaysSpec(30)
      const inactiveSpec = activeSpec.not()

      const inactiveUser = createMockUser({
        lastLoginAt: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000),
      })

      expect(inactiveSpec.isSatisfiedBy(inactiveUser)).toBe(true)
    })
  })
})

// ============================================================================
// UserWithCompleteProfileSpec Tests
// ============================================================================

describe('UserWithCompleteProfileSpec', () => {
  describe('default configuration', () => {
    it('should return true for user with first and last name', () => {
      const spec = new UserWithCompleteProfileSpec()
      const user = createMockUser({
        role: 'admin', // Admin doesn't need role-specific data
        profile: {
          firstName: 'John',
          lastName: 'Doe',
        },
      })

      expect(spec.isSatisfiedBy(user)).toBe(true)
    })

    it('should return false for user without first name', () => {
      const spec = new UserWithCompleteProfileSpec()
      const user = createMockUser({
        role: 'admin',
        profile: {
          firstName: undefined,
          lastName: 'Doe',
        },
      })

      expect(spec.isSatisfiedBy(user)).toBe(false)
    })

    it('should return false for user without last name', () => {
      const spec = new UserWithCompleteProfileSpec()
      const user = createMockUser({
        role: 'admin',
        profile: {
          firstName: 'John',
          lastName: undefined,
        },
      })

      expect(spec.isSatisfiedBy(user)).toBe(false)
    })

    it('should return false for user with empty first name', () => {
      const spec = new UserWithCompleteProfileSpec()
      const user = createMockUser({
        role: 'admin',
        profile: {
          firstName: '   ',
          lastName: 'Doe',
        },
      })

      expect(spec.isSatisfiedBy(user)).toBe(false)
    })

    it('should return false for user with empty last name', () => {
      const spec = new UserWithCompleteProfileSpec()
      const user = createMockUser({
        role: 'admin',
        profile: {
          firstName: 'John',
          lastName: '   ',
        },
      })

      expect(spec.isSatisfiedBy(user)).toBe(false)
    })
  })

  describe('role-specific data requirements', () => {
    describe('student role', () => {
      it('should return true for student with complete role data', () => {
        const spec = new UserWithCompleteProfileSpec()
        const user = createMockUser({
          role: 'student',
          profile: {
            firstName: 'John',
            lastName: 'Doe',
          },
          studentData: {
            universityTarget: 'MIT',
            programOfStudy: 'Computer Science',
          },
        })

        expect(spec.isSatisfiedBy(user)).toBe(true)
      })

      it('should return false for student without university target', () => {
        const spec = new UserWithCompleteProfileSpec()
        const user = createMockUser({
          role: 'student',
          profile: {
            firstName: 'John',
            lastName: 'Doe',
          },
          studentData: {
            universityTarget: undefined,
            programOfStudy: 'Computer Science',
          },
        })

        expect(spec.isSatisfiedBy(user)).toBe(false)
      })

      it('should return false for student without program of study', () => {
        const spec = new UserWithCompleteProfileSpec()
        const user = createMockUser({
          role: 'student',
          profile: {
            firstName: 'John',
            lastName: 'Doe',
          },
          studentData: {
            universityTarget: 'MIT',
            programOfStudy: undefined,
          },
        })

        expect(spec.isSatisfiedBy(user)).toBe(false)
      })
    })

    describe('sponsor role', () => {
      it('should return true for sponsor with complete role data', () => {
        const spec = new UserWithCompleteProfileSpec()
        const user = createMockUser({
          role: 'sponsor',
          profile: {
            firstName: 'Jane',
            lastName: 'Doe',
          },
          sponsorData: {
            relationshipToStudent: 'parent',
            kycStatus: 'verified',
          },
        })

        expect(spec.isSatisfiedBy(user)).toBe(true)
      })

      it('should return false for sponsor with pending KYC', () => {
        const spec = new UserWithCompleteProfileSpec()
        const user = createMockUser({
          role: 'sponsor',
          profile: {
            firstName: 'Jane',
            lastName: 'Doe',
          },
          sponsorData: {
            relationshipToStudent: 'parent',
            kycStatus: 'pending',
          },
        })

        expect(spec.isSatisfiedBy(user)).toBe(false)
      })

      it('should return false for sponsor without relationship', () => {
        const spec = new UserWithCompleteProfileSpec()
        const user = createMockUser({
          role: 'sponsor',
          profile: {
            firstName: 'Jane',
            lastName: 'Doe',
          },
          sponsorData: {
            relationshipToStudent: undefined,
            kycStatus: 'verified',
          },
        })

        expect(spec.isSatisfiedBy(user)).toBe(false)
      })
    })

    describe('university role', () => {
      it('should return true for university with institution name', () => {
        const spec = new UserWithCompleteProfileSpec()
        const user = createMockUser({
          role: 'university',
          profile: {
            firstName: 'Admin',
            lastName: 'User',
          },
          universityData: {
            institutionName: 'MIT',
          },
        })

        expect(spec.isSatisfiedBy(user)).toBe(true)
      })

      it('should return false for university without institution name', () => {
        const spec = new UserWithCompleteProfileSpec()
        const user = createMockUser({
          role: 'university',
          profile: {
            firstName: 'Admin',
            lastName: 'User',
          },
          universityData: {
            institutionName: undefined,
          },
        })

        expect(spec.isSatisfiedBy(user)).toBe(false)
      })
    })

    describe('admin role', () => {
      it('should return true for admin with just name', () => {
        const spec = new UserWithCompleteProfileSpec()
        const user = createMockUser({
          role: 'admin',
          profile: {
            firstName: 'Admin',
            lastName: 'User',
          },
        })

        expect(spec.isSatisfiedBy(user)).toBe(true)
      })
    })
  })

  describe('custom configuration', () => {
    it('should require date of birth when configured', () => {
      const spec = new UserWithCompleteProfileSpec({
        requireDateOfBirth: true,
      })

      const userWithDob = createMockUser({
        role: 'admin',
        profile: {
          firstName: 'John',
          lastName: 'Doe',
          dateOfBirth: new Date('1990-01-01'),
        },
      })

      const userWithoutDob = createMockUser({
        role: 'admin',
        profile: {
          firstName: 'John',
          lastName: 'Doe',
          dateOfBirth: undefined,
        },
      })

      expect(spec.isSatisfiedBy(userWithDob)).toBe(true)
      expect(spec.isSatisfiedBy(userWithoutDob)).toBe(false)
    })

    it('should require nationality when configured', () => {
      const spec = new UserWithCompleteProfileSpec({
        requireNationality: true,
      })

      const userWithNationality = createMockUser({
        role: 'admin',
        profile: {
          firstName: 'John',
          lastName: 'Doe',
          nationality: 'Nigerian',
        },
      })

      const userWithoutNationality = createMockUser({
        role: 'admin',
        profile: {
          firstName: 'John',
          lastName: 'Doe',
          nationality: undefined,
        },
      })

      expect(spec.isSatisfiedBy(userWithNationality)).toBe(true)
      expect(spec.isSatisfiedBy(userWithoutNationality)).toBe(false)
    })

    it('should require phone when configured', () => {
      const spec = new UserWithCompleteProfileSpec({
        requirePhone: true,
      })

      const userWithPhone = createMockUser({
        role: 'admin',
        phone: '+2341234567890',
        profile: {
          firstName: 'John',
          lastName: 'Doe',
        },
      })

      const userWithoutPhone = createMockUser({
        role: 'admin',
        phone: undefined,
        profile: {
          firstName: 'John',
          lastName: 'Doe',
        },
      })

      expect(spec.isSatisfiedBy(userWithPhone)).toBe(true)
      expect(spec.isSatisfiedBy(userWithoutPhone)).toBe(false)
    })

    it('should require avatar when configured', () => {
      const spec = new UserWithCompleteProfileSpec({
        requireAvatar: true,
      })

      const userWithAvatar = createMockUser({
        role: 'admin',
        profile: {
          firstName: 'John',
          lastName: 'Doe',
          avatar: 'https://example.com/avatar.jpg',
        },
      })

      const userWithoutAvatar = createMockUser({
        role: 'admin',
        profile: {
          firstName: 'John',
          lastName: 'Doe',
          avatar: undefined,
        },
      })

      expect(spec.isSatisfiedBy(userWithAvatar)).toBe(true)
      expect(spec.isSatisfiedBy(userWithoutAvatar)).toBe(false)
    })

    it('should skip role-specific data when not required', () => {
      const spec = new UserWithCompleteProfileSpec({
        requireRoleSpecificData: false,
      })

      const student = createMockUser({
        role: 'student',
        profile: {
          firstName: 'John',
          lastName: 'Doe',
        },
        studentData: undefined,
      })

      expect(spec.isSatisfiedBy(student)).toBe(true)
    })

    it('should require address when configured', () => {
      const spec = new UserWithCompleteProfileSpec({
        requireAddress: true,
      })

      const userWithCompleteAddress = createMockUser({
        role: 'admin',
        profile: {
          firstName: 'John',
          lastName: 'Doe',
          address: {
            street: '123 Main St',
            city: 'Lagos',
            country: 'Nigeria',
          },
        },
      })

      const userWithIncompleteAddress = createMockUser({
        role: 'admin',
        profile: {
          firstName: 'John',
          lastName: 'Doe',
          address: {
            street: '123 Main St',
            city: undefined,
            country: 'Nigeria',
          },
        },
      })

      const userWithoutAddress = createMockUser({
        role: 'admin',
        profile: {
          firstName: 'John',
          lastName: 'Doe',
          address: undefined,
        },
      })

      expect(spec.isSatisfiedBy(userWithCompleteAddress)).toBe(true)
      expect(spec.isSatisfiedBy(userWithIncompleteAddress)).toBe(false)
      expect(spec.isSatisfiedBy(userWithoutAddress)).toBe(false)
    })
  })

  describe('convenience specifications', () => {
    describe('UserWithBasicProfileSpec', () => {
      it('should only require name, not role-specific data', () => {
        const spec = new UserWithBasicProfileSpec()
        const student = createMockUser({
          role: 'student',
          profile: {
            firstName: 'John',
            lastName: 'Doe',
          },
          studentData: undefined, // No role-specific data
        })

        expect(spec.isSatisfiedBy(student)).toBe(true)
      })
    })

    describe('UserWithFullProfileSpec', () => {
      it('should require all profile fields', () => {
        const spec = new UserWithFullProfileSpec()

        const completeUser = createMockUser({
          role: 'admin',
          phone: '+2341234567890',
          profile: {
            firstName: 'John',
            lastName: 'Doe',
            dateOfBirth: new Date('1990-01-01'),
            nationality: 'Nigerian',
          },
        })

        const incompleteUser = createMockUser({
          role: 'admin',
          phone: undefined,
          profile: {
            firstName: 'John',
            lastName: 'Doe',
          },
        })

        expect(spec.isSatisfiedBy(completeUser)).toBe(true)
        expect(spec.isSatisfiedBy(incompleteUser)).toBe(false)
      })
    })
  })

  describe('UserWithIncompleteProfileSpec', () => {
    it('should return true for users with incomplete profile', () => {
      const spec = new UserWithIncompleteProfileSpec()
      const user = createMockUser({
        role: 'student',
        profile: {
          firstName: 'John',
          lastName: undefined,
        },
      })

      expect(spec.isSatisfiedBy(user)).toBe(true)
    })

    it('should return false for users with complete profile', () => {
      const spec = new UserWithIncompleteProfileSpec()
      const user = createMockUser({
        role: 'admin',
        profile: {
          firstName: 'John',
          lastName: 'Doe',
        },
      })

      expect(spec.isSatisfiedBy(user)).toBe(false)
    })

    it('should return false for deleted users', () => {
      const spec = new UserWithIncompleteProfileSpec()
      const user = createMockUser({
        status: 'deleted',
        profile: {
          firstName: undefined,
          lastName: undefined,
        },
      })

      expect(spec.isSatisfiedBy(user)).toBe(false)
    })
  })

  describe('composition', () => {
    it('should work with and combinator', () => {
      const profileSpec = new UserWithCompleteProfileSpec()
      const activeSpec = new UserActiveWithinDaysSpec(30)
      const combinedSpec = profileSpec.and(activeSpec)

      const completeActiveUser = createMockUser({
        role: 'admin',
        lastLoginAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
        profile: {
          firstName: 'John',
          lastName: 'Doe',
        },
      })

      expect(combinedSpec.isSatisfiedBy(completeActiveUser)).toBe(true)
    })

    it('should work with or combinator', () => {
      const basicSpec = new UserWithBasicProfileSpec()
      const fullSpec = new UserWithFullProfileSpec()
      const combinedSpec = basicSpec.or(fullSpec)

      const basicUser = createMockUser({
        role: 'admin',
        profile: {
          firstName: 'John',
          lastName: 'Doe',
        },
      })

      expect(combinedSpec.isSatisfiedBy(basicUser)).toBe(true)
    })

    it('should work with not combinator', () => {
      const completeSpec = new UserWithCompleteProfileSpec()
      const incompleteSpec = completeSpec.not()

      const incompleteUser = createMockUser({
        role: 'admin',
        profile: {
          firstName: undefined,
          lastName: 'Doe',
        },
      })

      expect(incompleteSpec.isSatisfiedBy(incompleteUser)).toBe(true)
    })
  })
})

// ============================================================================
// Complex Composition Tests
// ============================================================================

describe('Specification Composition', () => {
  describe('complex business rules', () => {
    it('should identify users needing attention: inactive OR incomplete profile', () => {
      const inactiveSpec = new UserInactiveForDaysSpec(30)
      const incompleteSpec = new UserWithIncompleteProfileSpec()
      const needsAttentionSpec = inactiveSpec.or(incompleteSpec)

      const inactiveUser = createMockUser({
        role: 'admin',
        lastLoginAt: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000),
        profile: {
          firstName: 'John',
          lastName: 'Doe',
        },
      })

      const incompleteUser = createMockUser({
        role: 'admin',
        lastLoginAt: new Date(),
        profile: {
          firstName: undefined,
          lastName: 'Doe',
        },
      })

      const healthyUser = createMockUser({
        role: 'admin',
        lastLoginAt: new Date(),
        profile: {
          firstName: 'John',
          lastName: 'Doe',
        },
      })

      expect(needsAttentionSpec.isSatisfiedBy(inactiveUser)).toBe(true)
      expect(needsAttentionSpec.isSatisfiedBy(incompleteUser)).toBe(true)
      expect(needsAttentionSpec.isSatisfiedBy(healthyUser)).toBe(false)
    })

    it('should identify premium-ready users: eligible AND complete profile AND recently active', () => {
      const eligibleSpec = new UserEligibleForPremiumSpec({
        requireIdentityVerification: false,
        requireCompleteProfile: false,
      })
      const completeSpec = new UserWithCompleteProfileSpec({ requireRoleSpecificData: false })
      const activeSpec = new UserActiveWithinDaysSpec(7)

      const premiumReadySpec = eligibleSpec.and(completeSpec).and(activeSpec)

      const premiumReadyUser = createMockUser({
        role: 'admin',
        status: 'active',
        isActive: true,
        lastLoginAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        onboarding: { emailVerified: true },
        profile: {
          firstName: 'John',
          lastName: 'Doe',
        },
      })

      const notRecentlyActiveUser = createMockUser({
        role: 'admin',
        status: 'active',
        isActive: true,
        lastLoginAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
        onboarding: { emailVerified: true },
        profile: {
          firstName: 'John',
          lastName: 'Doe',
        },
      })

      expect(premiumReadySpec.isSatisfiedBy(premiumReadyUser)).toBe(true)
      expect(premiumReadySpec.isSatisfiedBy(notRecentlyActiveUser)).toBe(false)
    })

    it('should identify users NOT eligible but needing verification', () => {
      const eligibleSpec = new UserEligibleForPremiumSpec()
      const verificationSpec = new UserRequiresIdentityVerificationSpec()

      // Users who are NOT premium eligible but DO need verification
      const notEligibleNeedsVerificationSpec = eligibleSpec.not().and(verificationSpec)

      const userNeedsVerification = createMockUser({
        status: 'active',
        isActive: true,
        onboarding: {
          emailVerified: true,
          identityVerified: false,
          profileCompleted: true,
        },
      })

      expect(notEligibleNeedsVerificationSpec.isSatisfiedBy(userNeedsVerification)).toBe(true)
    })
  })

  describe('De Morgan laws verification', () => {
    it('should verify NOT (A AND B) equals (NOT A) OR (NOT B)', () => {
      const specA = new UserActiveWithinDaysSpec(30)
      const specB = new UserWithBasicProfileSpec()

      const notAandB = specA.and(specB).not()
      const notAorNotB = specA.not().or(specB.not())

      // Test with various users
      const testCases = [
        createMockUser({
          lastLoginAt: new Date(),
          profile: { firstName: 'John', lastName: 'Doe' },
        }),
        createMockUser({
          lastLoginAt: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000),
          profile: { firstName: 'John', lastName: 'Doe' },
        }),
        createMockUser({
          lastLoginAt: new Date(),
          profile: { firstName: undefined, lastName: 'Doe' },
        }),
        createMockUser({
          lastLoginAt: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000),
          profile: { firstName: undefined, lastName: undefined },
        }),
      ]

      testCases.forEach((user) => {
        expect(notAandB.isSatisfiedBy(user)).toBe(notAorNotB.isSatisfiedBy(user))
      })
    })

    it('should verify NOT (A OR B) equals (NOT A) AND (NOT B)', () => {
      const specA = new UserActiveWithinDaysSpec(30)
      const specB = new UserWithBasicProfileSpec()

      const notAorB = specA.or(specB).not()
      const notAandNotB = specA.not().and(specB.not())

      const testCases = [
        createMockUser({
          lastLoginAt: new Date(),
          profile: { firstName: 'John', lastName: 'Doe' },
        }),
        createMockUser({
          lastLoginAt: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000),
          profile: { firstName: 'John', lastName: 'Doe' },
        }),
        createMockUser({
          lastLoginAt: new Date(),
          profile: { firstName: undefined, lastName: 'Doe' },
        }),
        createMockUser({
          lastLoginAt: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000),
          profile: { firstName: undefined, lastName: undefined },
        }),
      ]

      testCases.forEach((user) => {
        expect(notAorB.isSatisfiedBy(user)).toBe(notAandNotB.isSatisfiedBy(user))
      })
    })
  })
})
