/**
 * Google OAuth Callback API Route
 *
 * GET /api/v2/auth/google/callback - Handle Google OAuth callback
 */

import { NextRequest, NextResponse } from 'next/server'
import { createServerClient, type CookieOptions } from '@supabase/ssr'
import type { Database } from '@/lib/supabase/database.types'
import { createConsoleLogger } from '@/infrastructure/logging'

/**
 * Get the base URL for redirect links
 */
function getBaseUrl(req: NextRequest): string {
  const host = req.headers.get('host') ?? 'localhost:3000'
  const protocol = req.headers.get('x-forwarded-proto') ?? 'http'
  return `${protocol}://${host}`
}

/**
 * Get default redirect path based on user role
 */
function getDefaultRedirectPath(role: string): string {
  const paths: Record<string, string> = {
    student: '/student',
    sponsor: '/sponsor',
    university: '/university',
    admin: '/admin',
  }
  return paths[role] || '/student'
}

/**
 * GET /api/v2/auth/google/callback
 *
 * Handle the OAuth callback from Google.
 * Supabase automatically exchanges the code for a session.
 * Redirects to the appropriate dashboard based on user role.
 *
 * IMPORTANT: This route must handle cookies manually to ensure
 * session cookies are properly set in the redirect response.
 */
export async function GET(req: NextRequest) {
  const logger = createConsoleLogger({ operation: 'GoogleOAuthCallback' })
  const startTime = Date.now()

  logger.info('Google OAuth callback received', {
    method: req.method,
    url: req.url,
    hasCode: !!req.nextUrl.searchParams.get('code'),
    hasError: !!req.nextUrl.searchParams.get('error'),
    redirectTo: req.nextUrl.searchParams.get('redirect_to'),
  })

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

  // Get the code and state from query params
  const code = req.nextUrl.searchParams.get('code')
  const error = req.nextUrl.searchParams.get('error')
  const redirectTo = req.nextUrl.searchParams.get('redirect_to') ?? '/student'

  // Handle OAuth errors
  if (error) {
    logger.error('OAuth error received from Google', undefined, {
      error,
      redirectTo,
      duration: Date.now() - startTime,
    })
    const errorUrl = new URL('/auth/login', getBaseUrl(req))
    errorUrl.searchParams.set('error', 'oauth_failed')
    errorUrl.searchParams.set('message', error)
    return NextResponse.redirect(errorUrl)
  }

  // If no code, redirect to login with error
  if (!code) {
    logger.error('No OAuth code received', undefined, {
      redirectTo,
      duration: Date.now() - startTime,
    })
    const errorUrl = new URL('/auth/login', getBaseUrl(req))
    errorUrl.searchParams.set('error', 'oauth_callback_failed')
    return NextResponse.redirect(errorUrl)
  }

  logger.debug('OAuth code received, proceeding with exchange', { codeLength: code.length })

  // Create response that we'll add cookies to
  const response = NextResponse.redirect(new URL(redirectTo, getBaseUrl(req)))

  // Create Supabase client that writes cookies to our response
  const supabase = createServerClient<Database>(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return req.cookies.getAll()
      },
      setAll(cookiesToSet: Array<{ name: string; value: string; options: CookieOptions }>) {
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options)
        })
      },
    },
  })

  try {
    // Exchange the code for a session - this sets cookies via setAll
    const exchangeStartTime = Date.now()
    logger.debug('Exchanging OAuth code for session')
    const { data: exchangeData, error: exchangeError } = await supabase.auth.exchangeCodeForSession(code)
    const exchangeDuration = Date.now() - exchangeStartTime

    if (exchangeError || !exchangeData.session) {
      logger.error('Failed to exchange OAuth code for session', exchangeError ?? undefined, {
        exchangeDuration,
        duration: Date.now() - startTime,
        hasSession: !!exchangeData.session,
      })
      const errorUrl = new URL('/auth/login', getBaseUrl(req))
      errorUrl.searchParams.set('error', 'oauth_session_failed')
      return NextResponse.redirect(errorUrl)
    }

    logger.debug('OAuth code exchanged successfully', {
      exchangeDuration,
      hasSession: !!exchangeData.session,
      hasUser: !!exchangeData.session.user,
    })

    // Get user from the exchanged session
    const user = exchangeData.session.user

    logger.info('User authenticated via Google OAuth', {
      userId: user.id,
      email: user.email,
      emailConfirmed: !!user.email_confirmed_at,
      hasMetadata: !!user.user_metadata,
    })

    // Extract Google profile data from user_metadata
    // Supabase automatically stores Google OAuth data in user_metadata
    const metadata = user.user_metadata || {}
    const googleName = metadata.full_name || metadata.name || ''
    const googleAvatar = metadata.avatar_url || metadata.picture || ''
    const emailVerified = metadata.email_verified || user.email_confirmed_at !== null

    logger.debug('Extracted Google profile data', {
      hasName: !!googleName,
      hasAvatar: !!googleAvatar,
      emailVerified,
      metadataKeys: Object.keys(metadata),
    })

    // Parse name into first and last name
    let firstName = metadata.given_name || ''
    let lastName = metadata.family_name || ''
    
    // If we only have full_name, try to split it
    if (!firstName && !lastName && googleName) {
      const nameParts = googleName.trim().split(/\s+/)
      if (nameParts.length > 0) {
        firstName = nameParts[0]
        lastName = nameParts.slice(1).join(' ') || ''
      }
      logger.debug('Split full name into first and last', {
        fullName: googleName,
        firstName,
        lastName,
      })
    }

    // Check if profile exists (try by email first, then auth_id if available)
    const profileCheckStartTime = Date.now()
    logger.debug('Checking for existing profile', { email: user.email })
    const { data: existingProfile, error: profileError } = await supabase
      .from('profiles')
      .select('id, role, first_name, last_name, avatar')
      .eq('email', user.email || '')
      .maybeSingle<{ id: string; role: 'student' | 'sponsor' | 'university' | 'admin' | null; first_name: string | null; last_name: string | null; avatar: string | null }>()
    const profileCheckDuration = Date.now() - profileCheckStartTime

    let profile: { id: string; role: 'student' | 'sponsor' | 'university' | 'admin' | null; first_name?: string | null; last_name?: string | null; avatar?: string | null } | null = existingProfile
    const isNewUser = !existingProfile || (profileError as { code?: string } | null)?.code === 'PGRST116' // PGRST116 = no rows returned

    logger.debug('Profile check completed', {
      profileCheckDuration,
      isNewUser,
      hasProfile: !!existingProfile,
      profileError: profileError?.code,
      existingRole: existingProfile?.role,
    })

    // Create or update profile with Google data
    if (isNewUser) {
      logger.info('Creating new profile for Google OAuth user', {
        email: user.email,
        firstName,
        lastName,
        hasAvatar: !!googleAvatar,
      })
      // Create new profile with Google data
      const profileId = crypto.randomUUID()
      const createStartTime = Date.now()
      const { data: newProfile, error: createError } = await supabase
        .from('profiles')
        .insert({
          id: profileId,
          email: user.email || '',
          first_name: firstName || null,
          last_name: lastName || null,
          avatar: googleAvatar || null,
          role: 'student', // Default role, can be changed during onboarding
          status: 'onboarding',
          onboarding: {
            emailVerified: emailVerified,
            profileCompleted: false,
            phoneVerified: false,
            identityVerified: false,
            roleSpecificCompleted: false,
          },
        })
        .select('id, role')
        .single()
      const createDuration = Date.now() - createStartTime

      if (createError) {
        logger.error('Failed to create profile', createError, {
          profileId,
          createDuration,
          duration: Date.now() - startTime,
        })
        // Continue anyway - user can complete profile later
      } else {
        logger.info('Profile created successfully', {
          profileId: newProfile.id,
          role: newProfile.role,
          createDuration,
        })
        profile = newProfile as typeof profile
      }
    } else if (existingProfile) {
      logger.debug('Updating existing profile with Google data', {
        profileId: existingProfile.id,
        existingFirstName: existingProfile.first_name,
        existingLastName: existingProfile.last_name,
        existingAvatar: existingProfile.avatar,
      })
      // Update existing profile with Google data if missing
      const updates: Record<string, unknown> = {}
      
      if (!existingProfile.first_name && firstName) {
        updates.first_name = firstName
      }
      if (!existingProfile.last_name && lastName) {
        updates.last_name = lastName
      }
      if (!existingProfile.avatar && googleAvatar) {
        updates.avatar = googleAvatar
      }

      if (Object.keys(updates).length > 0) {
        logger.info('Updating profile with Google data', {
          profileId: existingProfile.id,
          updates,
        })
        const updateStartTime = Date.now()
        const { error: updateError } = await supabase
          .from('profiles')
          .update(updates)
          .eq('email', user.email || '')
        const updateDuration = Date.now() - updateStartTime

        if (updateError) {
          logger.error('Failed to update profile', updateError, {
            profileId: existingProfile.id,
            updateDuration,
            updates,
          })
        } else {
          logger.debug('Profile updated successfully', {
            profileId: existingProfile.id,
            updateDuration,
            updates,
          })
        }
      } else {
        logger.debug('No profile updates needed', {
          profileId: existingProfile.id,
        })
      }
    }

    // Determine redirect path
    const finalRedirectPath = isNewUser && req.nextUrl.searchParams.get('redirect_to')
      ? redirectTo
      : profile?.role
        ? getDefaultRedirectPath(profile.role)
        : redirectTo

    logger.info('Google OAuth callback completed successfully', {
      userId: user.id,
      profileId: profile?.id,
      userRole: profile?.role,
      finalRedirectPath,
      isNewUser,
      totalDuration: Date.now() - startTime,
    })

    // Update the redirect URL with the final path
    const redirectUrl = new URL(finalRedirectPath, getBaseUrl(req))
    redirectUrl.searchParams.set('oauth', 'success')

    // Create new response with same cookies
    const finalResponse = NextResponse.redirect(redirectUrl)
    response.cookies.getAll().forEach((cookie) => {
      finalResponse.cookies.set(cookie.name, cookie.value, {
        path: '/',
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
      })
    })

    return finalResponse
  } catch (err) {
    const duration = Date.now() - startTime
    logger.error('Unexpected error in Google OAuth callback', err as Error, {
      duration,
      code: req.nextUrl.searchParams.get('code') ? 'present' : 'missing',
      redirectTo,
    })
    const errorUrl = new URL('/auth/login', getBaseUrl(req))
    errorUrl.searchParams.set('error', 'oauth_unexpected_error')
    return NextResponse.redirect(errorUrl)
  }
}

