/**
 * Security Infrastructure
 *
 * Exports all security-related services and utilities.
 */

// Rate limiting
export {
  type IRateLimiter,
  type RateLimitConfig,
  type RateLimitResult,
  RateLimiter,
  getRateLimiter,
  createRateLimiter,
  RATE_LIMITS,
  checkLoginRateLimit,
  checkRegistrationRateLimit,
  checkPasswordResetRateLimit,
  checkApiRateLimit,
  checkOtpRateLimit,
  checkMagicLinkRateLimit,
} from './rate-limiter'

// CSRF protection
export {
  type ICsrfProtection,
  type CsrfTokenData,
  CsrfProtection,
  getCsrfProtection,
  createCsrfProtection,
  validateCsrfFromRequest,
} from './csrf-protection'

// Suspicious activity detection
export {
  type ISuspiciousActivityDetector,
  type LoginContext,
  type SuspiciousActivityResult,
  SuspiciousActivityDetector,
  getSuspiciousActivityDetector,
  createSuspiciousActivityDetector,
} from './suspicious-activity'

// IP service
export {
  type IIpService,
  type IpGeolocation,
  type IpSecurityInfo,
  IpService,
  IpServiceError,
  getIpService,
  createIpService,
  calculateDistance,
  isImpossibleTravel,
} from './ip-service'

// Security headers
export {
  type CspDirectives,
  type SecurityHeadersConfig,
  buildCspHeader,
  buildPermissionsPolicy,
  getSecurityHeaders,
  getApiSecurityHeaders,
  applySecurityHeaders,
  generateCspNonce,
  getCspWithNonce,
} from './security-headers'
