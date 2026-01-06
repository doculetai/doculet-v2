/**
 * TOTP Disable API Route
 *
 * POST /api/v2/auth/totp/disable - Disable TOTP for user
 */

import { NextRequest } from 'next/server'
import { z } from 'zod'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { DisableTotpCommand } from '@/application/auth/commands/disable-totp'
import {
  requireAuth,
  successResponse,
  handleError,
  validateBody,
} from '../../../_shared'

/**
 * TOTP disable request schema
 */
const disableTotpSchema = z.object({
  password: z.string().min(1, 'Password is required'),
})

/**
 * POST /api/v2/auth/totp/disable
 *
 * Disable two-factor authentication for the authenticated user.
 * Requires password verification for security.
 */
export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    const body = await req.json()
    const { password } = validateBody(disableTotpSchema, body)

    // Get IP address for audit logging
    const ipAddress =
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
      req.headers.get('x-real-ip') ??
      null

    const mediator = await getMediator()
    const command = new DisableTotpCommand(user.id, password, ipAddress ?? undefined)
    const result = await mediator.send(command)

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse(result.value)
  } catch (error) {
    return handleError(error)
  }
}

