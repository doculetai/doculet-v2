/**
 * Change Role Command Tests
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { ChangeRoleCommand, ChangeRoleHandler } from '../change-role'
import { Result } from '@/domain/shared/types'
import { User } from '@/domain/user/aggregates/user'
import { Email, UserRole } from '@/domain/user/value-objects'
import type { UserRoleType } from '@/domain/user/value-objects/user-role'
import type { IUserRepository } from '@/domain/user/repositories'
import { AppErrorCodes } from '@/application/shared/errors'

// Helper to create a mock user
function createMockUser(role: UserRoleType = 'student'): User {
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

  return userResult.value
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

  beforeEach(() => {
    mockRepository = createMockRepository()
    handler = new ChangeRoleHandler(mockRepository)
  })

  describe('execute', () => {
    it('should successfully change role from student to sponsor', async () => {
      const studentUser = createMockUser('student')
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(studentUser))

      const command = new ChangeRoleCommand(
        studentUser.id.value,
        'sponsor',
        'admin-user-id',
        'User requested role change'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      expect(mockRepository.update).toHaveBeenCalledTimes(1)
    })

    it('should successfully change role from student to university', async () => {
      const studentUser = createMockUser('student')
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(studentUser))

      const command = new ChangeRoleCommand(
        studentUser.id.value,
        'university',
        'admin-user-id'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
    })

    it('should successfully change role from sponsor to student', async () => {
      const sponsorUser = createMockUser('sponsor')
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(sponsorUser))

      const command = new ChangeRoleCommand(
        sponsorUser.id.value,
        'student',
        'admin-user-id'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
    })

    it('should successfully change role to admin', async () => {
      const studentUser = createMockUser('student')
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(studentUser))

      const command = new ChangeRoleCommand(
        studentUser.id.value,
        'admin',
        'super-admin-id',
        'Promoted to admin'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
    })

    it('should accept role change without reason', async () => {
      const studentUser = createMockUser('student')
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(studentUser))

      const command = new ChangeRoleCommand(
        studentUser.id.value,
        'sponsor',
        'admin-user-id'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
    })

    it('should reject change to same role', async () => {
      const studentUser = createMockUser('student')
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(studentUser))

      const command = new ChangeRoleCommand(
        studentUser.id.value,
        'student',
        'admin-user-id'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.CONFLICT)
        expect(result.error.message).toContain('Already has this role')
      }
    })

    it('should reject with invalid role', async () => {
      const studentUser = createMockUser('student')
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(studentUser))

      const command = new ChangeRoleCommand(
        studentUser.id.value,
        'invalid_role' as UserRoleType,
        'admin-user-id'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
        expect(result.error.message).toContain('Invalid role')
      }
    })

    it('should reject with invalid user ID format', async () => {
      const command = new ChangeRoleCommand('', 'sponsor', 'admin-user-id')

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
        expect(result.error.message).toContain('Invalid user ID')
      }
    })

    it('should reject with empty changedBy', async () => {
      // Use valid UUID to test changedBy validation specifically
      const command = new ChangeRoleCommand('550e8400-e29b-41d4-a716-446655440000', 'sponsor', '')

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
        expect(result.error.message).toContain('Changed by user ID is required')
      }
    })

    it('should reject with whitespace-only changedBy', async () => {
      // Use valid UUID to test changedBy validation specifically
      const command = new ChangeRoleCommand('550e8400-e29b-41d4-a716-446655440000', 'sponsor', '   ')

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
      }
    })

    it('should reject when user not found', async () => {
      mockRepository.findById = vi.fn().mockResolvedValue(Result.fail({ message: 'Not found' }))

      // Use valid UUID to test not-found case specifically
      const command = new ChangeRoleCommand('550e8400-e29b-41d4-a716-446655440001', 'sponsor', 'admin-user-id')

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.HANDLER_NOT_FOUND)
        expect(result.error.message).toContain('User not found')
      }
    })

    it('should handle repository save failure', async () => {
      const studentUser = createMockUser('student')
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(studentUser))
      mockRepository.update = vi.fn().mockResolvedValue(Result.fail({ message: 'Database error' }))

      const command = new ChangeRoleCommand(
        studentUser.id.value,
        'sponsor',
        'admin-user-id'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.PERSISTENCE_ERROR)
      }
    })

    it('should test all valid role transitions', async () => {
      const roles: UserRoleType[] = ['student', 'sponsor', 'university', 'admin']

      for (const fromRole of roles) {
        for (const toRole of roles) {
          if (fromRole === toRole) continue // Skip same role

          const user = createMockUser(fromRole)
          mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(user))
          mockRepository.update = vi.fn().mockResolvedValue(Result.ok(undefined))

          const command = new ChangeRoleCommand(user.id.value, toRole, 'admin-user-id')

          const result = await handler.execute(command)

          expect(Result.isOk(result)).toBe(true)
        }
      }
    })
  })

  describe('handlesCommand', () => {
    it('should have correct command type', () => {
      expect(handler.handlesCommand).toBe('user.changeRole')
    })
  })

  describe('command properties', () => {
    it('should set command type correctly', () => {
      const command = new ChangeRoleCommand('user-id', 'sponsor', 'admin-id')
      expect(command.commandType).toBe('user.changeRole')
    })

    it('should store all properties correctly', () => {
      const command = new ChangeRoleCommand(
        'user-id',
        'sponsor',
        'admin-id',
        'Role change reason',
        'correlation-123'
      )

      expect(command.userId).toBe('user-id')
      expect(command.newRole).toBe('sponsor')
      expect(command.changedBy).toBe('admin-id')
      expect(command.reason).toBe('Role change reason')
      expect(command.correlationId).toBe('correlation-123')
    })

    it('should allow optional reason', () => {
      const command = new ChangeRoleCommand('user-id', 'sponsor', 'admin-id')
      expect(command.reason).toBeUndefined()
    })
  })
})
