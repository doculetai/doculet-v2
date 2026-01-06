/**
 * Check Liveness Command Tests
 *
 * Tests for the CheckLivenessCommand handler.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { Result } from '@/domain/shared/types'
import { CheckLivenessCommand, CheckLivenessHandler } from '../check-liveness'
import type { IIdentityVerificationService } from '@/domain/identity/services'

describe('CheckLivenessHandler', () => {
  let handler: CheckLivenessHandler
  let mockIdentityService: IIdentityVerificationService

  beforeEach(() => {
    mockIdentityService = {
      isConfigured: vi.fn(() => true),
      verifyFace: vi.fn(),
      verifyBVN: vi.fn(),
      verifyNIN: vi.fn(),
    } as unknown as IIdentityVerificationService

    handler = new CheckLivenessHandler(mockIdentityService)
  })

  describe('execute', () => {
    it('should check liveness successfully', async () => {
      // Base64 string must be at least 100 characters to pass validation
      const selfieBase64 = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AVN//2Q=='

      vi.mocked(mockIdentityService.verifyFace).mockResolvedValue(
        Result.ok({
          verified: true,
          livenessScore: 95,
        })
      )

      const command = new CheckLivenessCommand(
        '123e4567-e89b-12d3-a456-426614174000',
        selfieBase64
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.isLive).toBe(true)
        expect(result.value.confidence).toBe(95)
      }

      expect(mockIdentityService.verifyFace).toHaveBeenCalledWith({
        selfieBase64,
      })
    })

    it('should fail if service is not configured', async () => {
      vi.mocked(mockIdentityService.isConfigured).mockReturnValue(false)

      const command = new CheckLivenessCommand(
        '123e4567-e89b-12d3-a456-426614174000',
        'data:image/jpeg;base64,/9j/4AAQSkZJRg=='
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.message).toContain('not configured')
      }
    })

    it('should fail if selfie image is invalid', async () => {
      const command = new CheckLivenessCommand(
        '123e4567-e89b-12d3-a456-426614174000',
        'invalid'
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.message).toContain('Invalid selfie')
      }
    })

    it('should fail if liveness check fails', async () => {
      vi.mocked(mockIdentityService.verifyFace).mockResolvedValue(
        Result.fail(new Error('Liveness check failed'))
      )

      const command = new CheckLivenessCommand(
        '123e4567-e89b-12d3-a456-426614174000',
        'data:image/jpeg;base64,/9j/4AAQSkZJRg=='
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
    })
  })
})

