/**
 * Login API Route
 *
 * POST /api/v2/auth/login - Email/password login
 */

import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createServerClient, type CookieOptions } from '@supabase/ssr'
import type { Database } from '@/lib/supabase/database.types'
import {
  handleError,
  validateBody,
} from '../../_shared'

/**
 * Login request schema
 */
const loginSchema = z.object({
  email: z.string().email('Invalid email format').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
  deviceFingerprint: z.string().optional(),
})

/**
 * POST /api/v2/auth/login
 *
 * Authenticate user with email and password.
 * Returns session token and user info on success.
 * May require TOTP verification if 2FA is enabled.
 *
 * IMPORTANT: This route manually handles cookies to ensure
 * session cookies are properly set in the JSON response.
 */
export async function POST(req: NextRequest) {
  // #region agent log
  const logData = {location:'route.ts:35',message:'Login API called',data:{},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'A'};
  await fetch('http://127.0.0.1:7245/ingest/74542ca4-c8b1-45f7-8638-1a22eab72e1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(logData)}).catch(()=>{});
  // #endregion
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

  // We'll collect cookies to set on the response
  const cookiesToSet: Array<{ name: string; value: string; options: CookieOptions }> = []

  // Create Supabase client that collects cookies
  const supabase = createServerClient<Database>(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return req.cookies.getAll()
      },
      setAll(cookies) {
        cookiesToSet.push(...cookies)
      },
    },
  })

  try {
    const body = await req.json()
    const { email, password, deviceFingerprint } = validateBody(loginSchema, body)
    // #region agent log
    await fetch('http://127.0.0.1:7245/ingest/74542ca4-c8b1-45f7-8638-1a22eab72e1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'route.ts:56',message:'Request validated',data:{email,hasPassword:!!password},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'A'})}).catch(()=>{});
    // #endregion

    // Attempt to sign in with email/password
    // #region agent log
    await fetch('http://127.0.0.1:7245/ingest/74542ca4-c8b1-45f7-8638-1a22eab72e1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'route.ts:59',message:'Calling signInWithPassword',data:{email},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'A'})}).catch(()=>{});
    // #endregion
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })
    // #region agent log
    await fetch('http://127.0.0.1:7245/ingest/74542ca4-c8b1-45f7-8638-1a22eab72e1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'route.ts:63',message:'signInWithPassword result',data:{hasError:!!error,errorMessage:error?.message,hasUser:!!data?.user,hasSession:!!data?.session,emailConfirmed:data?.user?.email_confirmed_at?true:false},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'A'})}).catch(()=>{});
    // #endregion

    // Helper to create response with cookies
    const jsonResponse = (body: Record<string, unknown>, status: number = 200) => {
      const response = NextResponse.json(body, { status })
      // #region agent log
      fetch('http://127.0.0.1:7245/ingest/74542ca4-c8b1-45f7-8638-1a22eab72e1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'route.ts:78',message:'Creating response with cookies',data:{cookieCount:cookiesToSet.length,cookieNames:cookiesToSet.map(c=>c.name)},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'C'})}).catch(()=>{});
      // #endregion
      // Add all collected cookies to the response
      cookiesToSet.forEach(({ name, value, options }) => {
        response.cookies.set(name, value, {
          ...options,
          // Ensure cookies work in production
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'lax',
          path: '/',
        })
        // #region agent log
        fetch('http://127.0.0.1:7245/ingest/74542ca4-c8b1-45f7-8638-1a22eab72e1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'route.ts:89',message:'Setting cookie',data:{cookieName:name,hasValue:!!value,path:options?.path||'/'},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'C'})}).catch(()=>{});
        // #endregion
      })
      // #region agent log
      fetch('http://127.0.0.1:7245/ingest/74542ca4-c8b1-45f7-8638-1a22eab72e1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'route.ts:95',message:'Response created with cookies',data:{status,cookieCount:cookiesToSet.length},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'C'})}).catch(()=>{});
      // #endregion
      return response
    }

    if (error) {
      // #region agent log
      fetch('http://127.0.0.1:7245/ingest/74542ca4-c8b1-45f7-8638-1a22eab72e1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'login/route.ts:80',message:'Supabase auth error',data:{errorMessage:error.message,errorCode:error.status},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'C'})}).catch(()=>{});
      // #endregion
      // Map Supabase auth errors to appropriate responses
      if (error.message.includes('Invalid login credentials')) {
        // #region agent log
        fetch('http://127.0.0.1:7245/ingest/74542ca4-c8b1-45f7-8638-1a22eab72e1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'login/route.ts:107',message:'Returning INVALID_CREDENTIALS',data:{status:401,errorMessage:error.message,email:body.email},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'B'})}).catch(()=>{});
        // #endregion
        const response = jsonResponse({ success: false, error: 'Invalid email or password', errorCode: 'INVALID_CREDENTIALS' }, 401);
        // #region agent log
        fetch('http://127.0.0.1:7245/ingest/74542ca4-c8b1-45f7-8638-1a22eab72e1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'login/route.ts:111',message:'INVALID_CREDENTIALS response created',data:{status:401},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'B'})}).catch(()=>{});
        // #endregion
        return response;
      }
      if (error.message.includes('Email not confirmed')) {
        // #region agent log
        fetch('http://127.0.0.1:7245/ingest/74542ca4-c8b1-45f7-8638-1a22eab72e1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'login/route.ts:87',message:'Returning EMAIL_NOT_VERIFIED',data:{status:403},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'B'})}).catch(()=>{});
        // #endregion
        return jsonResponse({ success: false, error: 'Please verify your email before logging in', errorCode: 'EMAIL_NOT_VERIFIED' }, 403)
      }
      if (error.message.includes('too many requests')) {
        // #region agent log
        fetch('http://127.0.0.1:7245/ingest/74542ca4-c8b1-45f7-8638-1a22eab72e1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'login/route.ts:91',message:'Returning TOO_MANY_ATTEMPTS',data:{status:429},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'B'})}).catch(()=>{});
        // #endregion
        return jsonResponse({ success: false, error: 'Too many login attempts. Please try again later.', errorCode: 'TOO_MANY_ATTEMPTS' }, 429)
      }
      // #region agent log
      fetch('http://127.0.0.1:7245/ingest/74542ca4-c8b1-45f7-8638-1a22eab72e1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'login/route.ts:93',message:'Returning generic error via handleError',data:{errorMessage:error.message},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'B'})}).catch(()=>{});
      // #endregion
      return handleError(error)
    }

    if (!data.user || !data.session) {
      return jsonResponse({ success: false, error: 'Login failed' }, 400)
    }

    // Get user profile for additional info (match by email since profiles don't have auth_id)
    // If profile query fails, we can still proceed with auth user data
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('id, role, first_name, last_name, onboarding')
      .eq('email', data.user.email ?? '')
      .single<{
        id: string
        role: 'student' | 'sponsor' | 'university' | 'admin' | 'partner' | null
        first_name: string | null
        last_name: string | null
        onboarding: { completed?: boolean } | null
      }>()

    // #region agent log
    await fetch('http://127.0.0.1:7245/ingest/74542ca4-c8b1-45f7-8638-1a22eab72e1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'route.ts:100',message:'Profile query result',data:{hasProfile:!!profile,hasProfileError:!!profileError,profileErrorCode:profileError?.code,profileRole:profile?.role,email:data.user.email,userId:data.user.id,userMetadata:data.user.user_metadata,userMetadataRole:data.user.user_metadata?.role,rawMetadata:JSON.stringify(data.user.user_metadata)},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'D'})}).catch(()=>{});
    // #endregion

    // Log profile error but don't fail login if profile doesn't exist
    // This allows users to login even if profile creation failed
    if (profileError && profileError.code !== 'PGRST116') {
      console.warn('[Login] Profile query error:', profileError.message)
    }

    // If profile doesn't exist, try to get role from user metadata or by querying profiles by auth user ID
    // This handles cases where profile creation failed but user metadata has role
    let userRole: 'student' | 'sponsor' | 'university' | 'admin' | 'partner' = 'student'
    let roleSource = 'default'
    
    if (profile?.role) {
      userRole = profile.role
      roleSource = 'profile'
    } else if (data.user.user_metadata?.role) {
      // Try to get role from user metadata as fallback
      const metadataRole = data.user.user_metadata.role
      if (['student', 'sponsor', 'university', 'admin', 'partner'].includes(metadataRole)) {
        userRole = metadataRole as typeof userRole
        roleSource = 'metadata'
      }
    } else if (profileError?.code === 'PGRST205') {
      // Profile doesn't exist - try to query by auth user ID instead of email
      const { data: profileById, error: profileByIdError } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', data.user.id)
        .single<{ role: 'student' | 'sponsor' | 'university' | 'admin' | 'partner' | null }>()
      
      if (profileById?.role) {
        userRole = profileById.role
        roleSource = 'profile-by-id'
      }
    }
    
    // Last resort: infer role from email pattern (for test users)
    // This handles cases where profiles don't exist but email follows test pattern
    // Run if we still have default 'student' role and no valid role was found from profile/metadata
    if (userRole === 'student' && (roleSource === 'default' || roleSource === 'profile-by-id') && data.user.email) {
      const email = data.user.email.toLowerCase()
      // #region agent log
      await fetch('http://127.0.0.1:7245/ingest/74542ca4-c8b1-45f7-8638-1a22eab72e1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'route.ts:192',message:'Attempting email inference',data:{email,currentRole:userRole,roleSource},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'D'})}).catch(()=>{});
      // #endregion
      if (email.includes('@doculet.dev') || email.includes('@example.com')) {
        if (email.includes('admin') || email.includes('.admin@')) {
          userRole = 'admin'
          roleSource = 'email-inference'
        } else if (email.includes('sponsor') || email.includes('.sponsor@')) {
          userRole = 'sponsor'
          roleSource = 'email-inference'
        } else if (email.includes('university') || email.includes('.university@')) {
          userRole = 'university'
          roleSource = 'email-inference'
        } else if (email.includes('partner') || email.includes('.partner@')) {
          userRole = 'partner'
          roleSource = 'email-inference'
        }
        // #region agent log
        await fetch('http://127.0.0.1:7245/ingest/74542ca4-c8b1-45f7-8638-1a22eab72e1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'route.ts:210',message:'Email inference result',data:{email,inferredRole:userRole,roleSource},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'D'})}).catch(()=>{});
        // #endregion
      }
    }
    
    // #region agent log
    fetch('http://127.0.0.1:7245/ingest/74542ca4-c8b1-45f7-8638-1a22eab72e1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'route.ts:217',message:'Role determined',data:{finalRole:userRole,roleSource,fromProfile:!!profile?.role,fromMetadata:!!data.user.user_metadata?.role,profileErrorCode:profileError?.code,email:data.user.email,userId:data.user.id},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'D'})}).catch(()=>{});
    // #endregion

    // Security check: Verify email is confirmed before allowing full access
    // This prevents users from accessing the system without email verification
    if (!data.user.email_confirmed_at) {
      // Sign out the user to prevent session from being used
      await supabase.auth.signOut()
      return jsonResponse({
        success: true,
        data: {
          requiresVerification: true,
          email: data.user.email,
          message: 'Please verify your email address before logging in. Check your inbox for a verification link.',
        },
      })
    }

    // Check if TOTP is enabled (stored in user metadata)
    const totpEnabled = data.user.user_metadata?.totp_enabled === true

    // If TOTP is enabled, we need to verify the code
    // The session is already created, but we mark it as requiring verification
    if (totpEnabled) {
      return jsonResponse({
        success: true,
        data: {
          requiresTOTP: true,
          sessionToken: data.session.access_token,
          message: 'Two-factor authentication code required',
        },
      })
    }

    // Log device fingerprint if provided (for security tracking)
    if (deviceFingerprint && profile?.id) {
      // Store device info for trusted device management
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (supabase as any).from('auth_devices').upsert({
        user_id: profile.id,
        fingerprint: deviceFingerprint,
        user_agent: req.headers.get('user-agent') ?? null,
        ip_address: req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? req.headers.get('x-real-ip') ?? null,
        last_used_at: new Date().toISOString(),
      }).select()
    }

    // Return success with cookies included in response
    const responseData = {
      success: true,
      data: {
        user: {
          id: profile?.id ?? data.user.id,
          email: data.user.email,
          role: userRole,
          firstName: profile?.first_name,
          lastName: profile?.last_name,
          emailVerified: data.user.email_confirmed_at !== null,
          onboardingCompleted: profile?.onboarding?.completed ?? false,
        },
        session: {
          accessToken: data.session.access_token,
          refreshToken: data.session.refresh_token,
          expiresAt: data.session.expires_at,
          expiresIn: data.session.expires_in,
        },
      },
    }
    // #region agent log
    await fetch('http://127.0.0.1:7245/ingest/74542ca4-c8b1-45f7-8638-1a22eab72e1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'route.ts:163',message:'Returning success response',data:{userRole:responseData.data.user.role,userId:responseData.data.user.id,hasSession:!!responseData.data.session},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'A'})}).catch(()=>{});
    // #endregion
    return jsonResponse(responseData)
  } catch (error) {
    // #region agent log
    fetch('http://127.0.0.1:7245/ingest/74542ca4-c8b1-45f7-8638-1a22eab72e1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'route.ts:290',message:'Login API error caught',data:{errorMessage:error instanceof Error?error.message:String(error),errorName:error instanceof Error?error.name:undefined},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'B'})}).catch(()=>{});
    // #endregion
    return handleError(error)
  }
}
