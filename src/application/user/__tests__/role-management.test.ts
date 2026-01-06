/**
 * Role Management Command Tests
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { ChangeRoleCommand, ChangeRoleHandler } from '../commands/change-role'
import { ActivateUserCommand, ActivateUserHandler } from '../commands/activate-user'
import { DeactivateUserCommand, DeactivateUserHandler } from '../commands/deactivate-user'
import { DeleteUserCommand, DeleteUserHandler } from '../commands/delete-user'
import { Result } from '@/domain/shared/types'
import { User } from '@/domain/user/aggregates/user'
import { Email, UserRole } from '@/domain/user/value-objects'
import type { IUserRepository } from '@/domain/user/repositories'

// Helper to create a mock user in 'active' status
function createMockUser(role: 'student' | 'sponsor' | 'university' | 'admin' = 'student'): User {
  const emailResult = Email.create('test@example.com')
  const roleResult = UserRole.create(role)

  if (!Result.isOk(emailResult) || !Result.isOk(roleResult)) {
    throw new Error('Failed to create mock user')
  }

  const userResult = User.register({
    email: emailResult.value,
    role: roleResult.value,
  })

  if (!Result.isOk(userResult)) {
    throw new Error('Failed to register mock user')
  }

  const user = userResult.value

  // Complete onboarding to reach 'active' status
  // Step 1: Verify email (pending -> onboarding)
  user.verifyEmail()

  // Step 2: Update profile (marks profileCompleted = true)
  user.updateProfile({ firstName: 'Test', lastName: 'User' })

  // Step 3: Complete role-specific data
  if (role === 'student') {
    user.updateStudentData({
      universityTarget: 'Test University',
      programOfStudy: 'Computer Science',
    })
  } else if (role === 'sponsor') {
    user.updateSponsorData({
      relationshipToStudent: 'Parent',
      kycStatus: 'submitted',
    })
  } else if (role === 'university') {
    user.updateUniversityData({
      institutionName: 'Test University',
    })
  }
  // admin users don't need role-specific data

  return user
}

function createMockRepository(): IUserRepository {
  return {
    findById: vi.fn(),
    findByEmail: vi.fn(),
    findByAuthId: vi.fn(),
    findMany: vi.fn(),
    findByRole: vi.fn(),
    existsByEmail: vi.fn(),
    exists: vi.fn(),
    save: vi.fn(),
    update: vi.fn().mockResolvedValue(Result.ok(undefined)),
    delete: vi.fn(),
    hardDelete: vi.fn(),
    countByRole: vi.fn(),
    countByStatus: vi.fn(),
    getStats: vi.fn(),
    findPendingDeletion: vi.fn(),
  }
}

describe('ChangeRoleHandler', () => {
  let handler: ChangeRoleHandler
  let mockRepository: IUserRepository
  let mockUser: User

  beforeEach(() => {
    mockUser = createMockUser('student')
    mockRepository = createMockRepository()
    mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))
    handler = new ChangeRoleHandler(mockRepository)
  })

  describe('execute', () => {
    it('should successfully change user role from student to sponsor', async () => {
      const command = new ChangeRoleCommand(
        mockUser.id.value,
        'sponsor',
        'admin-123',
        'User requested role change'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      expect(mockRepository.update).toHaveBeenCalledTimes(1)
    })

    it('should reject with invalid new role', async () => {
      const command = new ChangeRoleCommand(
        mockUser.id.value,
        'invalid_role' as 'sponsor',
        'admin-123'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe('APP_VALIDATION_ERROR')
      }
    })

    it('should reject without changedBy', async () => {
      const command = new ChangeRoleCommand(
        mockUser.id.value,
        'sponsor',
        ''
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe('APP_VALIDATION_ERROR')
      }
    })

    it('should reject changing to same role', async () => {
      const command = new ChangeRoleCommand(
        mockUser.id.value,
        'student', // Same as current role
        'admin-123'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe('CONFLICT')
      }
    })
  })
})

describe('ActivateUserHandler', () => {
  let handler: ActivateUserHandler
  let mockRepository: IUserRepository
  let mockUser: User

  beforeEach(() => {
    mockUser = createMockUser('student')
    // Suspend the user first so we can reactivate
    mockUser.suspend('admin', 'Test suspension')
    mockRepository = createMockRepository()
    mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))
    handler = new ActivateUserHandler(mockRepository)
  })

  describe('execute', () => {
    it('should successfully activate a suspended user', async () => {
      const command = new ActivateUserCommand(
        mockUser.id.value,
        'admin-123',
        'Suspension lifted'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      expect(mockRepository.update).toHaveBeenCalledTimes(1)
    })

    it('should reject without activatedBy', async () => {
      const command = new ActivateUserCommand(
        mockUser.id.value,
        ''
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe('APP_VALIDATION_ERROR')
      }
    })
  })
})

describe('DeactivateUserHandler', () => {
  let handler: DeactivateUserHandler
  let mockRepository: IUserRepository
  let mockUser: User

  beforeEach(() => {
    mockUser = createMockUser('student')
    mockRepository = createMockRepository()
    mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))
    handler = new DeactivateUserHandler(mockRepository)
  })

  describe('execute', () => {
    it('should successfully deactivate a user', async () => {
      const command = new DeactivateUserCommand(
        mockUser.id.value,
        'No longer using the service',
        'not_needed'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      expect(mockRepository.update).toHaveBeenCalledTimes(1)
    })

    it('should deactivate without reason', async () => {
      const command = new DeactivateUserCommand(mockUser.id.value)

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
    })

    it('should reject with invalid feedback category', async () => {
      const command = new DeactivateUserCommand(
        mockUser.id.value,
        'Reason',
        'invalid_category'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe('APP_VALIDATION_ERROR')
      }
    })
  })
})

describe('DeleteUserHandler', () => {
  let handler: DeleteUserHandler
  let mockRepository: IUserRepository
  let mockUser: User

  beforeEach(() => {
    mockUser = createMockUser('student')
    mockRepository = createMockRepository()
    mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))
    handler = new DeleteUserHandler(mockRepository)
  })

  describe('execute', () => {
    it('should successfully delete a user with default retention', async () => {
      const command = new DeleteUserCommand(
        mockUser.id.value,
        'admin-123',
        'GDPR request'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      expect(mockRepository.update).toHaveBeenCalledTimes(1)
    })

    it('should delete with custom retention period', async () => {
      const command = new DeleteUserCommand(
        mockUser.id.value,
        'admin-123',
        'Immediate removal requested',
        0 // No retention
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
    })

    it('should reject without deletedBy', async () => {
      const command = new DeleteUserCommand(
        mockUser.id.value,
        ''
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe('APP_VALIDATION_ERROR')
      }
    })

    it('should reject with invalid retention days', async () => {
      const command = new DeleteUserCommand(
        mockUser.id.value,
        'admin-123',
        'Reason',
        500 // > 365
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe('APP_VALIDATION_ERROR')
      }
    })
  })
})
