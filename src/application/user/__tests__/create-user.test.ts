/**
 * Create User Command Tests
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { CreateUserCommand, CreateUserHandler } from '../commands/create-user'
import { Result } from '@/domain/shared/types'
import type { IUserRepository } from '@/domain/user/repositories'

describe('CreateUserHandler', () => {
  let handler: CreateUserHandler
  let mockRepository: IUserRepository

  beforeEach(() => {
    // Create mock repository
    mockRepository = {
      findById: vi.fn(),
      findByEmail: vi.fn(),
      findByAuthId: vi.fn(),
      findMany: vi.fn(),
      findByRole: vi.fn(),
      existsByEmail: vi.fn().mockResolvedValue(false),
      exists: vi.fn(),
      save: vi.fn().mockResolvedValue(Result.ok(undefined)),
      update: vi.fn(),
      delete: vi.fn(),
      hardDelete: vi.fn(),
      countByRole: vi.fn(),
      countByStatus: vi.fn(),
      getStats: vi.fn(),
      findPendingDeletion: vi.fn(),
    }

    handler = new CreateUserHandler(mockRepository)
  })

  describe('execute', () => {
    it('should successfully create a student user', async () => {
      const command = new CreateUserCommand(
        'student@example.com',
        'student',
        'REF123'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value).toBeDefined()
        expect(typeof result.value).toBe('string')
      }
      expect(mockRepository.save).toHaveBeenCalledTimes(1)
    })

    it('should successfully create a sponsor user', async () => {
      const command = new CreateUserCommand(
        'sponsor@example.com',
        'sponsor'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      expect(mockRepository.save).toHaveBeenCalledTimes(1)
    })

    it('should successfully create a university user', async () => {
      const command = new CreateUserCommand(
        'admissions@university.edu',
        'university'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      expect(mockRepository.save).toHaveBeenCalledTimes(1)
    })

    it('should successfully create an admin user', async () => {
      const command = new CreateUserCommand(
        'admin@doculet.com',
        'admin'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      expect(mockRepository.save).toHaveBeenCalledTimes(1)
    })

    it('should reject creation with invalid email', async () => {
      const command = new CreateUserCommand(
        'invalid-email', // Invalid email format
        'student'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe('APP_VALIDATION_ERROR')
      }
    })

    it('should reject creation with empty email', async () => {
      const command = new CreateUserCommand(
        '',
        'student'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe('APP_VALIDATION_ERROR')
      }
    })

    it('should reject creation with invalid role', async () => {
      const command = new CreateUserCommand(
        'test@example.com',
        'invalid_role' as 'student'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe('APP_VALIDATION_ERROR')
      }
    })

    it('should reject creation when email already exists', async () => {
      mockRepository.existsByEmail = vi.fn().mockResolvedValue(true)

      const command = new CreateUserCommand(
        'existing@example.com',
        'student'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe('CONFLICT')
        expect(result.error.message).toContain('already exists')
      }
    })

    it('should handle repository save failure', async () => {
      mockRepository.save = vi.fn().mockResolvedValue(
        Result.fail({ message: 'Database error' })
      )

      const command = new CreateUserCommand(
        'test@example.com',
        'student'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe('PERSISTENCE_ERROR')
      }
    })
  })

  describe('handlesCommand', () => {
    it('should have correct command type', () => {
      expect(handler.handlesCommand).toBe('user.createUser')
    })
  })
})
