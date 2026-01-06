/**
 * Password Reset Request API Route
 *
 * POST /api/v2/auth/password-reset - Request password reset
 *
 * Uses the SupabasePasswordResetCommand via clean architecture pattern.
 */

import { NextRequest } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { Result } from '@/domain/shared/types'
import { SupabasePasswordResetCommand } from '@/application/auth/commands'
import { SupabasePasswordResetHandler } from '@/application/auth/commands/supabase-password-reset'
import { createPasswordResetService } from '@/infrastructure/auth'
import {
  successResponse,
  handleError,
  validateBody,
} from '../../_shared'

/**
 * Password reset request schema
 */
const passwordResetSchema = z.object({
  email: z.string().email('Invalid email format').toLowerCase(),
})

/**
 * Get the base URL for redirect links
 */
function getBaseUrl(req: NextRequest): string {
  const host = req.headers.get('host') ?? 'localhost:3000'
  const protocol = host.includes('localhost') ? 'http' : 'https'
  return `${protocol}://${host}`
}

/**
 * POST /api/v2/auth/password-reset
 *
 * Request a password reset email.
 * Uses the SupabasePasswordResetCommand via clean architecture pattern.
 * The link expires after 1 hour.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { email } = validateBody(passwordResetSchema, body)

    // Create dependencies
    const supabase = await createClient()

    // Create service adapter
    const passwordResetService = createPasswordResetService(supabase)

    // Create handler and execute command
    const handler = new SupabasePasswordResetHandler(passwordResetService)
    const command = new SupabasePasswordResetCommand(
      email,
      `${getBaseUrl(req)}/auth/reset-password`
    )

    const result = await handler.execute(command)

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    // Return success response
    return successResponse({
      message: result.value.message,
      expiresInMinutes: result.value.expiresInMinutes,
    })
  } catch (error) {
    return handleError(error)
  }
}
