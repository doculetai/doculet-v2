/**
 * UserRole Value Object Tests
 *
 * Comprehensive tests for the UserRole value object ensuring:
 * - Factory methods work correctly
 * - Validation logic rejects invalid roles
 * - Role metadata is correct
 * - Permissions are correctly associated
 * - Value object equality works correctly
 * - Immutability is preserved
 */

import { describe, it, expect } from 'vitest'
import { UserRole, USER_ROLES } from '../user-role'
import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

describe('UserRole', () => {
  describe('create factory method', () => {
    it('should create a valid student role', () => {
      const result = UserRole.create('student')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const role = result.value
        expect(role.value).toBe('student')
        expect(role.label).toBe('Student')
        expect(role.dashboardPath).toBe('/student')
      }
    })

    it('should create a valid sponsor role', () => {
      const result = UserRole.create('sponsor')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const role = result.value
        expect(role.value).toBe('sponsor')
        expect(role.label).toBe('Sponsor')
        expect(role.dashboardPath).toBe('/sponsor')
      }
    })

    it('should create a valid university role', () => {
      const result = UserRole.create('university')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const role = result.value
        expect(role.value).toBe('university')
        expect(role.label).toBe('University')
        expect(role.dashboardPath).toBe('/university')
      }
    })

    it('should create a valid admin role', () => {
      const result = UserRole.create('admin')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const role = result.value
        expect(role.value).toBe('admin')
        expect(role.label).toBe('Administrator')
        expect(role.dashboardPath).toBe('/admin')
      }
    })

    it('should reject invalid role', () => {
      const result = UserRole.create('invalid' as any)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error).toBeInstanceOf(ValidationError)
        expect(result.error.code).toBe('VALIDATION_ERROR')
        expect(result.error.field).toBe('role')
      }
    })

    it('should reject empty string', () => {
      const result = UserRole.create('' as any)

      expect(Result.isErr(result)).toBe(true)
    })

    it('should reject null', () => {
      const result = UserRole.create(null as any)

      expect(Result.isErr(result)).toBe(true)
    })
  })

  describe('permissions', () => {
    it('should return correct permissions for student', () => {
      const result = UserRole.create('student')
      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const role = result.value
        expect(role.permissions).toContain('documents:upload')
        expect(role.permissions).toContain('verification:request')
        expect(role.permissions).toContain('profile:edit:own')
        expect(role.permissions).not.toContain('users:view:all')
      }
    })

    it('should return correct permissions for sponsor', () => {
      const result = UserRole.create('sponsor')
      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const role = result.value
        expect(role.permissions).toContain('attestations:create')
        expect(role.permissions).toContain('students:view:sponsored')
        expect(role.permissions).toContain('profile:edit:own')
        expect(role.permissions).not.toContain('documents:upload')
      }
    })

    it('should return correct permissions for university', () => {
      const result = UserRole.create('university')
      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const role = result.value
        expect(role.permissions).toContain('verification:view:shared')
        expect(role.permissions).toContain('certificates:verify')
        expect(role.permissions).toContain('api:access')
        expect(role.permissions).not.toContain('documents:upload')
      }
    })

    it('should return correct permissions for admin', () => {
      const result = UserRole.create('admin')
      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const role = result.value
        expect(role.permissions).toContain('users:view:all')
        expect(role.permissions).toContain('users:edit:all')
        expect(role.permissions).toContain('fraud:review')
        expect(role.permissions).toContain('settings:manage')
      }
    })

    it('should check if role has specific permission', () => {
      const result = UserRole.create('student')
      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const role = result.value
        expect(role.hasPermission('documents:upload')).toBe(true)
        expect(role.hasPermission('users:view:all')).toBe(false)
      }
    })
  })

  describe('equality', () => {
    it('should be equal to another role with same value', () => {
      const role1 = UserRole.create('student')
      const role2 = UserRole.create('student')

      expect(Result.isOk(role1)).toBe(true)
      expect(Result.isOk(role2)).toBe(true)
      if (Result.isOk(role1) && Result.isOk(role2)) {
        expect(role1.value.equals(role2.value)).toBe(true)
      }
    })

    it('should not be equal to role with different value', () => {
      const role1 = UserRole.create('student')
      const role2 = UserRole.create('sponsor')

      expect(Result.isOk(role1)).toBe(true)
      expect(Result.isOk(role2)).toBe(true)
      if (Result.isOk(role1) && Result.isOk(role2)) {
        expect(role1.value.equals(role2.value)).toBe(false)
      }
    })
  })

  describe('metadata', () => {
    it('should return correct label for all roles', () => {
      for (const roleValue of USER_ROLES) {
        const result = UserRole.create(roleValue)
        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.label).toBeTruthy()
          expect(typeof result.value.label).toBe('string')
        }
      }
    })

    it('should return correct description for all roles', () => {
      for (const roleValue of USER_ROLES) {
        const result = UserRole.create(roleValue)
        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.description).toBeTruthy()
          expect(typeof result.value.description).toBe('string')
        }
      }
    })

    it('should return correct dashboard path for all roles', () => {
      for (const roleValue of USER_ROLES) {
        const result = UserRole.create(roleValue)
        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.dashboardPath).toBeTruthy()
          expect(result.value.dashboardPath).toMatch(/^\//)
        }
      }
    })
  })

  describe('isStudent, isSponsor, isUniversity, isAdmin', () => {
    it('should correctly identify student role', () => {
      const result = UserRole.create('student')
      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.isStudent()).toBe(true)
        expect(result.value.isSponsor()).toBe(false)
        expect(result.value.isUniversity()).toBe(false)
        expect(result.value.isAdmin()).toBe(false)
      }
    })

    it('should correctly identify sponsor role', () => {
      const result = UserRole.create('sponsor')
      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.isStudent()).toBe(false)
        expect(result.value.isSponsor()).toBe(true)
        expect(result.value.isUniversity()).toBe(false)
        expect(result.value.isAdmin()).toBe(false)
      }
    })

    it('should correctly identify university role', () => {
      const result = UserRole.create('university')
      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.isStudent()).toBe(false)
        expect(result.value.isSponsor()).toBe(false)
        expect(result.value.isUniversity()).toBe(true)
        expect(result.value.isAdmin()).toBe(false)
      }
    })

    it('should correctly identify admin role', () => {
      const result = UserRole.create('admin')
      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.isStudent()).toBe(false)
        expect(result.value.isSponsor()).toBe(false)
        expect(result.value.isUniversity()).toBe(false)
        expect(result.value.isAdmin()).toBe(true)
      }
    })
  })
})

