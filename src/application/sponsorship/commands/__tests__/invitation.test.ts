/**
 * Invitation Command Handler Tests
 *
 * Comprehensive tests for invitation commands:
 * - SendInvitationHandler
 * - AcceptInvitationHandler
 * - DeclineInvitationHandler
 * - ResendInvitationHandler
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { SendInvitationCommand, SendInvitationHandler } from '../send-invitation'
import { AcceptInvitationCommand, AcceptInvitationHandler } from '../accept-invitation'
import { DeclineInvitationCommand, DeclineInvitationHandler } from '../decline-invitation'
import { ResendInvitationCommand, ResendInvitationHandler } from '../resend-invitation'
import { Result } from '@/domain/shared/types'
import { UserId } from '@/domain/shared/value-objects/user-id'
import type { ISponsorInvitationRepository } from '@/domain/sponsorship/repositories/invitation-repository'
import type { ISponsorshipRepository } from '@/domain/sponsorship/repositories/sponsorship-repository'
import { AppErrorCodes } from '@/application/shared/errors'

describe('SendInvitationHandler', () => {
  let handler: SendInvitationHandler
  let mockRepository: ISponsorInvitationRepository
  let validStudentId: string

  beforeEach(() => {
    validStudentId = UserId.generate().value

    mockRepository = {
      findById: vi.fn(),
      findByToken: vi.fn(),
      findByTokenString: vi.fn(),
      findByStudentId: vi.fn(),
      hasPendingInvitation: vi.fn().mockResolvedValue(false),
      save: vi.fn().mockResolvedValue(Result.ok(undefined)),
      update: vi.fn(),
      delete: vi.fn(),
      getStats: vi.fn(),
    }

    handler = new SendInvitationHandler(mockRepository)
  })

  describe('execute', () => {
    it('should send invitation successfully', async () => {
      const command = new SendInvitationCommand(
        validStudentId,
        'John Doe',
        'sponsor@example.com',
        'parent',
        'Please sponsor my education'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value).toBeTruthy()
      }
      expect(mockRepository.save).toHaveBeenCalled()
    })

    it('should reject invalid student ID', async () => {
      const command = new SendInvitationCommand(
        'invalid-id',
        'John Doe',
        'sponsor@example.com',
        'parent'
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
      }
    })

    it('should reject invalid email', async () => {
      const command = new SendInvitationCommand(
        validStudentId,
        'John Doe',
        'invalid-email',
        'parent'
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
      }
    })

    it('should reject short sponsor name', async () => {
      const command = new SendInvitationCommand(
        validStudentId,
        'J', // Too short
        'sponsor@example.com',
        'parent'
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
        expect(result.error.message).toContain('name')
      }
    })

    it('should reject duplicate pending invitation', async () => {
      mockRepository.hasPendingInvitation = vi.fn().mockResolvedValue(true)

      const command = new SendInvitationCommand(
        validStudentId,
        'John Doe',
        'sponsor@example.com',
        'parent'
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.CONFLICT)
        expect(result.error.message).toContain('pending invitation already exists')
      }
    })
  })
})

describe('AcceptInvitationHandler', () => {
  let handler: AcceptInvitationHandler
  let mockInvitationRepository: ISponsorInvitationRepository
  let mockSponsorshipRepository: ISponsorshipRepository
  let validSponsorId: string
  let validStudentId: string

  beforeEach(() => {
    validSponsorId = UserId.generate().value
    validStudentId = UserId.generate().value

    // Create a proper mock with equals method for studentId
    const mockStudentId = {
      value: validStudentId,
      equals: (other: any) => other?.value === validStudentId
    }

    const mockInvitation = {
      id: { value: 'invitation-1' },
      studentId: mockStudentId,
      relationship: { value: 'parent' },
      isExpired: false,
      isPending: true,
      accept: vi.fn().mockReturnValue(Result.ok(undefined)),
    }

    mockInvitationRepository = {
      findById: vi.fn(),
      findByToken: vi.fn(),
      findByTokenString: vi.fn().mockResolvedValue(Result.ok(mockInvitation)),
      findByStudentId: vi.fn(),
      hasPendingInvitation: vi.fn(),
      save: vi.fn(),
      update: vi.fn().mockResolvedValue(Result.ok(undefined)),
      delete: vi.fn(),
      getStats: vi.fn(),
    }

    mockSponsorshipRepository = {
      findById: vi.fn(),
      findByStudentAndSponsor: vi.fn(),
      findByStudentId: vi.fn(),
      findBySponsorId: vi.fn(),
      findFlagged: vi.fn(),
      existsBetween: vi.fn().mockResolvedValue(false),
      exists: vi.fn(),
      save: vi.fn().mockResolvedValue(Result.ok(undefined)),
      update: vi.fn(),
      delete: vi.fn(),
      countByStudent: vi.fn(),
      countBySponsor: vi.fn(),
      getStats: vi.fn(),
    }

    handler = new AcceptInvitationHandler(mockInvitationRepository, mockSponsorshipRepository)
  })

  describe('execute', () => {
    it('should accept invitation successfully', async () => {
      const command = new AcceptInvitationCommand('valid-token', validSponsorId)

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      expect(mockSponsorshipRepository.save).toHaveBeenCalled()
      expect(mockInvitationRepository.update).toHaveBeenCalled()
    })

    it('should reject missing token', async () => {
      const command = new AcceptInvitationCommand('', validSponsorId)

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
      }
    })

    it('should reject invalid token', async () => {
      mockInvitationRepository.findByTokenString = vi.fn().mockResolvedValue(
        Result.fail(new Error('Not found'))
      )

      const command = new AcceptInvitationCommand('invalid-token', validSponsorId)

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.NOT_FOUND)
      }
    })

    it('should reject expired invitation', async () => {
      const mockInvitation = {
        id: { value: 'invitation-1' },
        studentId: { value: validStudentId },
        isExpired: true,
        isPending: true,
      }
      mockInvitationRepository.findByTokenString = vi.fn().mockResolvedValue(Result.ok(mockInvitation))

      const command = new AcceptInvitationCommand('valid-token', validSponsorId)

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
        expect(result.error.message).toContain('expired')
      }
    })

    it('should reject non-pending invitation', async () => {
      const mockInvitation = {
        id: { value: 'invitation-1' },
        studentId: { value: validStudentId },
        isExpired: false,
        isPending: false,
      }
      mockInvitationRepository.findByTokenString = vi.fn().mockResolvedValue(Result.ok(mockInvitation))

      const command = new AcceptInvitationCommand('valid-token', validSponsorId)

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
        expect(result.error.message).toContain('already been responded')
      }
    })

    it('should reject if sponsorship already exists', async () => {
      mockSponsorshipRepository.existsBetween = vi.fn().mockResolvedValue(true)

      const command = new AcceptInvitationCommand('valid-token', validSponsorId)

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.CONFLICT)
      }
    })
  })
})

describe('DeclineInvitationHandler', () => {
  let handler: DeclineInvitationHandler
  let mockRepository: ISponsorInvitationRepository

  beforeEach(() => {
    const mockInvitation = {
      id: { value: 'invitation-1' },
      isPending: true,
      decline: vi.fn().mockReturnValue(Result.ok(undefined)),
    }

    mockRepository = {
      findById: vi.fn(),
      findByToken: vi.fn(),
      findByTokenString: vi.fn().mockResolvedValue(Result.ok(mockInvitation)),
      findByStudentId: vi.fn(),
      hasPendingInvitation: vi.fn(),
      save: vi.fn(),
      update: vi.fn().mockResolvedValue(Result.ok(undefined)),
      delete: vi.fn(),
      getStats: vi.fn(),
    }

    handler = new DeclineInvitationHandler(mockRepository)
  })

  describe('execute', () => {
    it('should decline invitation successfully', async () => {
      const command = new DeclineInvitationCommand('valid-token', 'Changed my mind')

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      expect(mockRepository.update).toHaveBeenCalled()
    })

    it('should reject missing token', async () => {
      const command = new DeclineInvitationCommand('')

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
      }
    })

    it('should reject invalid token', async () => {
      mockRepository.findByTokenString = vi.fn().mockResolvedValue(
        Result.fail(new Error('Not found'))
      )

      const command = new DeclineInvitationCommand('invalid-token')

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.NOT_FOUND)
      }
    })

    it('should reject non-pending invitation', async () => {
      const mockInvitation = {
        id: { value: 'invitation-1' },
        isPending: false,
      }
      mockRepository.findByTokenString = vi.fn().mockResolvedValue(Result.ok(mockInvitation))

      const command = new DeclineInvitationCommand('valid-token')

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
      }
    })
  })
})

describe('ResendInvitationHandler', () => {
  let handler: ResendInvitationHandler
  let mockRepository: ISponsorInvitationRepository
  let validStudentId: string
  let validInvitationId: string

  beforeEach(() => {
    validStudentId = UserId.generate().value
    validInvitationId = UserId.generate().value

    const mockInvitation = {
      id: { value: validInvitationId },
      studentId: { value: validStudentId },
      token: { value: 'new-token' },
      isAccepted: false,
      isDeclined: false,
      resend: vi.fn().mockReturnValue(Result.ok(undefined)),
    }

    mockRepository = {
      findById: vi.fn().mockResolvedValue(Result.ok(mockInvitation)),
      findByToken: vi.fn(),
      findByTokenString: vi.fn(),
      findByStudentId: vi.fn(),
      hasPendingInvitation: vi.fn(),
      save: vi.fn(),
      update: vi.fn().mockResolvedValue(Result.ok(undefined)),
      delete: vi.fn(),
      getStats: vi.fn(),
    }

    handler = new ResendInvitationHandler(mockRepository)
  })

  describe('execute', () => {
    it('should resend invitation successfully', async () => {
      const command = new ResendInvitationCommand(validInvitationId, validStudentId)

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value).toBe('new-token')
      }
      expect(mockRepository.update).toHaveBeenCalled()
    })

    it('should reject non-existent invitation', async () => {
      mockRepository.findById = vi.fn().mockResolvedValue(
        Result.fail(new Error('Not found'))
      )

      const command = new ResendInvitationCommand(validInvitationId, validStudentId)

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.NOT_FOUND)
      }
    })

    it('should reject unauthorized student', async () => {
      const command = new ResendInvitationCommand(validInvitationId, 'other-student')

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_UNAUTHORIZED)
      }
    })

    it('should reject already accepted invitation', async () => {
      const mockInvitation = {
        id: { value: validInvitationId },
        studentId: { value: validStudentId },
        isAccepted: true,
        isDeclined: false,
      }
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockInvitation))

      const command = new ResendInvitationCommand(validInvitationId, validStudentId)

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
      }
    })

    it('should reject declined invitation', async () => {
      const mockInvitation = {
        id: { value: validInvitationId },
        studentId: { value: validStudentId },
        isAccepted: false,
        isDeclined: true,
      }
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockInvitation))

      const command = new ResendInvitationCommand(validInvitationId, validStudentId)

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
      }
    })
  })
})
