/**
 * Create User Command Handler Tests
 *
 * Comprehensive tests for the CreateUserHandler ensuring:
 * - Valid user creation
 * - Email validation
 * - Role validation
 * - Duplicate email prevention
 * - Error handling
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { CreateUserCommand, CreateUserHandler } from '../create-user'
import { Result } from '@/domain/shared/types'
import { User } from '@/domain/user/aggregates/user'
import { Email, UserRole } from '@/domain/user/value-objects'
import type { IUserRepository } from '@/domain/user/repositories'
import { AppErrorCodes } from '@/application/shared/errors'
import { createMockUserRepository } from '@/test'

describe('CreateUserHandler', () => {
  let handler: CreateUserHandler
  let mockRepository: ReturnType<typeof createMockUserRepository>

  beforeEach(() => {
    mockRepository = createMockUserRepository()
    handler = new CreateUserHandler(mockRepository)
  })

  describe('execute', () => {
    it('should create a new user successfully', async () => {
      mockRepository.existsByEmail.mockResolvedValue(false)
      mockRepository.save.mockImplementation(async (user) => {
        return Result.ok(undefined)
      })

      const command = new CreateUserCommand('test@example.com', 'student')
      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value).toBeTruthy()
        expect(typeof result.value).toBe('string')
      }
      expect(mockRepository.existsByEmail).toHaveBeenCalled()
      expect(mockRepository.save).toHaveBeenCalled()
    })

    it('should create user with referral code', async () => {
      mockRepository.existsByEmail.mockResolvedValue(false)
      mockRepository.save.mockResolvedValue(Result.ok(undefined))

      const command = new CreateUserCommand('test@example.com', 'student', 'REF123')
      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      expect(mockRepository.save).toHaveBeenCalled()
    })

    it('should reject invalid email', async () => {
      const command = new CreateUserCommand('invalid-email', 'student')
      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
      }
      expect(mockRepository.existsByEmail).not.toHaveBeenCalled()
      expect(mockRepository.save).not.toHaveBeenCalled()
    })

    it('should reject invalid role', async () => {
      const command = new CreateUserCommand('test@example.com', 'invalid' as any)
      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
      }
      expect(mockRepository.existsByEmail).not.toHaveBeenCalled()
    })

    it('should reject duplicate email', async () => {
      mockRepository.existsByEmail.mockResolvedValue(true)

      const command = new CreateUserCommand('existing@example.com', 'student')
      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.CONFLICT)
        expect(result.error.message).toContain('already exists')
      }
      expect(mockRepository.save).not.toHaveBeenCalled()
    })

    it('should handle repository save errors', async () => {
      mockRepository.existsByEmail.mockResolvedValue(false)
      mockRepository.save.mockResolvedValue(
        Result.fail(new Error('Database error'))
      )

      const command = new CreateUserCommand('test@example.com', 'student')
      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.PERSISTENCE_ERROR)
      }
    })

    it('should create users with different roles', async () => {
      mockRepository.existsByEmail.mockResolvedValue(false)
      mockRepository.save.mockResolvedValue(Result.ok(undefined))

      const roles: Array<'student' | 'sponsor' | 'university'> = ['student', 'sponsor', 'university']

      for (const role of roles) {
        const command = new CreateUserCommand(`test-${role}@example.com`, role)
        const result = await handler.execute(command)

        expect(Result.isOk(result)).toBe(true)
      }
    })
  })
})

