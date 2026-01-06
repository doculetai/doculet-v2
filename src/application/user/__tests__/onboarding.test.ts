/**
 * Onboarding Command Tests
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import {
  CompleteOnboardingStepCommand,
  CompleteOnboardingStepHandler,
} from '../commands/complete-onboarding-step'
import { Result } from '@/domain/shared/types'
import { User } from '@/domain/user/aggregates/user'
import { Email, UserRole } from '@/domain/user/value-objects'
import type { IUserRepository } from '@/domain/user/repositories'

// Helper to create a mock user
function createMockUser(role: 'student' | 'sponsor' | 'university' = 'student'): User {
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

describe('CompleteOnboardingStepHandler', () => {
  let handler: CompleteOnboardingStepHandler
  let mockRepository: IUserRepository
  let mockUser: User

  beforeEach(() => {
    mockUser = createMockUser('student')

    // Create mock repository
    mockRepository = {
      findById: vi.fn().mockResolvedValue(Result.ok(mockUser)),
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

    handler = new CompleteOnboardingStepHandler(mockRepository)
  })

  describe('execute', () => {
    it('should successfully complete email verification step', async () => {
      const command = new CompleteOnboardingStepCommand(
        mockUser.id.value,
        'verify_email'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      expect(mockRepository.update).toHaveBeenCalledTimes(1)
    })

    it('should successfully complete profile step with data', async () => {
      // First verify email
      mockUser.verifyEmail()

      const command = new CompleteOnboardingStepCommand(
        mockUser.id.value,
        'complete_profile',
        {
          firstName: 'John',
          lastName: 'Doe',
        }
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      expect(mockRepository.update).toHaveBeenCalledTimes(1)
    })

    it('should successfully complete student data step', async () => {
      const command = new CompleteOnboardingStepCommand(
        mockUser.id.value,
        'student_data',
        {
          universityTarget: 'Harvard University',
          programOfStudy: 'Computer Science',
          intendedEnrollmentYear: 2025,
        }
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      expect(mockRepository.update).toHaveBeenCalledTimes(1)
    })

    it('should successfully complete sponsor data step for sponsor user', async () => {
      const sponsorUser = createMockUser('sponsor')
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(sponsorUser))

      const command = new CompleteOnboardingStepCommand(
        sponsorUser.id.value,
        'sponsor_data',
        {
          relationshipToStudent: 'parent',
          organizationName: 'Family Trust',
          organizationType: 'trust',
        }
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      expect(mockRepository.update).toHaveBeenCalledTimes(1)
    })

    it('should successfully complete university data step for university user', async () => {
      const universityUser = createMockUser('university')
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(universityUser))

      const command = new CompleteOnboardingStepCommand(
        universityUser.id.value,
        'university_data',
        {
          institutionName: 'Harvard University',
          institutionId: 'HARVARD-001',
          department: 'International Admissions',
        }
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      expect(mockRepository.update).toHaveBeenCalledTimes(1)
    })

    it('should reject with invalid step type', async () => {
      const command = new CompleteOnboardingStepCommand(
        mockUser.id.value,
        'invalid_step' as 'verify_email'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe('APP_VALIDATION_ERROR')
      }
    })

    it('should reject with invalid user ID', async () => {
      const command = new CompleteOnboardingStepCommand(
        '',
        'verify_email'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe('APP_VALIDATION_ERROR')
      }
    })

    it('should reject when user not found', async () => {
      mockRepository.findById = vi.fn().mockResolvedValue(
        Result.fail({ message: 'Not found' })
      )

      // Use valid UUID format so we test the not-found case (not validation failure)
      const command = new CompleteOnboardingStepCommand(
        '550e8400-e29b-41d4-a716-446655440001',
        'verify_email'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe('HANDLER_NOT_FOUND')
      }
    })

    it('should reject sponsor step for student user', async () => {
      const command = new CompleteOnboardingStepCommand(
        mockUser.id.value,
        'sponsor_data',
        {
          relationshipToStudent: 'parent',
        }
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe('CONFLICT')
      }
    })
  })

  describe('handlesCommand', () => {
    it('should have correct command type', () => {
      expect(handler.handlesCommand).toBe('user.completeOnboardingStep')
    })
  })
})
