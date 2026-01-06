/**
 * User Test Fixtures
 *
 * Provides test data factories for users across all roles and states.
 * Used in unit tests, integration tests, and E2E test setup.
 */

import { generateTestId, generateTestEmail } from '@/test'

export type UserRole = 'student' | 'sponsor' | 'university' | 'admin'
export type UserStatus = 'pending' | 'onboarding' | 'active' | 'suspended' | 'deactivated' | 'deleted'

export interface TestUser {
  id: string
  authId: string
  email: string
  role: UserRole
  status: UserStatus
  name?: string
  phoneNumber?: string
  emailVerified: boolean
  phoneVerified: boolean
  twoFactorEnabled: boolean
  createdAt: Date
  updatedAt: Date
  profile?: Record<string, unknown>
  preferences?: Record<string, unknown>
  onboarding?: Record<string, unknown>
}

/**
 * Base user factory - creates minimal valid user
 */
function createBaseUser(overrides: Partial<TestUser> = {}): TestUser {
  const now = new Date()
  const id = overrides.id ?? generateTestId()
  
  return {
    id,
    authId: overrides.authId ?? `auth-${id}`,
    email: overrides.email ?? generateTestEmail(),
    role: overrides.role ?? 'student',
    status: overrides.status ?? 'pending',
    name: overrides.name,
    phoneNumber: overrides.phoneNumber,
    emailVerified: overrides.emailVerified ?? false,
    phoneVerified: overrides.phoneVerified ?? false,
    twoFactorEnabled: overrides.twoFactorEnabled ?? false,
    createdAt: overrides.createdAt ?? now,
    updatedAt: overrides.updatedAt ?? now,
    profile: overrides.profile,
    preferences: overrides.preferences,
    onboarding: overrides.onboarding,
  }
}

/**
 * Student user fixtures
 */
export const StudentFixtures = {
  /**
   * New student - just signed up, not verified
   */
  new: (overrides: Partial<TestUser> = {}): TestUser => {
    return createBaseUser({
      role: 'student',
      status: 'pending',
      emailVerified: false,
      ...overrides,
    })
  },

  /**
   * Active student - verified and active
   */
  active: (overrides: Partial<TestUser> = {}): TestUser => {
    return createBaseUser({
      role: 'student',
      status: 'active',
      emailVerified: true,
      phoneVerified: true,
      name: 'Test Student',
      ...overrides,
    })
  },

  /**
   * Student with 2FA enabled
   */
  with2FA: (overrides: Partial<TestUser> = {}): TestUser => {
    return createBaseUser({
      role: 'student',
      status: 'active',
      emailVerified: true,
      twoFactorEnabled: true,
      name: 'Test Student',
      ...overrides,
    })
  },

  /**
   * Student in onboarding
   */
  onboarding: (overrides: Partial<TestUser> = {}): TestUser => {
    return createBaseUser({
      role: 'student',
      status: 'onboarding',
      emailVerified: true,
      name: 'Test Student',
      ...overrides,
    })
  },

  /**
   * Suspended student
   */
  suspended: (overrides: Partial<TestUser> = {}): TestUser => {
    return createBaseUser({
      role: 'student',
      status: 'suspended',
      emailVerified: true,
      name: 'Test Student',
      ...overrides,
    })
  },
}

/**
 * Sponsor user fixtures
 */
export const SponsorFixtures = {
  /**
   * New sponsor - just signed up
   */
  new: (overrides: Partial<TestUser> = {}): TestUser => {
    return createBaseUser({
      role: 'sponsor',
      status: 'pending',
      emailVerified: false,
      ...overrides,
    })
  },

  /**
   * Active sponsor - verified and active
   */
  active: (overrides: Partial<TestUser> = {}): TestUser => {
    return createBaseUser({
      role: 'sponsor',
      status: 'active',
      emailVerified: true,
      phoneVerified: true,
      name: 'Test Sponsor',
      ...overrides,
    })
  },

  /**
   * Sponsor in onboarding
   */
  onboarding: (overrides: Partial<TestUser> = {}): TestUser => {
    return createBaseUser({
      role: 'sponsor',
      status: 'onboarding',
      emailVerified: true,
      name: 'Test Sponsor',
      ...overrides,
    })
  },
}

/**
 * University user fixtures
 */
export const UniversityFixtures = {
  /**
   * New university - just signed up
   */
  new: (overrides: Partial<TestUser> = {}): TestUser => {
    return createBaseUser({
      role: 'university',
      status: 'pending',
      emailVerified: false,
      ...overrides,
    })
  },

  /**
   * Active university - verified and active
   */
  active: (overrides: Partial<TestUser> = {}): TestUser => {
    return createBaseUser({
      role: 'university',
      status: 'active',
      emailVerified: true,
      phoneVerified: true,
      name: 'Test University Admin',
      ...overrides,
    })
  },

  /**
   * University in onboarding
   */
  onboarding: (overrides: Partial<TestUser> = {}): TestUser => {
    return createBaseUser({
      role: 'university',
      status: 'onboarding',
      emailVerified: true,
      name: 'Test University Admin',
      ...overrides,
    })
  },
}

/**
 * Admin user fixtures
 */
export const AdminFixtures = {
  /**
   * Active admin
   */
  active: (overrides: Partial<TestUser> = {}): TestUser => {
    return createBaseUser({
      role: 'admin',
      status: 'active',
      emailVerified: true,
      phoneVerified: true,
      twoFactorEnabled: true,
      name: 'Test Admin',
      ...overrides,
    })
  },
}

/**
 * Get all test users for a specific role
 */
export function getTestUsersForRole(role: UserRole): TestUser[] {
  switch (role) {
    case 'student':
      return [
        StudentFixtures.new(),
        StudentFixtures.active(),
        StudentFixtures.with2FA(),
        StudentFixtures.onboarding(),
        StudentFixtures.suspended(),
      ]
    case 'sponsor':
      return [
        SponsorFixtures.new(),
        SponsorFixtures.active(),
        SponsorFixtures.onboarding(),
      ]
    case 'university':
      return [
        UniversityFixtures.new(),
        UniversityFixtures.active(),
        UniversityFixtures.onboarding(),
      ]
    case 'admin':
      return [AdminFixtures.active()]
    default:
      return []
  }
}

/**
 * Get all test users across all roles
 */
export function getAllTestUsers(): TestUser[] {
  return [
    ...getTestUsersForRole('student'),
    ...getTestUsersForRole('sponsor'),
    ...getTestUsersForRole('university'),
    ...getTestUsersForRole('admin'),
  ]
}

