/**
 * TOTP Verify API Route
 *
 * POST /api/v2/auth/totp/verify - Verify TOTP code and enable 2FA
 */

import { NextRequest } from 'next/server'
import { z } from 'zod'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { VerifyTotpCommand } from '@/application/auth/commands/verify-totp'
import {
  requireAuth,
  successResponse,
  handleError,
  validateBody,
  errorResponse,
} from '../../../_shared'

/**
 * TOTP verify request schema
 */
const verifyTotpSchema = z.object({
  code: z.string().length(6, 'Code must be 6 digits').regex(/^\d{6}$/, 'Code must contain only digits'),
  pendingSessionToken: z.string().optional(),
  isSetupVerification: z.boolean().default(false),
})

/**
 * POST /api/v2/auth/totp/verify
 *
 * Verify a TOTP code. Can be used for:
 * - Initial setup verification (enables 2FA)
 * - Login verification (completes authentication)
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { code, pendingSessionToken, isSetupVerification } = validateBody(verifyTotpSchema, body)

    // For setup verification, require authentication
    // For login verification, pendingSessionToken is required
    if (isSetupVerification) {
      const user = await requireAuth(req)

      const mediator = await getMediator()
      const command = new VerifyTotpCommand(
        '', // No pending session token for setup
        code,
        true, // isSetupVerification
        user.id
      )
      const result = await mediator.send(command)

      if (Result.isErr(result)) {
        return handleError(result.error)
      }

      return successResponse(result.value)
    } else {
      // Login verification - requires pending session token
      if (!pendingSessionToken) {
        return errorResponse('Pending session token is required for login verification', 'VALIDATION_ERROR', 400)
      }

      const mediator = await getMediator()
      const command = new VerifyTotpCommand(pendingSessionToken, code, false)
      const result = await mediator.send(command)

      if (Result.isErr(result)) {
        return handleError(result.error)
      }

      return successResponse(result.value)
    }
  } catch (error) {
    return handleError(error)
  }
}

