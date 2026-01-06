/**
 * Infrastructure Layer
 *
 * Implementations of domain interfaces using external services.
 */

// Persistence (Supabase repositories)
export * from './persistence'

// External services (anti-corruption layer adapters)
export * from './services'

// Authentication infrastructure (exclude types already exported from persistence)
export {
  type IAuthService,
  SupabaseAuthService,
  createSupabaseAuthService,
  type IGoogleOAuthProvider,
  type GoogleProfile,
  type OAuthCallbackResult,
  GoogleOAuthProvider,
  createGoogleOAuthProvider,
  type ITotpService,
  TotpService,
  createTotpService,
  validateTotpToken,
  validateBackupCode,
  type IMagicLinkService,
  type MagicLinkTokenData,
  type MagicLinkValidationResult,
  MagicLinkService,
  createMagicLinkService,
  type IPasswordHasher,
  PasswordHasher,
  createPasswordHasher,
  validatePasswordStrength,
  type IDeviceFingerprintService,
  type DeviceFingerprintInput,
  type ProcessedFingerprint,
  DeviceFingerprintService,
  createDeviceFingerprintService,
  validateFingerprintInput,
  extractFingerprintFromHeaders,
  type ISessionRepository,
  type CreateSessionData,
  type UpdateSessionData,
  type SessionFilterOptions,
  SessionRepository,
  createSessionRepository,
  // Types (exclude duplicates)
  type AuthResult,
  type Session,
  AuthErrorCodes,
  type AuthErrorCode,
  AuthError,
  TokenErrorCodes,
  type TokenErrorCode,
  TokenError,
  type TotpSecret,
  type SessionEntity,
  type MagicLinkEntity,
  type AuthServiceConfig,
  DEFAULT_AUTH_CONFIG,
} from './auth'

// Cache infrastructure
export * from './cache'

// Security infrastructure
export * from './security'

// Notification infrastructure (exclude duplicates from events)
export {
  type NotificationData,
  type EmailNotificationData,
  type SmsNotificationData,
  type PushNotificationData,
  type NotificationSendResult,
  type NotificationPreferences,
  type NotificationType,
  DEFAULT_NOTIFICATION_PREFERENCES,
  ChannelError,
  ChannelErrorCodes,
  type IEmailChannel,
  type EmailChannelConfig,
  EmailChannel,
  createEmailChannel,
  type ISmsChannel,
  type SmsChannelConfig,
  SmsChannel,
  createSmsChannel,
  type IPushChannel,
  type PushChannelConfig,
  PushChannel,
  createPushChannel,
  type IInAppChannel,
  InAppChannel,
  createInAppChannel,
  type INotificationDispatcher,
  type DispatchResult,
  NotificationDispatcher,
  createNotificationDispatcher,
  type IPushSubscriptionService,
  type CreatePushSubscriptionData,
  PushSubscriptionService,
  createPushSubscriptionService,
} from './notifications'

// Event infrastructure
export * from './events'

// Logging infrastructure
export * from './logging'
