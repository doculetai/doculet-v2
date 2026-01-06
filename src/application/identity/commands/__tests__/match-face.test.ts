/**
 * Match Face Command Tests
 *
 * Tests for the MatchFaceCommand handler.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { Result } from '@/domain/shared/types'
import { MatchFaceCommand, MatchFaceHandler } from '../match-face'
import type { IIdentityVerificationService } from '@/domain/identity/services'

describe('MatchFaceHandler', () => {
  let handler: MatchFaceHandler
  let mockIdentityService: IIdentityVerificationService

  beforeEach(() => {
    mockIdentityService = {
      isConfigured: vi.fn(() => true),
      verifyFace: vi.fn(),
      verifyBVN: vi.fn(),
      verifyNIN: vi.fn(),
    } as unknown as IIdentityVerificationService

    handler = new MatchFaceHandler(mockIdentityService)
  })

  describe('execute', () => {
    it('should match face against BVN successfully', async () => {
      // Base64 string must be at least 100 characters to pass validation
      const selfieBase64 = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AVN//2Q=='
      const bvn = '12345678901'

      vi.mocked(mockIdentityService.verifyFace).mockResolvedValue(
        Result.ok({
          verified: true,
          livenessScore: 95,
          faceMatchScore: 98,
          matchedAgainst: 'bvn',
        })
      )

      const command = new MatchFaceCommand(
        '123e4567-e89b-12d3-a456-426614174000',
        selfieBase64,
        bvn
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.matched).toBe(true)
        expect(result.value.livenessScore).toBe(95)
        expect(result.value.faceMatchScore).toBe(98)
        expect(result.value.matchedAgainst).toBe('bvn')
      }
    })

    it('should match face against NIN successfully', async () => {
      // Base64 string must be at least 100 characters to pass validation
      const selfieBase64 = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AVN//2Q=='
      const nin = '12345678901'

      vi.mocked(mockIdentityService.verifyFace).mockResolvedValue(
        Result.ok({
          verified: true,
          livenessScore: 95,
          faceMatchScore: 98,
          matchedAgainst: 'nin',
        })
      )

      const command = new MatchFaceCommand(
        '123e4567-e89b-12d3-a456-426614174000',
        selfieBase64,
        undefined,
        nin
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.matched).toBe(true)
        expect(result.value.matchedAgainst).toBe('nin')
      }
    })

    it('should fail if neither BVN nor NIN is provided', async () => {
      const command = new MatchFaceCommand(
        '123e4567-e89b-12d3-a456-426614174000',
        'data:image/jpeg;base64,/9j/4AAQSkZJRg=='
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.message).toContain('Either BVN or NIN')
      }
    })

    it('should fail if BVN is invalid', async () => {
      const command = new MatchFaceCommand(
        '123e4567-e89b-12d3-a456-426614174000',
        'data:image/jpeg;base64,/9j/4AAQSkZJRg==',
        'invalid-bvn'
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
    })

    it('should fail if face matching fails', async () => {
      vi.mocked(mockIdentityService.verifyFace).mockResolvedValue(
        Result.fail(new Error('Face does not match'))
      )

      const command = new MatchFaceCommand(
        '123e4567-e89b-12d3-a456-426614174000',
        'data:image/jpeg;base64,/9j/4AAQSkZJRg==',
        '12345678901'
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
    })
  })
})

