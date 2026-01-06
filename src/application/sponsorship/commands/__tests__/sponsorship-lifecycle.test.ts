/**
 * Sponsorship Lifecycle Command Handler Tests
 *
 * Comprehensive tests for sponsorship lifecycle commands:
 * - AcceptSponsorshipHandler
 * - RejectSponsorshipHandler
 * - TerminateSponsorshipHandler
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { AcceptSponsorshipCommand, AcceptSponsorshipHandler } from '../accept-sponsorship'
import { RejectSponsorshipCommand, RejectSponsorshipHandler } from '../reject-sponsorship'
import { TerminateSponsorshipCommand, TerminateSponsorshipHandler } from '../terminate-sponsorship'
import { Result } from '@/domain/shared/types'
import { UserId } from '@/domain/shared/value-objects/user-id'
import type { ISponsorshipRepository } from '@/domain/sponsorship/repositories/sponsorship-repository'
import { AppErrorCodes } from '@/application/shared/errors'

describe('AcceptSponsorshipHandler', () => {
  let handler: AcceptSponsorshipHandler
  let mockRepository: ISponsorshipRepository
  let validSponsorshipId: string
  let validSponsorId: string
  let validStudentId: string

  beforeEach(() => {
    validSponsorshipId = UserId.generate().value
    validSponsorId = UserId.generate().value
    validStudentId = UserId.generate().value

    const mockSponsorship = {
      id: { value: validSponsorshipId },
      sponsorId: { value: validSponsorId },
      studentId: { value: validStudentId },
      accept: vi.fn().mockReturnValue(Result.ok(undefined)),
    }

    mockRepository = {
      findById: vi.fn().mockResolvedValue(Result.ok(mockSponsorship)),
      findByStudentAndSponsor: vi.fn(),
      findByStudentId: vi.fn(),
      findBySponsorId: vi.fn(),
      findFlagged: vi.fn(),
      existsBetween: vi.fn(),
      exists: vi.fn(),
      save: vi.fn(),
      update: vi.fn().mockResolvedValue(Result.ok(undefined)),
      delete: vi.fn(),
      countByStudent: vi.fn(),
      countBySponsor: vi.fn(),
      getStats: vi.fn(),
    }

    handler = new AcceptSponsorshipHandler(mockRepository)
  })

  describe('execute', () => {
    it('should accept sponsorship successfully', async () => {
      const command = new AcceptSponsorshipCommand(validSponsorshipId, validSponsorId)

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      expect(mockRepository.update).toHaveBeenCalled()
    })

    it('should reject non-existent sponsorship', async () => {
      mockRepository.findById = vi.fn().mockResolvedValue(
        Result.fail(new Error('Not found'))
      )

      const command = new AcceptSponsorshipCommand(validSponsorshipId, validSponsorId)

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.NOT_FOUND)
      }
    })

    it('should reject unauthorized sponsor', async () => {
      const command = new AcceptSponsorshipCommand(validSponsorshipId, 'other-sponsor')

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_UNAUTHORIZED)
        expect(result.error.message).toContain('Only the sponsor')
      }
    })

    it('should handle domain accept errors', async () => {
      const mockSponsorship = {
        id: { value: validSponsorshipId },
        sponsorId: { value: validSponsorId },
        accept: vi.fn().mockReturnValue(
          Result.fail(new Error('Already accepted'))
        ),
      }
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockSponsorship))

      const command = new AcceptSponsorshipCommand(validSponsorshipId, validSponsorId)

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

      const command = new AcceptSponsorshipCommand(validSponsorshipId, validSponsorId)

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.PERSISTENCE_ERROR)
      }
    })
  })
})

describe('RejectSponsorshipHandler', () => {
  let handler: RejectSponsorshipHandler
  let mockRepository: ISponsorshipRepository
  let validSponsorshipId: string
  let validStudentId: string
  let validSponsorId: string

  beforeEach(() => {
    validSponsorshipId = UserId.generate().value
    validStudentId = UserId.generate().value
    validSponsorId = UserId.generate().value

    const mockSponsorship = {
      id: { value: validSponsorshipId },
      studentId: { value: validStudentId },
      sponsorId: { value: validSponsorId },
      decline: vi.fn().mockReturnValue(Result.ok(undefined)),
      addNotes: vi.fn(),
    }

    mockRepository = {
      findById: vi.fn().mockResolvedValue(Result.ok(mockSponsorship)),
      findByStudentAndSponsor: vi.fn(),
      findByStudentId: vi.fn(),
      findBySponsorId: vi.fn(),
      findFlagged: vi.fn(),
      existsBetween: vi.fn(),
      exists: vi.fn(),
      save: vi.fn(),
      update: vi.fn().mockResolvedValue(Result.ok(undefined)),
      delete: vi.fn(),
      countByStudent: vi.fn(),
      countBySponsor: vi.fn(),
      getStats: vi.fn(),
    }

    handler = new RejectSponsorshipHandler(mockRepository)
  })

  describe('execute', () => {
    it('should reject sponsorship successfully', async () => {
      const command = new RejectSponsorshipCommand(
        validSponsorshipId,
        validStudentId,
        'Not interested'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      expect(mockRepository.update).toHaveBeenCalled()
    })

    it('should reject non-existent sponsorship', async () => {
      mockRepository.findById = vi.fn().mockResolvedValue(
        Result.fail(new Error('Not found'))
      )

      const command = new RejectSponsorshipCommand(validSponsorshipId, validStudentId)

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.NOT_FOUND)
      }
    })

    it('should reject unauthorized student', async () => {
      const command = new RejectSponsorshipCommand(validSponsorshipId, 'other-student')

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_UNAUTHORIZED)
        expect(result.error.message).toContain('Only the student')
      }
    })

    it('should handle domain decline errors', async () => {
      const mockSponsorship = {
        id: { value: validSponsorshipId },
        studentId: { value: validStudentId },
        sponsorId: { value: validSponsorId },
        decline: vi.fn().mockReturnValue(
          Result.fail(new Error('Already declined'))
        ),
        addNotes: vi.fn(),
      }
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockSponsorship))

      const command = new RejectSponsorshipCommand(validSponsorshipId, validStudentId)

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
      }
    })
  })
})

describe('TerminateSponsorshipHandler', () => {
  let handler: TerminateSponsorshipHandler
  let mockRepository: ISponsorshipRepository
  let validSponsorshipId: string
  let validStudentId: string
  let validSponsorId: string

  beforeEach(() => {
    validSponsorshipId = UserId.generate().value
    validStudentId = UserId.generate().value
    validSponsorId = UserId.generate().value

    const mockSponsorship = {
      id: { value: validSponsorshipId },
      studentId: { value: validStudentId },
      sponsorId: { value: validSponsorId },
      revoke: vi.fn().mockReturnValue(Result.ok(undefined)),
      addNotes: vi.fn(),
    }

    mockRepository = {
      findById: vi.fn().mockResolvedValue(Result.ok(mockSponsorship)),
      findByStudentAndSponsor: vi.fn(),
      findByStudentId: vi.fn(),
      findBySponsorId: vi.fn(),
      findFlagged: vi.fn(),
      existsBetween: vi.fn(),
      exists: vi.fn(),
      save: vi.fn(),
      update: vi.fn().mockResolvedValue(Result.ok(undefined)),
      delete: vi.fn(),
      countByStudent: vi.fn(),
      countBySponsor: vi.fn(),
      getStats: vi.fn(),
    }

    handler = new TerminateSponsorshipHandler(mockRepository)
  })

  describe('execute', () => {
    it('should terminate sponsorship by student successfully', async () => {
      const command = new TerminateSponsorshipCommand(
        validSponsorshipId,
        validStudentId,
        'No longer needed'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      expect(mockRepository.update).toHaveBeenCalled()
    })

    it('should terminate sponsorship by sponsor successfully', async () => {
      const command = new TerminateSponsorshipCommand(
        validSponsorshipId,
        validSponsorId,
        'Financial constraints'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      expect(mockRepository.update).toHaveBeenCalled()
    })

    it('should reject non-existent sponsorship', async () => {
      mockRepository.findById = vi.fn().mockResolvedValue(
        Result.fail(new Error('Not found'))
      )

      const command = new TerminateSponsorshipCommand(validSponsorshipId, validStudentId)

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.NOT_FOUND)
      }
    })

    it('should reject unauthorized user', async () => {
      const command = new TerminateSponsorshipCommand(
        validSponsorshipId,
        'other-user' // Neither student nor sponsor
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_UNAUTHORIZED)
        expect(result.error.message).toContain('student or sponsor')
      }
    })

    it('should handle domain revoke errors', async () => {
      const mockSponsorship = {
        id: { value: validSponsorshipId },
        studentId: { value: validStudentId },
        sponsorId: { value: validSponsorId },
        revoke: vi.fn().mockReturnValue(
          Result.fail(new Error('Already revoked'))
        ),
        addNotes: vi.fn(),
      }
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockSponsorship))

      const command = new TerminateSponsorshipCommand(validSponsorshipId, validStudentId)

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

      const command = new TerminateSponsorshipCommand(validSponsorshipId, validStudentId)

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.PERSISTENCE_ERROR)
      }
    })

    it('should add termination reason to notes when provided', async () => {
      const mockSponsorship = {
        id: { value: validSponsorshipId },
        studentId: { value: validStudentId },
        sponsorId: { value: validSponsorId },
        revoke: vi.fn().mockReturnValue(Result.ok(undefined)),
        addNotes: vi.fn(),
      }
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockSponsorship))

      const command = new TerminateSponsorshipCommand(
        validSponsorshipId,
        validStudentId,
        'Reason for termination'
      )

      await handler.execute(command)

      expect(mockSponsorship.addNotes).toHaveBeenCalled()
    })
  })
})
