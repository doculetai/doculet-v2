/**
 * Google OAuth API Route
 *
 * GET /api/v2/auth/google - Initiate Google OAuth flow
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createConsoleLogger } from '@/infrastructure/logging'

/**
 * Get the base URL for redirect links
 */
function getBaseUrl(req: NextRequest): string {
  const host = req.headers.get('host') ?? 'localhost:3000'
  const protocol = req.headers.get('x-forwarded-proto') ?? 'http'
  return `${protocol}://${host}`
}

// Helper function to create error redirect URL
function createErrorUrl(req: NextRequest, error: string): URL {
  const errorUrl = new URL('/auth/login', getBaseUrl(req))
  errorUrl.searchParams.set('error', error)
  return errorUrl
}

/**
 * GET /api/v2/auth/google
 *
 * Initiate Google OAuth sign-in flow.
 * Returns the OAuth URL to redirect the user to Google.
 */
export async function GET(req: NextRequest) {
  const logger = createConsoleLogger({ operation: 'GoogleOAuthInitiate' })
  const startTime = Date.now()

  logger.info('Google OAuth initiation requested', {
    method: req.method,
    url: req.url,
    redirectTo: req.nextUrl.searchParams.get('redirect_to'),
  })

  try {
    const supabase = await createClient()

    // Get redirect URL from query params or use default
    const redirectTo = req.nextUrl.searchParams.get('redirect_to') ?? '/student'
    const callbackUrl = `${getBaseUrl(req)}/api/v2/auth/google/callback?redirect_to=${encodeURIComponent(redirectTo)}`

    logger.debug('Initiating OAuth flow', {
      redirectTo,
      callbackUrl,
    })

    // Initiate OAuth flow with Supabase
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: callbackUrl,
        queryParams: {
          access_type: 'offline',
          prompt: 'consent',
        },
      },
    })

    if (error || !data.url) {
      const duration = Date.now() - startTime
      logger.error('Failed to initiate Google OAuth', error ?? undefined, {
        hasData: !!data,
        hasUrl: !!data?.url,
        duration,
      })
      // Redirect to login with error
      return NextResponse.redirect(createErrorUrl(req, 'oauth_failed'))
    }

    logger.info('Google OAuth URL generated successfully', {
      oauthUrl: data.url.substring(0, 50) + '...',
      duration: Date.now() - startTime,
    })

    // Redirect directly to Google OAuth
    return NextResponse.redirect(data.url)
  } catch (err) {
    const duration = Date.now() - startTime
    logger.error('Unexpected error initiating Google OAuth', err as Error, {
      duration,
    })
    // Redirect to login with error
    return NextResponse.redirect(createErrorUrl(req, 'oauth_unexpected_error'))
  }
}

