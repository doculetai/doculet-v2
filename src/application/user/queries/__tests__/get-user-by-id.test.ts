/**
 * Get User By ID Query Handler Tests
 *
 * Comprehensive tests for the GetUserByIdHandler ensuring:
 * - Valid user retrieval
 * - Error handling
 * - DTO mapping
 */

import { describe, it, expect, beforeEach } from 'vitest'
import { GetUserByIdQuery, GetUserByIdHandler } from '../get-user-by-id'
import { Result } from '@/domain/shared/types'
import { User } from '@/domain/user/aggregates/user'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { Email } from '@/domain/user/value-objects/email'
import { UserRole } from '@/domain/user/value-objects/user-role'
import { createMockUserRepository } from '@/test'
import { AppErrorCodes } from '@/application/shared/errors'

describe('GetUserByIdHandler', () => {
  let handler: GetUserByIdHandler
  let mockRepository: ReturnType<typeof createMockUserRepository>
  let validUserId: UserId
  let testUser: User

  beforeEach(() => {
    mockRepository = createMockUserRepository()
    handler = new GetUserByIdHandler(mockRepository)
    validUserId = UserId.generate()

    const emailResult = Email.create('test@example.com')
    if (!Result.isOk(emailResult)) {
      throw new Error('Failed to create email')
    }

    testUser = User.register({
      email: emailResult.value,
      passwordHash: 'hashed-password',
      role: UserRole.student(),
    }).value
  })

  describe('execute', () => {
    it('should return user DTO for valid user', async () => {
      mockRepository.findById.mockResolvedValue(Result.ok(testUser))

      const query = new GetUserByIdQuery(validUserId.value)
      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.id).toBe(testUser.id.value)
        expect(result.value.email).toBe('test@example.com')
      }
      expect(mockRepository.findById).toHaveBeenCalled()
    })

    it('should reject invalid user ID', async () => {
      const query = new GetUserByIdQuery('invalid-id')
      const result = await handler.execute(query)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
      }
      expect(mockRepository.findById).not.toHaveBeenCalled()
    })

    it('should reject when user not found', async () => {
      mockRepository.findById.mockResolvedValue(
        Result.fail(new Error('Not found'))
      )

      const query = new GetUserByIdQuery(validUserId.value)
      const result = await handler.execute(query)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.HANDLER_NOT_FOUND)
      }
    })

    it('should map user to DTO correctly', async () => {
      mockRepository.findById.mockResolvedValue(Result.ok(testUser))

      const query = new GetUserByIdQuery(validUserId.value)
      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const dto = result.value
        expect(dto).toHaveProperty('id')
        expect(dto).toHaveProperty('email')
        expect(dto).toHaveProperty('role')
        expect(dto).toHaveProperty('status')
      }
    })
  })
})

