/**
 * Attestation Command Handler Tests
 *
 * Comprehensive tests for attestation commands:
 * - CreateAttestationHandler
 * - SubmitAttestationHandler
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { CreateAttestationCommand, CreateAttestationHandler } from '../create-attestation'
import { SubmitAttestationCommand, SubmitAttestationHandler } from '../submit-attestation'
import { Result } from '@/domain/shared/types'
import { UserId } from '@/domain/shared/value-objects/user-id'
import type { IAttestationRepository } from '@/domain/sponsorship/repositories/attestation-repository'
import type { ISponsorshipRepository } from '@/domain/sponsorship/repositories/sponsorship-repository'
import { AppErrorCodes } from '@/application/shared/errors'

describe('CreateAttestationHandler', () => {
  let handler: CreateAttestationHandler
  let mockAttestationRepository: IAttestationRepository
  let mockSponsorshipRepository: ISponsorshipRepository
  let validSponsorshipId: string
  let validStudentId: string
  let validSponsorId: string
  let validDocumentId: string

  beforeEach(() => {
    validSponsorshipId = UserId.generate().value
    validStudentId = UserId.generate().value
    validSponsorId = UserId.generate().value
    validDocumentId = UserId.generate().value

    const mockSponsorship = {
      id: { value: validSponsorshipId },
      studentId: { value: validStudentId },
      sponsorId: { value: validSponsorId },
      isActive: true,
    }

    mockSponsorshipRepository = {
      findById: vi.fn().mockResolvedValue(Result.ok(mockSponsorship)),
      findByStudentAndSponsor: vi.fn(),
      findByStudentId: vi.fn(),
      findBySponsorId: vi.fn(),
      findFlagged: vi.fn(),
      existsBetween: vi.fn(),
      exists: vi.fn(),
      save: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      countByStudent: vi.fn(),
      countBySponsor: vi.fn(),
      getStats: vi.fn(),
    }

    mockAttestationRepository = {
      findById: vi.fn(),
      findBySponsorshipId: vi.fn(),
      findByDocumentId: vi.fn(),
      existsForSponsorshipAndDocument: vi.fn().mockResolvedValue(false),
      save: vi.fn().mockResolvedValue(Result.ok(undefined)),
      update: vi.fn(),
      delete: vi.fn(),
      getStats: vi.fn(),
    }

    handler = new CreateAttestationHandler(mockAttestationRepository, mockSponsorshipRepository)
  })

  describe('execute', () => {
    it('should create attestation successfully', async () => {
      const command = new CreateAttestationCommand(
        validSponsorshipId,
        validDocumentId,
        validStudentId,
        30 // expires in 30 days
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value).toBeTruthy()
      }
      expect(mockAttestationRepository.save).toHaveBeenCalled()
    })

    it('should reject missing sponsorship ID', async () => {
      const command = new CreateAttestationCommand(
        '',
        validDocumentId,
        validStudentId
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
      }
    })

    it('should reject missing document ID', async () => {
      const command = new CreateAttestationCommand(
        validSponsorshipId,
        '',
        validStudentId
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
      }
    })

    it('should reject non-existent sponsorship', async () => {
      mockSponsorshipRepository.findById = vi.fn().mockResolvedValue(
        Result.fail(new Error('Not found'))
      )

      const command = new CreateAttestationCommand(
        validSponsorshipId,
        validDocumentId,
        validStudentId
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.NOT_FOUND)
      }
    })

    it('should reject inactive sponsorship', async () => {
      const mockSponsorship = {
        id: { value: validSponsorshipId },
        studentId: { value: validStudentId },
        sponsorId: { value: validSponsorId },
        isActive: false,
      }
      mockSponsorshipRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockSponsorship))

      const command = new CreateAttestationCommand(
        validSponsorshipId,
        validDocumentId,
        validStudentId
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
        expect(result.error.message).toContain('inactive sponsorship')
      }
    })

    it('should reject unauthorized requester', async () => {
      const command = new CreateAttestationCommand(
        validSponsorshipId,
        validDocumentId,
        'other-user' // Not the student
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_UNAUTHORIZED)
        expect(result.error.message).toContain('Only the student')
      }
    })

    it('should reject duplicate attestation for document', async () => {
      mockAttestationRepository.existsForSponsorshipAndDocument = vi.fn().mockResolvedValue(true)

      const command = new CreateAttestationCommand(
        validSponsorshipId,
        validDocumentId,
        validStudentId
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.CONFLICT)
        expect(result.error.message).toContain('already exists')
      }
    })

    it('should handle repository save errors', async () => {
      mockAttestationRepository.save = vi.fn().mockResolvedValue(
        Result.fail(new Error('Database error'))
      )

      const command = new CreateAttestationCommand(
        validSponsorshipId,
        validDocumentId,
        validStudentId
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.PERSISTENCE_ERROR)
      }
    })
  })
})

describe('SubmitAttestationHandler', () => {
  let handler: SubmitAttestationHandler
  let mockRepository: IAttestationRepository
  let validAttestationId: string
  let validSponsorId: string

  beforeEach(() => {
    validAttestationId = UserId.generate().value
    validSponsorId = UserId.generate().value

    const mockAttestation = {
      id: { value: validAttestationId },
      sponsorId: { value: validSponsorId },
      isExpired: false,
      sign: vi.fn().mockReturnValue(Result.ok(undefined)),
    }

    mockRepository = {
      findById: vi.fn().mockResolvedValue(Result.ok(mockAttestation)),
      findBySponsorshipId: vi.fn(),
      findByDocumentId: vi.fn(),
      existsForSponsorshipAndDocument: vi.fn(),
      save: vi.fn(),
      update: vi.fn().mockResolvedValue(Result.ok(undefined)),
      delete: vi.fn(),
      getStats: vi.fn(),
    }

    handler = new SubmitAttestationHandler(mockRepository)
  })

  describe('execute', () => {
    it('should submit attestation successfully', async () => {
      const command = new SubmitAttestationCommand(
        validAttestationId,
        validSponsorId,
        '192.168.1.1'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      expect(mockRepository.update).toHaveBeenCalled()
    })

    it('should reject missing attestation ID', async () => {
      const command = new SubmitAttestationCommand(
        '',
        validSponsorId
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
      }
    })

    it('should reject missing sponsor ID', async () => {
      const command = new SubmitAttestationCommand(
        validAttestationId,
        ''
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
      }
    })

    it('should reject non-existent attestation', async () => {
      mockRepository.findById = vi.fn().mockResolvedValue(
        Result.fail(new Error('Not found'))
      )

      const command = new SubmitAttestationCommand(
        validAttestationId,
        validSponsorId
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.NOT_FOUND)
      }
    })

    it('should reject unauthorized sponsor', async () => {
      const command = new SubmitAttestationCommand(
        validAttestationId,
        'other-sponsor'
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_UNAUTHORIZED)
        expect(result.error.message).toContain('designated sponsor')
      }
    })

    it('should reject expired attestation', async () => {
      const mockAttestation = {
        id: { value: validAttestationId },
        sponsorId: { value: validSponsorId },
        isExpired: true,
      }
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockAttestation))

      const command = new SubmitAttestationCommand(
        validAttestationId,
        validSponsorId
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
        expect(result.error.message).toContain('expired')
      }
    })

    it('should handle domain sign errors', async () => {
      const mockAttestation = {
        id: { value: validAttestationId },
        sponsorId: { value: validSponsorId },
        isExpired: false,
        sign: vi.fn().mockReturnValue(
          Result.fail(new Error('Already signed'))
        ),
      }
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockAttestation))

      const command = new SubmitAttestationCommand(
        validAttestationId,
        validSponsorId
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
      }
    })

    it('should handle repository update errors', async () => {
      mockRepository.update = vi.fn().mockResolvedValue(
        Result.fail(new Error('Database error'))
      )

      const command = new SubmitAttestationCommand(
        validAttestationId,
        validSponsorId
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.PERSISTENCE_ERROR)
      }
    })
  })
})
