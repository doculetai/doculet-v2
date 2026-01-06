/**
 * TOTP Setup API Route
 *
 * POST /api/v2/auth/totp/setup - Generate TOTP secret and QR code
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { EnableTotpCommand } from '@/application/auth/commands/enable-totp'
import {
  requireAuth,
  successResponse,
  handleError,
} from '../../../_shared'

/**
 * POST /api/v2/auth/totp/setup
 *
 * Generate a TOTP secret and QR code for setting up two-factor authentication.
 * Returns the secret, QR code URI, and backup codes.
 */
export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req)

    // Get IP address for audit logging
    const ipAddress =
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
      req.headers.get('x-real-ip') ??
      null

    const mediator = await getMediator()
    const command = new EnableTotpCommand(user.id, ipAddress ?? undefined)
    const result = await mediator.send(command)

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse(result.value)
  } catch (error) {
    return handleError(error)
  }
}

