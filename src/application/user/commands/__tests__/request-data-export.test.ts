/**
 * Request Data Export Command Tests
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import {
  RequestDataExportCommand,
  RequestDataExportHandler,
  type DataExportFormat,
  type DataExportCategory,
} from '../request-data-export'
import { Result } from '@/domain/shared/types'
import { User } from '@/domain/user/aggregates/user'
import { Email, UserRole } from '@/domain/user/value-objects'
import type { IUserRepository } from '@/domain/user/repositories'
import { AppErrorCodes } from '@/application/shared/errors'

// Helper to create a mock user
function createMockUser(
  options: {
    role?: 'student' | 'sponsor' | 'university' | 'admin'
    status?: 'pending' | 'onboarding' | 'active' | 'suspended' | 'deactivated' | 'deleted'
  } = {}
): User {
  const { role = 'student', status = 'active' } = options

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

  // Set status if needed - create user in desired state
  if (status === 'active') {
    user.verifyEmail()
    user.updateProfile({ firstName: 'John', lastName: 'Doe' })
    // For student, update student data to complete onboarding
    if (role === 'student') {
      user.updateStudentData({
        universityTarget: 'Test University',
        programOfStudy: 'Computer Science',
      })
    }
  }

  return user
}

function createMockUserWithStatus(status: string): User {
  const emailResult = Email.create('test@example.com')
  const roleResult = UserRole.create('student')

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

  // Create user from state with desired status
  const userState = user.toState()
  userState.status = status as 'pending' | 'onboarding' | 'active' | 'suspended' | 'deactivated' | 'deleted'

  const rebuiltResult = User.fromState(userState)
  if (!Result.isOk(rebuiltResult)) {
    throw new Error('Failed to rebuild user from state')
  }

  return rebuiltResult.value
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

describe('RequestDataExportHandler', () => {
  let handler: RequestDataExportHandler
  let mockRepository: IUserRepository

  beforeEach(() => {
    mockRepository = createMockRepository()
    handler = new RequestDataExportHandler(mockRepository)
  })

  describe('execute', () => {
    it('should successfully create data export request with default options', async () => {
      const mockUser = createMockUser()
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))

      const command = new RequestDataExportCommand(mockUser.id.value)

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.requestId).toBeDefined()
        expect(result.value.userId).toBe(mockUser.id.value)
        expect(result.value.format).toBe('json')
        expect(result.value.status).toBe('pending')
        expect(result.value.requestedAt).toBeInstanceOf(Date)
        expect(result.value.estimatedCompletionSeconds).toBeGreaterThan(0)
      }
    })

    it('should successfully create export with JSON format', async () => {
      const mockUser = createMockUser()
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))

      const command = new RequestDataExportCommand(mockUser.id.value, 'json')

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.format).toBe('json')
      }
    })

    it('should successfully create export with CSV format', async () => {
      const mockUser = createMockUser()
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))

      const command = new RequestDataExportCommand(mockUser.id.value, 'csv')

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.format).toBe('csv')
      }
    })

    it('should successfully create export with PDF format', async () => {
      const mockUser = createMockUser()
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))

      const command = new RequestDataExportCommand(mockUser.id.value, 'pdf')

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.format).toBe('pdf')
      }
    })

    it('should successfully create export with specific categories', async () => {
      const mockUser = createMockUser()
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))

      const categories: DataExportCategory[] = ['profile', 'documents']
      const command = new RequestDataExportCommand(mockUser.id.value, 'json', categories)

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.categories).toEqual(categories)
      }
    })

    it('should expand "all" category to individual categories', async () => {
      const mockUser = createMockUser()
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))

      const command = new RequestDataExportCommand(mockUser.id.value, 'json', ['all'])

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.categories).toContain('profile')
        expect(result.value.categories).toContain('documents')
        expect(result.value.categories).toContain('transactions')
        expect(result.value.categories).toContain('activity_logs')
        expect(result.value.categories).toContain('communications')
        expect(result.value.categories).not.toContain('all')
      }
    })

    it('should calculate longer estimated time for more categories', async () => {
      const mockUser = createMockUser()
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))

      const fewCategories: DataExportCategory[] = ['profile']
      const manyCategories: DataExportCategory[] = ['all']

      const commandFew = new RequestDataExportCommand(mockUser.id.value, 'json', fewCategories)
      const commandMany = new RequestDataExportCommand(mockUser.id.value, 'json', manyCategories)

      const resultFew = await handler.execute(commandFew)
      const resultMany = await handler.execute(commandMany)

      expect(Result.isOk(resultFew)).toBe(true)
      expect(Result.isOk(resultMany)).toBe(true)

      if (Result.isOk(resultFew) && Result.isOk(resultMany)) {
        expect(resultMany.value.estimatedCompletionSeconds).toBeGreaterThan(
          resultFew.value.estimatedCompletionSeconds
        )
      }
    })

    it('should allow suspended user to request export (GDPR right)', async () => {
      const suspendedUser = createMockUserWithStatus('suspended')
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(suspendedUser))

      const command = new RequestDataExportCommand(suspendedUser.id.value)

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
    })

    it('should allow deactivated user to request export', async () => {
      const deactivatedUser = createMockUserWithStatus('deactivated')
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(deactivatedUser))

      const command = new RequestDataExportCommand(deactivatedUser.id.value)

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
    })

    it('should reject export for deleted user', async () => {
      const deletedUser = createMockUserWithStatus('deleted')
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(deletedUser))

      const command = new RequestDataExportCommand(deletedUser.id.value)

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.CONFLICT)
        expect(result.error.message).toContain('deleted account')
      }
    })

    it('should reject with invalid user ID format', async () => {
      const command = new RequestDataExportCommand('')

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
        expect(result.error.message).toContain('Invalid user ID')
      }
    })

    it('should reject when user not found', async () => {
      mockRepository.findById = vi.fn().mockResolvedValue(Result.fail({ message: 'Not found' }))

      // Use valid UUID format so we test the not-found case (not validation failure)
      const command = new RequestDataExportCommand('550e8400-e29b-41d4-a716-446655440001')

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.NOT_FOUND)
        expect(result.error.message).toContain('User not found')
      }
    })

    it('should reject with invalid export format', async () => {
      const mockUser = createMockUser()
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))

      const command = new RequestDataExportCommand(
        mockUser.id.value,
        'invalid' as DataExportFormat
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
        expect(result.error.message).toContain('Invalid export format')
      }
    })

    it('should reject with invalid category', async () => {
      const mockUser = createMockUser()
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))

      const command = new RequestDataExportCommand(
        mockUser.id.value,
        'json',
        ['invalid_category'] as DataExportCategory[]
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
        expect(result.error.message).toContain('Invalid export categories')
      }
    })

    it('should generate unique request IDs for each export', async () => {
      const mockUser = createMockUser()
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))

      const command1 = new RequestDataExportCommand(mockUser.id.value)
      const command2 = new RequestDataExportCommand(mockUser.id.value)

      const result1 = await handler.execute(command1)
      const result2 = await handler.execute(command2)

      expect(Result.isOk(result1)).toBe(true)
      expect(Result.isOk(result2)).toBe(true)

      if (Result.isOk(result1) && Result.isOk(result2)) {
        expect(result1.value.requestId).not.toBe(result2.value.requestId)
      }
    })
  })

  describe('handlesCommand', () => {
    it('should have correct command type', () => {
      expect(handler.handlesCommand).toBe('user.requestDataExport')
    })
  })

  describe('command properties', () => {
    it('should set command type correctly', () => {
      const command = new RequestDataExportCommand('user-id')
      expect(command.commandType).toBe('user.requestDataExport')
    })

    it('should use default format when not specified', () => {
      const command = new RequestDataExportCommand('user-id')
      expect(command.format).toBe('json')
    })

    it('should use default categories when not specified', () => {
      const command = new RequestDataExportCommand('user-id')
      expect(command.categories).toEqual(['all'])
    })

    it('should accept correlation ID', () => {
      const command = new RequestDataExportCommand('user-id', 'json', ['profile'], 'correlation-123')
      expect(command.correlationId).toBe('correlation-123')
    })
  })
})
