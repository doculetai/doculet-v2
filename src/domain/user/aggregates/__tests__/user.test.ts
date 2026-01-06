/**
 * User Aggregate Root Tests
 *
 * Comprehensive tests for the User aggregate ensuring:
 * - Factory methods work correctly
 * - Domain events are raised correctly
 * - Business logic methods work as expected
 * - Invariants are enforced
 * - DDD patterns are properly implemented
 */

import { describe, it, expect, beforeEach } from 'vitest'
import { User } from '../user'
import { UserId } from '../../value-objects/user-id'
import { Email } from '../../value-objects/email'
import { UserRole } from '../../value-objects/user-role'
import { ProfileStatus } from '../../value-objects/profile-status'
import { Result } from '@/domain/shared/types'
import { UserRegisteredEvent, UserEmailVerifiedEvent, UserProfileUpdatedEvent } from '../../events'

describe('User', () => {
  let validEmail: Email
  let validRole: UserRole
  let validUserId: UserId

  beforeEach(() => {
    validEmail = Email.create('test@example.com').value
    validRole = UserRole.create('student').value
    validUserId = UserId.generate()
  })

  describe('register factory method', () => {
    it('should create a new user with required fields', () => {
      const result = User.register({
        email: validEmail,
        role: validRole,
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const user = result.value
        expect(user.email.equals(validEmail)).toBe(true)
        expect(user.role.equals(validRole)).toBe(true)
        expect(user.status.value).toBe('pending')
        expect(user.onboarding.emailVerified).toBe(false)
        expect(user.onboarding.profileCompleted).toBe(false)
      }
    })

    it('should create user with custom ID', () => {
      const customId = UserId.generate()
      const result = User.register({
        id: customId,
        email: validEmail,
        role: validRole,
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.id.equals(customId)).toBe(true)
      }
    })

    it('should create user with referral code', () => {
      const result = User.register({
        email: validEmail,
        role: validRole,
        referralCode: 'REF123',
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.studentData?.referralCode).toBe('REF123')
      }
    })

    it('should raise UserRegisteredEvent on creation', () => {
      const result = User.register({
        email: validEmail,
        role: validRole,
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const events = result.value.domainEvents
        expect(events).toHaveLength(1)
        expect(events[0]).toBeInstanceOf(UserRegisteredEvent)
      }
    })
  })

  describe('verifyEmail', () => {
    it('should verify email and update onboarding', () => {
      const user = User.register({ email: validEmail, role: validRole }).value
      user.clearDomainEvents()

      user.verifyEmail()

      expect(user.onboarding.emailVerified).toBe(true)
      const events = user.domainEvents
      expect(events).toHaveLength(1)
      expect(events[0]).toBeInstanceOf(UserEmailVerifiedEvent)
    })

    it('should not raise event if email already verified', () => {
      const user = User.register({ email: validEmail, role: validRole }).value
      user.verifyEmail()
      user.clearDomainEvents()

      user.verifyEmail()

      expect(user.domainEvents).toHaveLength(0)
    })
  })

  describe('updateProfile', () => {
    it('should update profile fields', () => {
      const user = User.register({ email: validEmail, role: validRole }).value
      // Must verify email first to be in onboarding status (allows profile updates)
      user.verifyEmail()
      user.clearDomainEvents()

      const profileUpdate = {
        firstName: 'John',
        lastName: 'Doe',
        dateOfBirth: new Date('1990-01-01'),
      }

      user.updateProfile(profileUpdate)

      expect(user.profile.firstName).toBe('John')
      expect(user.profile.lastName).toBe('Doe')
      expect(user.profile.dateOfBirth).toEqual(new Date('1990-01-01'))

      const events = user.domainEvents
      expect(events).toHaveLength(1)
      expect(events[0]).toBeInstanceOf(UserProfileUpdatedEvent)
    })

    it('should mark profile as completed when required fields are present', () => {
      const user = User.register({ email: validEmail, role: validRole }).value
      // Must verify email first to be in onboarding status
      user.verifyEmail()
      expect(user.onboarding.profileCompleted).toBe(false)

      user.updateProfile({
        firstName: 'John',
        lastName: 'Doe',
        dateOfBirth: new Date('1990-01-01'),
      })

      expect(user.onboarding.profileCompleted).toBe(true)
    })
  })

  describe('changeRole', () => {
    it('should change user role', () => {
      const user = User.register({ email: validEmail, role: validRole }).value
      const newRole = UserRole.create('sponsor').value
      user.clearDomainEvents()

      user.changeRole(newRole)

      expect(user.role.equals(newRole)).toBe(true)
      const events = user.domainEvents
      expect(events).toHaveLength(1)
      expect(events[0].eventType).toContain('role_changed')
    })

    it('should not allow changing to same role', () => {
      const user = User.register({ email: validEmail, role: validRole }).value
      user.clearDomainEvents()

      user.changeRole(validRole)

      expect(user.domainEvents).toHaveLength(0)
    })
  })

  // Note: suspend/reactivate/2FA tests require user to be in 'active' status
  // which requires completing full onboarding flow:
  // 1. verifyEmail() - moves to 'onboarding' status
  // 2. updateProfile() - completes profile
  // 3. updateStudentData() - completes role-specific requirements (for students)
  // After all steps, status automatically transitions to 'active'

  describe('suspend (requires active user)', () => {
    it('should suspend an active user with reason', () => {
      const user = User.register({ email: validEmail, role: validRole }).value
      // Complete full onboarding to reach 'active' status
      user.verifyEmail()
      user.updateProfile({ firstName: 'Test', lastName: 'User', dateOfBirth: new Date('1990-01-01') })
      // For student role, must complete student-specific data
      user.updateStudentData({ universityTarget: 'MIT', programOfStudy: 'Computer Science' })

      expect(user.status.value).toBe('active') // Verify we're active before suspension
      user.clearDomainEvents()

      const reason = 'Violation of terms'
      user.suspend('admin-user-id', reason)

      expect(user.status.value).toBe('suspended')

      const events = user.domainEvents
      expect(events.length).toBeGreaterThan(0)
    })
  })

  describe('reactivate (requires suspended user)', () => {
    it('should reactivate suspended user', () => {
      const user = User.register({ email: validEmail, role: validRole }).value
      // Complete full onboarding to reach 'active' status
      user.verifyEmail()
      user.updateProfile({ firstName: 'Test', lastName: 'User', dateOfBirth: new Date('1990-01-01') })
      user.updateStudentData({ universityTarget: 'MIT', programOfStudy: 'Computer Science' })
      user.suspend('admin-user-id', 'Test suspension')
      user.clearDomainEvents()

      user.reactivate('admin-user-id')

      expect(user.status.value).toBe('active')

      const events = user.domainEvents
      expect(events.length).toBeGreaterThan(0)
    })
  })

  describe('updatePreferences 2FA (requires active user)', () => {
    it('should enable 2FA for active user', () => {
      const user = User.register({ email: validEmail, role: validRole }).value
      // Complete full onboarding to reach 'active' status
      user.verifyEmail()
      user.updateProfile({ firstName: 'Test', lastName: 'User', dateOfBirth: new Date('1990-01-01') })
      user.updateStudentData({ universityTarget: 'MIT', programOfStudy: 'Computer Science' })

      expect(user.status.value).toBe('active') // Verify we're active
      expect(user.preferences.twoFactorEnabled).toBe(false)
      user.clearDomainEvents()

      // 2FA is enabled via updatePreferences
      user.updatePreferences({ twoFactorEnabled: true, twoFactorMethod: 'totp' })

      expect(user.preferences.twoFactorEnabled).toBe(true)
      expect(user.preferences.twoFactorMethod).toBe('totp')

      const events = user.domainEvents
      expect(events.length).toBeGreaterThan(0)
    })

    it('should disable 2FA for active user', () => {
      const user = User.register({ email: validEmail, role: validRole }).value
      // Complete full onboarding to reach 'active' status
      user.verifyEmail()
      user.updateProfile({ firstName: 'Test', lastName: 'User', dateOfBirth: new Date('1990-01-01') })
      user.updateStudentData({ universityTarget: 'MIT', programOfStudy: 'Computer Science' })
      user.updatePreferences({ twoFactorEnabled: true, twoFactorMethod: 'totp' })
      user.clearDomainEvents()

      user.updatePreferences({ twoFactorEnabled: false })

      expect(user.preferences.twoFactorEnabled).toBe(false)

      const events = user.domainEvents
      expect(events.length).toBeGreaterThan(0)
    })
  })

  describe('recordLogin', () => {
    it('should update last login time', () => {
      const user = User.register({ email: validEmail, role: validRole }).value
      const beforeLogin = new Date()
      
      user.recordLogin()

      expect(user.lastLoginAt).toBeDefined()
      if (user.lastLoginAt) {
        expect(user.lastLoginAt.getTime()).toBeGreaterThanOrEqual(beforeLogin.getTime())
      }
    })
  })

  describe('reconstitute from state', () => {
    it('should reconstitute user from persisted state', () => {
      const createdUser = User.register({ email: validEmail, role: validRole }).value
      const state = createdUser.toState()

      const result = User.fromState(state)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const reconstituted = result.value
        expect(reconstituted.email.equals(validEmail)).toBe(true)
        expect(reconstituted.role.equals(validRole)).toBe(true)
        expect(reconstituted.id.equals(createdUser.id)).toBe(true)
        expect(reconstituted.version).toBe(createdUser.version)
      }
    })
  })
})

