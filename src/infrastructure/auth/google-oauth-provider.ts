/**
 * Google OAuth Provider
 *
 * Handles Google OAuth integration for sign-in.
 * Works alongside Supabase Auth for a seamless experience.
 */

import { Result } from '@/domain/shared/types'
import type { SupabaseClient } from '@supabase/supabase-js'
import { AuthError, AuthErrorCodes } from './types'

/**
 * Google user profile
 */
export interface GoogleProfile {
  readonly id: string
  readonly email: string
  readonly name: string
  readonly givenName: string
  readonly familyName: string
  readonly picture: string
  readonly verifiedEmail: boolean
}

/**
 * OAuth callback result
 */
export interface OAuthCallbackResult {
  readonly userId: string
  readonly email: string
  readonly profile: GoogleProfile
  readonly isNewUser: boolean
}

/**
 * Google OAuth provider interface
 */
export interface IGoogleOAuthProvider {
  getAuthorizationUrl(redirectUri: string, state?: string): string
  handleCallback(code: string, redirectUri: string): Promise<Result<OAuthCallbackResult, AuthError>>
  getUserProfile(accessToken: string): Promise<Result<GoogleProfile, AuthError>>
}

/**
 * Google OAuth provider implementation using Supabase
 */
export class GoogleOAuthProvider implements IGoogleOAuthProvider {
  private readonly client: SupabaseClient
  private readonly clientId: string
  private readonly clientSecret: string

  constructor(
    client: SupabaseClient,
    clientId?: string,
    clientSecret?: string
  ) {
    this.client = client
    this.clientId = clientId ?? process.env.GOOGLE_CLIENT_ID ?? ''
    this.clientSecret = clientSecret ?? process.env.GOOGLE_CLIENT_SECRET ?? ''
  }

  /**
   * Check if OAuth is configured
   */
  isConfigured(): boolean {
    return Boolean(this.clientId && this.clientSecret)
  }

  /**
   * Get the Google authorization URL
   * Note: This is typically handled by Supabase, but provided for custom flows
   */
  getAuthorizationUrl(redirectUri: string, state?: string): string {
    const params = new URLSearchParams({
      client_id: this.clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: 'openid email profile',
      access_type: 'offline',
      prompt: 'consent',
    })

    if (state) {
      params.set('state', state)
    }

    return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`
  }

  /**
   * Handle OAuth callback
   * Note: This is typically handled by Supabase, but provided for custom flows
   */
  async handleCallback(
    code: string,
    redirectUri: string
  ): Promise<Result<OAuthCallbackResult, AuthError>> {
    try {
      // Exchange code for tokens
      const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          code,
          client_id: this.clientId,
          client_secret: this.clientSecret,
          redirect_uri: redirectUri,
          grant_type: 'authorization_code',
        }),
      })

      if (!tokenResponse.ok) {
        const errorData = await tokenResponse.json()
        console.error('[GoogleOAuthProvider] Token exchange failed:', errorData)
        return Result.fail(
          new AuthError('Failed to exchange authorization code', AuthErrorCodes.OAUTH_ERROR)
        )
      }

      const tokens = await tokenResponse.json()
      const accessToken = tokens.access_token as string

      // Get user profile
      const profileResult = await this.getUserProfile(accessToken)
      if (!Result.isOk(profileResult)) {
        return profileResult
      }

      const profile = profileResult.value

      // Check if user exists in Supabase
      const { data: existingUser, error: lookupError } = await this.client.auth.admin.getUserById(
        profile.id
      )

      let userId: string
      let isNewUser = false

      if (lookupError || !existingUser.user) {
        // Create new user via Supabase Auth
        // Note: In practice, Supabase handles this automatically via signInWithOAuth
        userId = profile.id
        isNewUser = true
      } else {
        userId = existingUser.user.id
      }

      return Result.ok({
        userId,
        email: profile.email,
        profile,
        isNewUser,
      })
    } catch (error) {
      console.error('[GoogleOAuthProvider] handleCallback error:', error)
      return Result.fail(
        new AuthError(
          error instanceof Error ? error.message : 'OAuth callback failed',
          AuthErrorCodes.OAUTH_ERROR
        )
      )
    }
  }

  /**
   * Get user profile from Google
   */
  async getUserProfile(accessToken: string): Promise<Result<GoogleProfile, AuthError>> {
    try {
      const response = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      })

      if (!response.ok) {
        return Result.fail(
          new AuthError('Failed to get user profile from Google', AuthErrorCodes.OAUTH_ERROR)
        )
      }

      const data = await response.json()

      return Result.ok({
        id: data.id,
        email: data.email,
        name: data.name,
        givenName: data.given_name,
        familyName: data.family_name,
        picture: data.picture,
        verifiedEmail: data.verified_email,
      })
    } catch (error) {
      console.error('[GoogleOAuthProvider] getUserProfile error:', error)
      return Result.fail(
        new AuthError(
          error instanceof Error ? error.message : 'Failed to get user profile',
          AuthErrorCodes.OAUTH_ERROR
        )
      )
    }
  }
}

/**
 * Create a Google OAuth provider instance
 */
export function createGoogleOAuthProvider(
  client: SupabaseClient,
  clientId?: string,
  clientSecret?: string
): GoogleOAuthProvider {
  return new GoogleOAuthProvider(client, clientId, clientSecret)
}
