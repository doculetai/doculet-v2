/**
 * Complete Onboarding Step Command Tests
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import {
  CompleteOnboardingStepCommand,
  CompleteOnboardingStepHandler,
  type OnboardingStepType,
} from '../complete-onboarding-step'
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

describe('CompleteOnboardingStepHandler', () => {
  let handler: CompleteOnboardingStepHandler
  let mockRepository: IUserRepository

  beforeEach(() => {
    mockRepository = createMockRepository()
    handler = new CompleteOnboardingStepHandler(mockRepository)
  })

  describe('execute', () => {
    describe('verify_email step', () => {
      it('should successfully complete email verification step', async () => {
        const mockUser = createMockUser()
        mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))

        const command = new CompleteOnboardingStepCommand(
          mockUser.id.value,
          'verify_email'
        )

        const result = await handler.execute(command)

        expect(Result.isOk(result)).toBe(true)
        expect(mockRepository.update).toHaveBeenCalledTimes(1)
      })

      it('should reject email verification if already verified', async () => {
        const mockUser = createMockUser()
        mockUser.verifyEmail() // Verify email first
        mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))

        const command = new CompleteOnboardingStepCommand(
          mockUser.id.value,
          'verify_email'
        )

        const result = await handler.execute(command)

        expect(Result.isOk(result)).toBe(false)
        if (!Result.isOk(result)) {
          expect(result.error.code).toBe(AppErrorCodes.CONFLICT)
        }
      })
    })

    describe('verify_phone step', () => {
      it('should successfully complete phone verification with phone data', async () => {
        const mockUser = createMockUser()
        mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))

        const command = new CompleteOnboardingStepCommand(
          mockUser.id.value,
          'verify_phone',
          { phone: '+2348012345678' }
        )

        const result = await handler.execute(command)

        expect(Result.isOk(result)).toBe(true)
        expect(mockRepository.update).toHaveBeenCalledTimes(1)
      })

      it('should reject phone verification if no phone set', async () => {
        const mockUser = createMockUser()
        mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))

        const command = new CompleteOnboardingStepCommand(
          mockUser.id.value,
          'verify_phone'
          // No phone data provided
        )

        const result = await handler.execute(command)

        expect(Result.isOk(result)).toBe(false)
        if (!Result.isOk(result)) {
          expect(result.error.code).toBe(AppErrorCodes.CONFLICT)
        }
      })
    })

    describe('verify_identity step', () => {
      it('should successfully complete identity verification', async () => {
        const mockUser = createMockUser()
        mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))

        const command = new CompleteOnboardingStepCommand(
          mockUser.id.value,
          'verify_identity'
        )

        const result = await handler.execute(command)

        expect(Result.isOk(result)).toBe(true)
        expect(mockRepository.update).toHaveBeenCalledTimes(1)
      })

      it('should reject identity verification if already verified', async () => {
        const mockUser = createMockUser()
        mockUser.markIdentityVerified()
        mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))

        const command = new CompleteOnboardingStepCommand(
          mockUser.id.value,
          'verify_identity'
        )

        const result = await handler.execute(command)

        expect(Result.isOk(result)).toBe(false)
        if (!Result.isOk(result)) {
          expect(result.error.code).toBe(AppErrorCodes.CONFLICT)
        }
      })
    })

    describe('complete_profile step', () => {
      it('should successfully complete profile with required data', async () => {
        const mockUser = createMockUser()
        mockUser.verifyEmail() // Email must be verified first to be in onboarding
        mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))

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

      it('should accept additional profile fields', async () => {
        const mockUser = createMockUser()
        mockUser.verifyEmail()
        mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))

        const command = new CompleteOnboardingStepCommand(
          mockUser.id.value,
          'complete_profile',
          {
            firstName: 'John',
            lastName: 'Doe',
            nationality: 'Nigerian',
            timezone: 'Africa/Lagos',
          }
        )

        const result = await handler.execute(command)

        expect(Result.isOk(result)).toBe(true)
      })
    })

    describe('student_data step', () => {
      it('should successfully complete student data for student user', async () => {
        const mockUser = createMockUser('student')
        mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))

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

      it('should reject student data for non-student user', async () => {
        const sponsorUser = createMockUser('sponsor')
        mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(sponsorUser))

        const command = new CompleteOnboardingStepCommand(
          sponsorUser.id.value,
          'student_data',
          {
            universityTarget: 'Harvard University',
            programOfStudy: 'Computer Science',
          }
        )

        const result = await handler.execute(command)

        expect(Result.isOk(result)).toBe(false)
        if (!Result.isOk(result)) {
          expect(result.error.code).toBe(AppErrorCodes.CONFLICT)
        }
      })
    })

    describe('sponsor_data step', () => {
      it('should successfully complete sponsor data for sponsor user', async () => {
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

      it('should reject sponsor data for student user', async () => {
        const studentUser = createMockUser('student')
        mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(studentUser))

        const command = new CompleteOnboardingStepCommand(
          studentUser.id.value,
          'sponsor_data',
          {
            relationshipToStudent: 'parent',
          }
        )

        const result = await handler.execute(command)

        expect(Result.isOk(result)).toBe(false)
        if (!Result.isOk(result)) {
          expect(result.error.code).toBe(AppErrorCodes.CONFLICT)
        }
      })
    })

    describe('university_data step', () => {
      it('should successfully complete university data for university user', async () => {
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

      it('should reject university data for student user', async () => {
        const studentUser = createMockUser('student')
        mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(studentUser))

        const command = new CompleteOnboardingStepCommand(
          studentUser.id.value,
          'university_data',
          {
            institutionName: 'Harvard University',
          }
        )

        const result = await handler.execute(command)

        expect(Result.isOk(result)).toBe(false)
        if (!Result.isOk(result)) {
          expect(result.error.code).toBe(AppErrorCodes.CONFLICT)
        }
      })
    })

    describe('validation errors', () => {
      it('should reject with invalid step type', async () => {
        const mockUser = createMockUser()
        mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))

        const command = new CompleteOnboardingStepCommand(
          mockUser.id.value,
          'invalid_step' as OnboardingStepType
        )

        const result = await handler.execute(command)

        expect(Result.isOk(result)).toBe(false)
        if (!Result.isOk(result)) {
          expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
          expect(result.error.message).toContain('Invalid onboarding step')
        }
      })

      it('should reject with invalid user ID format', async () => {
        const command = new CompleteOnboardingStepCommand('', 'verify_email')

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
        const command = new CompleteOnboardingStepCommand('550e8400-e29b-41d4-a716-446655440001', 'verify_email')

        const result = await handler.execute(command)

        expect(Result.isOk(result)).toBe(false)
        if (!Result.isOk(result)) {
          expect(result.error.code).toBe(AppErrorCodes.HANDLER_NOT_FOUND)
          expect(result.error.message).toContain('User not found')
        }
      })

      it('should handle repository save failure', async () => {
        const mockUser = createMockUser()
        mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))
        mockRepository.update = vi.fn().mockResolvedValue(Result.fail({ message: 'Database error' }))

        const command = new CompleteOnboardingStepCommand(
          mockUser.id.value,
          'verify_email'
        )

        const result = await handler.execute(command)

        expect(Result.isOk(result)).toBe(false)
        if (!Result.isOk(result)) {
          expect(result.error.code).toBe(AppErrorCodes.PERSISTENCE_ERROR)
        }
      })
    })

    describe('all valid step types', () => {
      it('should accept all valid step types', () => {
        const validSteps: OnboardingStepType[] = [
          'verify_email',
          'verify_phone',
          'verify_identity',
          'complete_profile',
          'student_data',
          'sponsor_data',
          'university_data',
        ]

        validSteps.forEach((step) => {
          const command = new CompleteOnboardingStepCommand('user-id', step)
          expect(command.step).toBe(step)
        })
      })
    })
  })

  describe('handlesCommand', () => {
    it('should have correct command type', () => {
      expect(handler.handlesCommand).toBe('user.completeOnboardingStep')
    })
  })

  describe('command properties', () => {
    it('should set command type correctly', () => {
      const command = new CompleteOnboardingStepCommand('user-id', 'verify_email')
      expect(command.commandType).toBe('user.completeOnboardingStep')
    })

    it('should store all properties correctly', () => {
      const command = new CompleteOnboardingStepCommand(
        'user-id',
        'complete_profile',
        { firstName: 'John', lastName: 'Doe' },
        'correlation-123'
      )

      expect(command.userId).toBe('user-id')
      expect(command.step).toBe('complete_profile')
      expect(command.data).toEqual({ firstName: 'John', lastName: 'Doe' })
      expect(command.correlationId).toBe('correlation-123')
    })

    it('should allow optional data', () => {
      const command = new CompleteOnboardingStepCommand('user-id', 'verify_email')
      expect(command.data).toBeUndefined()
    })
  })
})
