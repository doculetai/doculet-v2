/**
 * Notification Services
 *
 * Domain interfaces for notification services.
 * These interfaces define contracts for:
 * - SMS (Termii)
 * - Notification preferences
 */

// SMS Service Interface
export {
  type ISMSService,
  type ISMSServiceExtended,
  type OTPSendResult,
  type OTPVerificationResult,
  type PhoneVerificationResult,
  type SMSNotificationParams,
  type SMSSendResult,
  SMSApiError,
} from './sms-service.interface'

// Notification Preferences
export {
  type INotificationPreferenceChecker,
  type UserNotificationPreferences,
  type PreferenceCheckResult,
} from './notification-preference-checker'
