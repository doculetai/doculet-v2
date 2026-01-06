/**
 * Security Headers
 *
 * Provides security headers for HTTP responses.
 * Includes CSP, HSTS, and other security-related headers.
 */

/**
 * Content Security Policy directives
 */
export interface CspDirectives {
  readonly defaultSrc: string[]
  readonly scriptSrc: string[]
  readonly styleSrc: string[]
  readonly imgSrc: string[]
  readonly fontSrc: string[]
  readonly connectSrc: string[]
  readonly mediaSrc: string[]
  readonly objectSrc: string[]
  readonly frameSrc: string[]
  readonly frameAncestors: string[]
  readonly baseUri: string[]
  readonly formAction: string[]
  readonly upgradeInsecureRequests?: boolean
  readonly blockAllMixedContent?: boolean
}

/**
 * Security headers configuration
 */
export interface SecurityHeadersConfig {
  readonly csp: Partial<CspDirectives>
  readonly hsts: {
    readonly maxAge: number
    readonly includeSubDomains: boolean
    readonly preload: boolean
  }
  readonly xFrameOptions: 'DENY' | 'SAMEORIGIN'
  readonly xContentTypeOptions: boolean
  readonly xXssProtection: boolean
  readonly referrerPolicy: string
  readonly permissionsPolicy: Record<string, string[]>
}

/**
 * Default CSP directives for Doculet
 */
const DEFAULT_CSP: CspDirectives = {
  defaultSrc: ["'self'"],
  scriptSrc: [
    "'self'",
    "'unsafe-inline'", // Required for Next.js
    "'unsafe-eval'", // Required for development
    'https://vercel.live',
    'https://va.vercel-scripts.com',
  ],
  styleSrc: ["'self'", "'unsafe-inline'"],
  imgSrc: [
    "'self'",
    'data:',
    'blob:',
    'https://*.supabase.co',
    'https://*.googleusercontent.com',
    'https://lh3.googleusercontent.com',
  ],
  fontSrc: ["'self'", 'data:'],
  connectSrc: [
    "'self'",
    'https://*.supabase.co',
    'wss://*.supabase.co',
    'https://*.doculet.dev',
    'https://api.doculet.dev',
    'https://api.resend.com',
    'https://api.ng.termii.com',
    'https://api.dojah.io',
    'https://api.mono.co',
    'https://api.paystack.co',
  ],
  mediaSrc: ["'self'"],
  objectSrc: ["'none'"],
  frameSrc: ["'self'", 'https://accounts.google.com'],
  frameAncestors: ["'self'"],
  baseUri: ["'self'"],
  formAction: ["'self'"],
  upgradeInsecureRequests: true,
  blockAllMixedContent: true,
}

/**
 * Default security headers configuration
 */
const DEFAULT_CONFIG: SecurityHeadersConfig = {
  csp: DEFAULT_CSP,
  hsts: {
    maxAge: 31536000, // 1 year
    includeSubDomains: true,
    preload: true,
  },
  xFrameOptions: 'DENY',
  xContentTypeOptions: true,
  xXssProtection: true,
  referrerPolicy: 'strict-origin-when-cross-origin',
  permissionsPolicy: {
    accelerometer: [],
    camera: [],
    geolocation: [],
    gyroscope: [],
    magnetometer: [],
    microphone: [],
    payment: ["'self'"],
    usb: [],
  },
}

/**
 * Build CSP header value from directives
 */
export function buildCspHeader(directives: Partial<CspDirectives>): string {
  const merged = { ...DEFAULT_CSP, ...directives }
  const parts: string[] = []

  const directiveMap: Record<keyof CspDirectives, string> = {
    defaultSrc: 'default-src',
    scriptSrc: 'script-src',
    styleSrc: 'style-src',
    imgSrc: 'img-src',
    fontSrc: 'font-src',
    connectSrc: 'connect-src',
    mediaSrc: 'media-src',
    objectSrc: 'object-src',
    frameSrc: 'frame-src',
    frameAncestors: 'frame-ancestors',
    baseUri: 'base-uri',
    formAction: 'form-action',
    upgradeInsecureRequests: 'upgrade-insecure-requests',
    blockAllMixedContent: 'block-all-mixed-content',
  }

  for (const [key, directive] of Object.entries(directiveMap)) {
    const value = merged[key as keyof CspDirectives]

    if (Array.isArray(value) && value.length > 0) {
      parts.push(`${directive} ${value.join(' ')}`)
    } else if (value === true) {
      parts.push(directive)
    }
  }

  return parts.join('; ')
}

/**
 * Build Permissions-Policy header value
 */
export function buildPermissionsPolicy(policy: Record<string, string[]>): string {
  return Object.entries(policy)
    .map(([feature, allowlist]) => {
      if (allowlist.length === 0) {
        return `${feature}=()`
      }
      return `${feature}=(${allowlist.join(' ')})`
    })
    .join(', ')
}

/**
 * Get all security headers
 */
export function getSecurityHeaders(
  config: Partial<SecurityHeadersConfig> = {}
): Record<string, string> {
  const mergedConfig: SecurityHeadersConfig = {
    ...DEFAULT_CONFIG,
    ...config,
    csp: { ...DEFAULT_CONFIG.csp, ...config.csp },
    hsts: { ...DEFAULT_CONFIG.hsts, ...config.hsts },
    permissionsPolicy: {
      ...DEFAULT_CONFIG.permissionsPolicy,
      ...config.permissionsPolicy,
    },
  }

  const headers: Record<string, string> = {}

  // Content-Security-Policy
  headers['Content-Security-Policy'] = buildCspHeader(mergedConfig.csp)

  // Strict-Transport-Security
  let hstsValue = `max-age=${mergedConfig.hsts.maxAge}`
  if (mergedConfig.hsts.includeSubDomains) {
    hstsValue += '; includeSubDomains'
  }
  if (mergedConfig.hsts.preload) {
    hstsValue += '; preload'
  }
  headers['Strict-Transport-Security'] = hstsValue

  // X-Frame-Options
  headers['X-Frame-Options'] = mergedConfig.xFrameOptions

  // X-Content-Type-Options
  if (mergedConfig.xContentTypeOptions) {
    headers['X-Content-Type-Options'] = 'nosniff'
  }

  // X-XSS-Protection
  if (mergedConfig.xXssProtection) {
    headers['X-XSS-Protection'] = '1; mode=block'
  }

  // Referrer-Policy
  headers['Referrer-Policy'] = mergedConfig.referrerPolicy

  // Permissions-Policy
  headers['Permissions-Policy'] = buildPermissionsPolicy(mergedConfig.permissionsPolicy)

  // Additional security headers
  headers['X-DNS-Prefetch-Control'] = 'on'
  headers['X-Download-Options'] = 'noopen'
  headers['X-Permitted-Cross-Domain-Policies'] = 'none'

  return headers
}

/**
 * Get security headers for API responses
 */
export function getApiSecurityHeaders(): Record<string, string> {
  return {
    'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Cache-Control': 'no-store, max-age=0',
    'Pragma': 'no-cache',
  }
}

/**
 * Apply security headers to a Response
 */
export function applySecurityHeaders(
  response: Response,
  config?: Partial<SecurityHeadersConfig>
): Response {
  const headers = getSecurityHeaders(config)

  for (const [key, value] of Object.entries(headers)) {
    response.headers.set(key, value)
  }

  return response
}

/**
 * CSP nonce generator for inline scripts
 */
export function generateCspNonce(): string {
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  return btoa(String.fromCharCode(...bytes))
}

/**
 * Get CSP with nonce for inline scripts
 */
export function getCspWithNonce(
  nonce: string,
  additionalDirectives?: Partial<CspDirectives>
): string {
  const directives: Partial<CspDirectives> = {
    ...additionalDirectives,
    scriptSrc: [
      "'self'",
      `'nonce-${nonce}'`,
      'https://vercel.live',
      'https://va.vercel-scripts.com',
      ...(additionalDirectives?.scriptSrc ?? []),
    ],
    styleSrc: [
      "'self'",
      `'nonce-${nonce}'`,
      "'unsafe-inline'", // Still needed for some CSS-in-JS
      ...(additionalDirectives?.styleSrc ?? []),
    ],
  }

  return buildCspHeader(directives)
}
