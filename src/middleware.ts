/**
 * Next.js Middleware
 *
 * Handles:
 * 1. Rate limiting for API routes
 * 2. Authentication for protected routes
 * 3. Security headers for all responses
 * 4. Request logging
 */

import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { getRateLimiterForPath, getRateLimitKey } from '@/lib/rate-limit'
import { getSecurityHeaders, getCORSHeaders, getCacheHeaders } from '@/lib/security/headers'

// ============================================================================
// Configuration
// ============================================================================

/** Routes that require authentication */
const PROTECTED_ROUTES = [
  '/dashboard',
  '/documents',
  '/verifications',
  '/wallet',
  '/settings',
  '/student',
  '/sponsor',
  '/university',
  '/admin',
  '/partner',
]

/** API routes that require authentication */
const PROTECTED_API_ROUTES = [
  '/api/v2/documents',
  '/api/v2/verifications',
  '/api/v2/wallet',
  '/api/v2/subscriptions',
  '/api/v2/sponsorships',
  '/api/v2/applications',
  '/api/v2/banking',
  '/api/v2/notifications',
  '/api/v2/users/me',
]

/** Routes that are public (no auth required) */
const PUBLIC_ROUTES = [
  '/',
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/verify-email',
  '/share',
  '/invite',
]

/** API routes that are public */
const PUBLIC_API_ROUTES = [
  '/api/v2/health',
  '/api/auth',
  '/api/v2/auth', // OAuth callbacks and auth endpoints
  '/api/webhooks',
]

// ============================================================================
// Helpers
// ============================================================================

function isPublicRoute(pathname: string): boolean {
  return PUBLIC_ROUTES.some(route => pathname === route || pathname.startsWith(route + '/'))
}

function isProtectedRoute(pathname: string): boolean {
  return PROTECTED_ROUTES.some(route => pathname.startsWith(route))
}

function isProtectedApiRoute(pathname: string): boolean {
  return PROTECTED_API_ROUTES.some(route => pathname.startsWith(route))
}

function isPublicApiRoute(pathname: string): boolean {
  return PUBLIC_API_ROUTES.some(route => pathname.startsWith(route))
}

function getClientIP(request: NextRequest): string {
  const forwardedFor = request.headers.get('x-forwarded-for')
  if (forwardedFor) {
    const firstIp = forwardedFor.split(',')[0]
    return firstIp?.trim() ?? '127.0.0.1'
  }
  return request.headers.get('x-real-ip') ?? '127.0.0.1'
}

function generateRequestId(): string {
  return `req_${Date.now().toString(36)}_${Math.random().toString(36).substr(2, 9)}`
}

// ============================================================================
// Middleware
// ============================================================================

export async function middleware(request: NextRequest) {
  const { pathname, origin } = request.nextUrl
  const requestId = generateRequestId()
  const startTime = Date.now()

  // Skip middleware for static files, Next.js internals, and common static assets
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/static') ||
    pathname.startsWith('/api/_next') ||
    pathname.match(/\.(ico|png|jpg|jpeg|svg|gif|webp|woff|woff2|ttf|eot|css|js|map|json)$/i) ||
    pathname === '/favicon.ico' ||
    pathname === '/robots.txt' ||
    pathname === '/sitemap.xml'
  ) {
    return NextResponse.next()
  }

  // Create response
  const response = NextResponse.next()

  // ─────────────────────────────────────────────────────────────
  // 1. Handle CORS for API routes
  // ─────────────────────────────────────────────────────────────
  if (pathname.startsWith('/api/')) {
    const corsOrigin = request.headers.get('origin')
    const corsHeaders = getCORSHeaders(corsOrigin)

    // Handle preflight requests
    if (request.method === 'OPTIONS') {
      return new NextResponse(null, {
        status: 204,
        headers: {
          ...corsHeaders,
          ...getSecurityHeaders(),
        },
      })
    }

    // Add CORS headers to response
    Object.entries(corsHeaders).forEach(([key, value]) => {
      response.headers.set(key, value)
    })
  }

  // ─────────────────────────────────────────────────────────────
  // 2. Rate Limiting for API routes
  // ─────────────────────────────────────────────────────────────
  if (pathname.startsWith('/api/')) {
    const ip = getClientIP(request)
    const limiter = getRateLimiterForPath(pathname)
    const key = getRateLimitKey(ip, pathname)

    const result = await limiter.limit(key)

    // Add rate limit headers
    response.headers.set('X-RateLimit-Limit', limiter['config']?.maxRequests?.toString() ?? '100')
    response.headers.set('X-RateLimit-Remaining', result.remaining.toString())
    response.headers.set('X-RateLimit-Reset', result.reset.toString())

    if (!result.success) {
      return new NextResponse(
        JSON.stringify({
          error: 'Too Many Requests',
          message: 'Rate limit exceeded. Please try again later.',
          retryAfter: result.retryAfter,
        }),
        {
          status: 429,
          headers: {
            'Content-Type': 'application/json',
            'Retry-After': result.retryAfter?.toString() ?? '60',
            ...getSecurityHeaders(),
          },
        }
      )
    }
  }

  // ─────────────────────────────────────────────────────────────
  // 3. Authentication
  // ─────────────────────────────────────────────────────────────
  
  // Skip auth for test environment to avoid Supabase rate limiting
  if (process.env.NODE_ENV === 'test') {
    // In test environment, we trust the auth state set by Playwright
    return response;
  }

  const requiresAuth = isProtectedRoute(pathname) || isProtectedApiRoute(pathname)
  const isPublicApi = isPublicApiRoute(pathname)
  const isPublic = isPublicRoute(pathname)

  if (requiresAuth && !isPublicApi && !isPublic) {
    // Create Supabase client
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL ?? '',
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '',
      {
        cookies: {
          getAll() {
            return request.cookies.getAll()
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value, options }) => {
              request.cookies.set(name, value)
              response.cookies.set(name, value, options)
            })
          },
        },
      }
    )

    // Verify user with server (more reliable than getSession which only reads from cookie)
    const { data: { user }, error } = await supabase.auth.getUser()

    // #region agent log
    const logData = { pathname, hasUser: !!user, hasError: !!error, errorMessage: error?.message, userId: user?.id, cookieCount: request.cookies.getAll().length, cookieNames: request.cookies.getAll().map(c => c.name) };
    fetch('http://127.0.0.1:7245/ingest/74542ca4-c8b1-45f7-8638-1a22eab72e1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'middleware.ts:211',message:'Auth check',data:logData,timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'E'})}).catch(()=>{});
    // #endregion

    if (error || !user) {
      // #region agent log
      fetch('http://127.0.0.1:7245/ingest/74542ca4-c8b1-45f7-8638-1a22eab72e1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'middleware.ts:214',message:'Auth failed, redirecting to login',data:{pathname,isApi:pathname.startsWith('/api/'),error:error?.message},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'E'})}).catch(()=>{});
      // #endregion
      // API routes return 401
      if (pathname.startsWith('/api/')) {
        return new NextResponse(
          JSON.stringify({
            error: 'Unauthorized',
            message: 'Authentication required',
          }),
          {
            status: 401,
            headers: {
              'Content-Type': 'application/json',
              ...getSecurityHeaders(),
            },
          }
        )
      }

      // Page routes redirect to login
      const loginUrl = new URL('/login', origin)
      loginUrl.searchParams.set('callbackUrl', pathname)
      return NextResponse.redirect(loginUrl)
    }

    // Add user info to headers for downstream use
    response.headers.set('X-User-ID', user.id)
  }

  // ─────────────────────────────────────────────────────────────
  // 4. Add Security Headers
  // ─────────────────────────────────────────────────────────────
  const securityHeaders = getSecurityHeaders()
  Object.entries(securityHeaders).forEach(([key, value]) => {
    response.headers.set(key, value)
  })

  // ─────────────────────────────────────────────────────────────
  // 5. Add Cache Headers
  // ─────────────────────────────────────────────────────────────
  if (pathname.startsWith('/api/')) {
    // API routes should not be cached by default
    const cacheHeaders = getCacheHeaders({ noStore: true })
    Object.entries(cacheHeaders).forEach(([key, value]) => {
      response.headers.set(key, value)
    })
  }

  // ─────────────────────────────────────────────────────────────
  // 6. Request Logging
  // ─────────────────────────────────────────────────────────────
  response.headers.set('X-Request-ID', requestId)

  if (process.env.NODE_ENV === 'development') {
    const duration = Date.now() - startTime
    console.warn(`[${request.method}] ${pathname} - ${duration}ms - ${requestId}`)
  }

  return response
}

// ============================================================================
// Matcher Configuration
// ============================================================================

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder files
     */
    '/((?!_next/static|_next/image|favicon.ico|public/).*)',
  ],
}
