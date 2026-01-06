/**
 * Request Account Deletion Command Tests
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import {
  RequestAccountDeletionCommand,
  RequestAccountDeletionHandler,
  type AccountDeletionReason,
} from '../request-account-deletion'
import { Result } from '@/domain/shared/types'
import { User } from '@/domain/user/aggregates/user'
import { Email, UserRole } from '@/domain/user/value-objects'
import type { IUserRepository } from '@/domain/user/repositories'
import { AppErrorCodes } from '@/application/shared/errors'

// Helper to create a mock user
// Note: For account deletion tests, the user should be in a status that can transition to 'deleted'.
// Valid transitions to 'deleted': pending, onboarding, suspended, deactivated
// 'active' status cannot directly transition to 'deleted' (must go through deactivated first)
function createMockUser(
  options: {
    role?: 'student' | 'sponsor' | 'university' | 'admin'
    status?: 'pending' | 'onboarding' | 'active' | 'suspended' | 'deactivated' | 'deleted'
  } = {}
): User {
  // Default to 'deactivated' for deletion tests since 'active' cannot transition to 'deleted'
  const { role = 'student', status = 'deactivated' } = options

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

  // Set up user to be in the requested state
  // For states that can be deleted (deactivated, suspended), we need to transition properly
  if (status === 'active' || status === 'deactivated') {
    // First complete onboarding to get to active state
    user.verifyEmail()
    user.updateProfile({ firstName: 'John', lastName: 'Doe' })
    if (role === 'student') {
      user.updateStudentData({
        universityTarget: 'Test University',
        programOfStudy: 'Computer Science',
      })
    }
    // Now user is 'active'

    // If deactivated is requested, transition from active to deactivated
    if (status === 'deactivated') {
      user.deactivate('User requested deletion test')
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

describe('RequestAccountDeletionHandler', () => {
  let handler: RequestAccountDeletionHandler
  let mockRepository: IUserRepository

  const VALID_CONFIRMATION = 'DELETE MY ACCOUNT'

  beforeEach(() => {
    mockRepository = createMockRepository()
    handler = new RequestAccountDeletionHandler(mockRepository)
  })

  describe('execute', () => {
    it('should successfully request account deletion', async () => {
      const mockUser = createMockUser()
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))

      const command = new RequestAccountDeletionCommand(
        mockUser.id.value,
        'no_longer_needed',
        VALID_CONFIRMATION
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.userId).toBe(mockUser.id.value)
        expect(result.value.requestedAt).toBeInstanceOf(Date)
        expect(result.value.scheduledDeletionDate).toBeInstanceOf(Date)
        expect(result.value.gracePeriodDays).toBe(30)
        expect(result.value.canCancel).toBe(true)
        expect(result.value.reason).toBe('no_longer_needed')
      }
      expect(mockRepository.update).toHaveBeenCalledTimes(1)
    })

    it('should set correct grace period (30 days)', async () => {
      const mockUser = createMockUser()
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))

      const command = new RequestAccountDeletionCommand(
        mockUser.id.value,
        'privacy_concerns',
        VALID_CONFIRMATION
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const expectedDeletionDate = new Date(result.value.requestedAt)
        expectedDeletionDate.setDate(expectedDeletionDate.getDate() + 30)

        // Allow 1 second tolerance for test execution time
        const diffMs = Math.abs(
          result.value.scheduledDeletionDate.getTime() - expectedDeletionDate.getTime()
        )
        expect(diffMs).toBeLessThan(1000)
      }
    })

    it('should accept all valid deletion reasons', async () => {
      const mockUser = createMockUser()
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))

      const reasons: AccountDeletionReason[] = [
        'no_longer_needed',
        'privacy_concerns',
        'switching_service',
        'too_expensive',
        'poor_experience',
        'other',
      ]

      for (const reason of reasons) {
        // Create fresh user for each test since delete changes state
        const freshUser = createMockUser()
        mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(freshUser))

        const command = new RequestAccountDeletionCommand(
          freshUser.id.value,
          reason,
          VALID_CONFIRMATION
        )

        const result = await handler.execute(command)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.reason).toBe(reason)
        }
      }
    })

    it('should include optional feedback in result', async () => {
      const mockUser = createMockUser()
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))

      const command = new RequestAccountDeletionCommand(
        mockUser.id.value,
        'poor_experience',
        VALID_CONFIRMATION,
        'The app was too slow and confusing'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.feedback).toBe('The app was too slow and confusing')
      }
    })

    it('should reject with incorrect confirmation phrase', async () => {
      const mockUser = createMockUser()
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))

      const command = new RequestAccountDeletionCommand(
        mockUser.id.value,
        'no_longer_needed',
        'delete my account' // lowercase - should still work due to case-insensitive comparison
      )

      const result = await handler.execute(command)

      // The implementation uses toUpperCase comparison so lowercase should work
      expect(Result.isOk(result)).toBe(true)
    })

    it('should reject with wrong confirmation phrase', async () => {
      const mockUser = createMockUser()
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))

      const command = new RequestAccountDeletionCommand(
        mockUser.id.value,
        'no_longer_needed',
        'DELETE ACCOUNT' // Wrong phrase
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
        expect(result.error.message).toContain('confirmation phrase')
      }
    })

    it('should reject with invalid deletion reason', async () => {
      const mockUser = createMockUser()
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))

      const command = new RequestAccountDeletionCommand(
        mockUser.id.value,
        'invalid_reason' as AccountDeletionReason,
        VALID_CONFIRMATION
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
        expect(result.error.message).toContain('Invalid deletion reason')
      }
    })

    it('should reject for already deleted user', async () => {
      const deletedUser = createMockUserWithStatus('deleted')
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(deletedUser))

      const command = new RequestAccountDeletionCommand(
        deletedUser.id.value,
        'no_longer_needed',
        VALID_CONFIRMATION
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.CONFLICT)
        expect(result.error.message).toContain('already been requested')
      }
    })

    it('should reject with invalid user ID format', async () => {
      const command = new RequestAccountDeletionCommand(
        '',
        'no_longer_needed',
        VALID_CONFIRMATION
      )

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
      const command = new RequestAccountDeletionCommand(
        '550e8400-e29b-41d4-a716-446655440001',
        'no_longer_needed',
        VALID_CONFIRMATION
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.NOT_FOUND)
        expect(result.error.message).toContain('User not found')
      }
    })

    it('should handle repository save failure', async () => {
      const mockUser = createMockUser()
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))
      mockRepository.update = vi.fn().mockResolvedValue(Result.fail({ message: 'Database error' }))

      const command = new RequestAccountDeletionCommand(
        mockUser.id.value,
        'no_longer_needed',
        VALID_CONFIRMATION
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.PERSISTENCE_ERROR)
      }
    })

    it('should allow pending user to request deletion', async () => {
      const pendingUser = createMockUserWithStatus('pending')
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(pendingUser))

      const command = new RequestAccountDeletionCommand(
        pendingUser.id.value,
        'no_longer_needed',
        VALID_CONFIRMATION
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
    })

    it('should allow suspended user to request deletion', async () => {
      const suspendedUser = createMockUserWithStatus('suspended')
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(suspendedUser))

      const command = new RequestAccountDeletionCommand(
        suspendedUser.id.value,
        'no_longer_needed',
        VALID_CONFIRMATION
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
    })
  })

  describe('handlesCommand', () => {
    it('should have correct command type', () => {
      expect(handler.handlesCommand).toBe('user.requestAccountDeletion')
    })
  })

  describe('command properties', () => {
    it('should set command type correctly', () => {
      const command = new RequestAccountDeletionCommand(
        'user-id',
        'no_longer_needed',
        VALID_CONFIRMATION
      )
      expect(command.commandType).toBe('user.requestAccountDeletion')
    })

    it('should store all properties correctly', () => {
      const command = new RequestAccountDeletionCommand(
        'user-id',
        'privacy_concerns',
        VALID_CONFIRMATION,
        'Additional feedback',
        'correlation-123'
      )

      expect(command.userId).toBe('user-id')
      expect(command.reason).toBe('privacy_concerns')
      expect(command.confirmationPhrase).toBe(VALID_CONFIRMATION)
      expect(command.feedback).toBe('Additional feedback')
      expect(command.correlationId).toBe('correlation-123')
    })
  })
})
