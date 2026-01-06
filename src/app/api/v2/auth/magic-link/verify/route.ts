/**
 * Magic Link Verify API Route
 *
 * GET /api/v2/auth/magic-link/verify - Verify magic link token
 */

import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import {
  handleError,
  validateQuery,
  errorResponse,
} from '../../../_shared'

/**
 * Magic link verify query schema
 */
const verifySchema = z.object({
  token: z.string().min(1, 'Token is required'),
  type: z.enum(['magiclink', 'recovery', 'signup', 'invite']).default('magiclink'),
})

/**
 * GET /api/v2/auth/magic-link/verify
 *
 * Verify a magic link token and establish a session.
 * Redirects to the app on success, or shows an error page on failure.
 */
export async function GET(req: NextRequest) {
  try {
    const params = validateQuery(verifySchema, req.nextUrl.searchParams)

    const supabase = await createClient()

    // Exchange the token for a session
    const { data, error } = await supabase.auth.verifyOtp({
      token_hash: params.token,
      type: params.type,
    })

    if (error) {
      if (error.message.includes('expired')) {
        return errorResponse('Magic link has expired. Please request a new one.', 'MAGIC_LINK_EXPIRED', 410)
      }
      if (error.message.includes('invalid') || error.message.includes('not found')) {
        return errorResponse('Invalid or already used magic link.', 'INVALID_MAGIC_LINK', 400)
      }
      return handleError(error)
    }

    if (!data.session || !data.user) {
      return errorResponse('Failed to verify magic link.', 'VERIFICATION_FAILED', 400)
    }

    // Get user profile
    const { data: profile } = await supabase
      .from('profiles')
      .select('id, role, email_verified, first_name, last_name, onboarding_completed')
      .eq('auth_id', data.user.id)
      .single<{
        id: string
        role: 'student' | 'sponsor' | 'university' | 'admin' | null
        email_verified: boolean | null
        first_name: string | null
        last_name: string | null
        onboarding_completed: boolean | null
      }>()

    // Update email_verified status if not already verified
    if (profile && !profile.email_verified) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (supabase.from('profiles') as any)
        .update({ email_verified: true, updated_at: new Date().toISOString() })
        .eq('id', profile.id)
    }

    // Redirect to the app dashboard
    const redirectUrl = new URL('/dashboard', getBaseUrl(req))
    return NextResponse.redirect(redirectUrl)
  } catch (_error) {
    // On error, redirect to login with error message
    const redirectUrl = new URL('/auth/login', getBaseUrl(req))
    redirectUrl.searchParams.set('error', 'magic_link_failed')
    return NextResponse.redirect(redirectUrl)
  }
}

/**
 * Get the base URL for redirects
 */
function getBaseUrl(req: NextRequest): string {
  const host = req.headers.get('host') ?? 'localhost:3000'
  const protocol = host.includes('localhost') ? 'http' : 'https'
  return `${protocol}://${host}`
}
