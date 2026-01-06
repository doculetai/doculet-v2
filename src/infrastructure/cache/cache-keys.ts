/**
 * Cache Keys
 *
 * Centralized cache key definitions for consistent key management.
 * Uses namespaced keys to prevent collisions.
 */

/**
 * Cache key generators
 */
export const CacheKeys = {
  // Session keys
  session: (sessionId: string) => `session:${sessionId}`,
  userSessions: (userId: string) => `user-sessions:${userId}`,

  // User preferences
  userPreferences: (userId: string) => `user-prefs:${userId}`,
  userSettings: (userId: string) => `user-settings:${userId}`,

  // Rate limiting keys
  rateLimitLogin: (identifier: string) => `rl:login:${identifier}`,
  rateLimitRegister: (identifier: string) => `rl:register:${identifier}`,
  rateLimitPasswordReset: (identifier: string) => `rl:pwreset:${identifier}`,
  rateLimitApi: (identifier: string) => `rl:api:${identifier}`,
  rateLimitOtp: (identifier: string) => `rl:otp:${identifier}`,

  // Auth tokens
  magicLink: (token: string) => `magic-link:${token}`,
  totpSecret: (userId: string) => `totp:${userId}`,
  refreshToken: (tokenHash: string) => `refresh:${tokenHash}`,

  // Verification
  emailVerification: (email: string) => `email-verify:${email}`,
  phoneVerification: (phone: string) => `phone-verify:${phone}`,

  // Notification
  notificationPrefs: (userId: string) => `notif-prefs:${userId}`,
  pushSubscription: (userId: string) => `push-sub:${userId}`,

  // Security
  loginAttempts: (identifier: string) => `login-attempts:${identifier}`,
  deviceTrust: (userId: string, fingerprint: string) => `device-trust:${userId}:${fingerprint}`,
  suspiciousIp: (ip: string) => `suspicious-ip:${ip}`,

  // Query caching
  userProfile: (userId: string) => `profile:${userId}`,
  userDocuments: (userId: string) => `docs:${userId}`,

  // Patterns for invalidation
  patterns: {
    userAll: (userId: string) => `*:${userId}*`,
    sessions: 'session:*',
    rateLimit: 'rl:*',
  },
} as const

/**
 * Cache TTL values in seconds
 */
export const CacheTTL = {
  // Sessions
  session: 24 * 60 * 60, // 24 hours
  userSessions: 60 * 60, // 1 hour

  // User data
  userPreferences: 60 * 60, // 1 hour
  userSettings: 60 * 60, // 1 hour
  userProfile: 5 * 60, // 5 minutes

  // Auth tokens
  magicLink: 15 * 60, // 15 minutes
  refreshToken: 7 * 24 * 60 * 60, // 7 days

  // TOTP - no expiry (permanent until disabled)
  totpSecret: 0,
  totpBackupCodes: 0,

  // Verification
  emailVerification: 24 * 60 * 60, // 24 hours
  phoneVerification: 10 * 60, // 10 minutes

  // Rate limiting windows
  rateLimitLogin: 15 * 60, // 15 minutes
  rateLimitRegister: 60 * 60, // 1 hour
  rateLimitPasswordReset: 60 * 60, // 1 hour
  rateLimitApi: 60, // 1 minute
  rateLimitOtp: 60, // 1 minute

  // Security
  loginAttempts: 30 * 60, // 30 minutes
  deviceTrust: 30 * 24 * 60 * 60, // 30 days
  suspiciousIp: 24 * 60 * 60, // 24 hours

  // Query cache
  shortTerm: 60, // 1 minute
  mediumTerm: 5 * 60, // 5 minutes
  longTerm: 60 * 60, // 1 hour
} as const

/**
 * Rate limit configurations
 */
export const RateLimitConfigs = {
  login: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    maxRequests: 5,
    keyPrefix: 'rl:login',
  },
  register: {
    windowMs: 60 * 60 * 1000, // 1 hour
    maxRequests: 3,
    keyPrefix: 'rl:register',
  },
  passwordReset: {
    windowMs: 60 * 60 * 1000, // 1 hour
    maxRequests: 3,
    keyPrefix: 'rl:pwreset',
  },
  api: {
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 100,
    keyPrefix: 'rl:api',
  },
  otp: {
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 3,
    keyPrefix: 'rl:otp',
  },
  magicLink: {
    windowMs: 60 * 60 * 1000, // 1 hour
    maxRequests: 5,
    keyPrefix: 'rl:magic-link',
  },
} as const

export type CacheKeyType = keyof typeof CacheKeys
export type CacheTTLType = keyof typeof CacheTTL
export type RateLimitConfigType = keyof typeof RateLimitConfigs
