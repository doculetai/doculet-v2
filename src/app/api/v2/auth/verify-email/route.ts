/**
 * Email Verification API Route
 *
 * GET /api/v2/auth/verify-email - Verify email with token
 *
 * Uses the VerifyEmailCommand via clean architecture pattern.
 */

import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { Result } from '@/domain/shared/types'
import { VerifyEmailCommand } from '@/application/auth/commands'
import { VerifyEmailHandler } from '@/application/auth/commands/verify-email'
import {
  createEmailVerificationService,
  createProfileVerificationService,
} from '@/infrastructure/auth'
import { validateQuery } from '../../_shared'

/**
 * Email verification query schema
 */
const verifyEmailSchema = z.object({
  token: z.string().min(1, 'Token is required'),
  type: z.enum(['signup', 'email_change']).default('signup'),
})

/**
 * Get the base URL for redirects
 */
function getBaseUrl(req: NextRequest): string {
  const host = req.headers.get('host') ?? 'localhost:3000'
  const protocol = host.includes('localhost') ? 'http' : 'https'
  return `${protocol}://${host}`
}

/**
 * Redirect to login page with error parameter
 */
function redirectWithError(req: NextRequest, errorCode: string): NextResponse {
  const redirectUrl = new URL('/auth/login', getBaseUrl(req))
  redirectUrl.searchParams.set('error', errorCode)
  return NextResponse.redirect(redirectUrl)
}

/**
 * GET /api/v2/auth/verify-email
 *
 * Verify a user's email address using the token from the confirmation email.
 * Uses the VerifyEmailCommand via clean architecture pattern.
 * Updates the profile and redirects to the app.
 */
export async function GET(req: NextRequest) {
  try {
    const params = validateQuery(verifyEmailSchema, req.nextUrl.searchParams)

    // Create dependencies
    const supabase = await createClient()

    // Create service adapters
    const emailVerificationService = createEmailVerificationService(supabase)
    const profileService = createProfileVerificationService(supabase)

    // Create handler and execute command
    const handler = new VerifyEmailHandler(emailVerificationService, profileService)
    const command = new VerifyEmailCommand(
      params.token,
      params.type,
      `${getBaseUrl(req)}/auth/email-verified`
    )

    const result = await handler.execute(command)

    if (Result.isErr(result)) {
      const error = result.error

      // Map error codes to redirect error codes
      if (error.code === 'TOKEN_EXPIRED') {
        return redirectWithError(req, 'email_verification_expired')
      }
      if (error.code === 'TOKEN_INVALID') {
        return redirectWithError(req, 'invalid_verification_token')
      }
      return redirectWithError(req, 'verification_failed')
    }

    // Redirect to success page
    const redirectUrl = new URL('/auth/email-verified', getBaseUrl(req))
    redirectUrl.searchParams.set('success', 'true')
    return NextResponse.redirect(redirectUrl)
  } catch (_error) {
    return redirectWithError(req, 'verification_failed')
  }
}
