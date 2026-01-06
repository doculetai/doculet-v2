/**
 * Security Headers
 *
 * Defines security headers for the application.
 */

export interface SecurityHeaders {
  [key: string]: string
}

/**
 * Content Security Policy
 */
const CSP_DIRECTIVES = {
  'default-src': ["'self'"],
  'script-src': ["'self'", "'unsafe-inline'", "'unsafe-eval'"], // Next.js requires unsafe-eval in dev
  'style-src': ["'self'", "'unsafe-inline'"],
  'img-src': ["'self'", 'data:', 'blob:', 'https:'],
  'font-src': ["'self'", 'data:'],
  'connect-src': [
    "'self'",
    'https://*.supabase.co',
    'https://*.doculet.dev',
    'https://api.doculet.dev',
    'https://*.paystack.co',
    'https://api.mono.co',
    'wss://*.supabase.co',
  ],
  'frame-ancestors': ["'none'"],
  'form-action': ["'self'"],
  'base-uri': ["'self'"],
  'object-src': ["'none'"],
}

function buildCSP(): string {
  return Object.entries(CSP_DIRECTIVES)
    .map(([directive, values]) => `${directive} ${values.join(' ')}`)
    .join('; ')
}

/**
 * Security headers for all responses
 */
export function getSecurityHeaders(): SecurityHeaders {
  const headers: SecurityHeaders = {
    // Prevent XSS attacks
    'X-XSS-Protection': '1; mode=block',

    // Prevent MIME type sniffing
    'X-Content-Type-Options': 'nosniff',

    // Prevent clickjacking
    'X-Frame-Options': 'DENY',

    // Referrer policy
    'Referrer-Policy': 'strict-origin-when-cross-origin',

    // Permissions policy (formerly Feature-Policy)
    'Permissions-Policy': [
      'camera=()',
      'microphone=()',
      'geolocation=()',
      'interest-cohort=()',
    ].join(', '),
  }

  // Add CSP in production
  if (process.env.NODE_ENV === 'production') {
    headers['Content-Security-Policy'] = buildCSP()
  }

  // Add HSTS in production (when using HTTPS)
  if (process.env.NODE_ENV === 'production') {
    headers['Strict-Transport-Security'] = 'max-age=31536000; includeSubDomains; preload'
  }

  return headers
}

/**
 * CORS headers for API routes
 */
export function getCORSHeaders(origin?: string | null): SecurityHeaders {
  const allowedOrigins = [
    'http://localhost:3000',
    'https://doculet.com',
    'https://app.doculet.com',
    process.env.NEXT_PUBLIC_APP_URL,
  ].filter(Boolean) as string[]

  const isAllowed = origin && allowedOrigins.some(allowed =>
    origin === allowed || origin.endsWith(allowed.replace('https://', '.'))
  )

  if (!isAllowed) {
    return {}
  }

  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, PATCH, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Request-ID',
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Max-Age': '86400',
  }
}

/**
 * Cache control headers
 */
export function getCacheHeaders(options: {
  public?: boolean
  maxAge?: number
  staleWhileRevalidate?: number
  noStore?: boolean
}): SecurityHeaders {
  if (options.noStore) {
    return {
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      'Pragma': 'no-cache',
    }
  }

  const directives: string[] = []

  if (options.public) {
    directives.push('public')
  } else {
    directives.push('private')
  }

  if (options.maxAge !== undefined) {
    directives.push(`max-age=${options.maxAge}`)
  }

  if (options.staleWhileRevalidate !== undefined) {
    directives.push(`stale-while-revalidate=${options.staleWhileRevalidate}`)
  }

  return {
    'Cache-Control': directives.join(', '),
  }
}
