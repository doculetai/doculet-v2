/**
 * Platform Settings DTOs
 *
 * Data Transfer Objects for platform settings API responses.
 * Masks sensitive fields for security.
 */

import type {
  GeneralConfigProps,
  SecurityConfigProps,
  EmailConfigProps,
  PaymentConfigProps,
  NotificationConfigProps,
} from '@/domain/platform/value-objects'

/**
 * General settings DTO
 */
export interface GeneralSettingsDTO extends GeneralConfigProps {}

/**
 * Security settings DTO
 */
export interface SecuritySettingsDTO extends SecurityConfigProps {}

/**
 * Email settings DTO (with masked sensitive fields)
 */
export interface EmailSettingsDTO {
  smtpProvider: EmailConfigProps['smtpProvider']
  smtpHost?: string | null // null if sensitive and not provided
  smtpPort?: number | null
  smtpUsername?: string | null
  smtpPassword?: string | null // Always null in DTO (masked)
  smtpEncryption?: EmailConfigProps['smtpEncryption']
  fromEmail: string
  fromName: string
  replyToEmail?: string
  testEmailEnabled: boolean
}

/**
 * Payment settings DTO (with masked sensitive fields)
 */
export interface PaymentSettingsDTO {
  paymentProvider: PaymentConfigProps['paymentProvider']
  paystackPublicKey?: string | null // null if sensitive and not provided
  paystackSecretKey?: string | null // Always null in DTO (masked)
  defaultCurrency: string
  minPaymentAmountKobo: number
  maxPaymentAmountKobo: number
  paymentTimeoutMinutes: number
}

/**
 * Notification settings DTO
 */
export interface NotificationSettingsDTO extends NotificationConfigProps {}

/**
 * Complete platform settings DTO
 */
export interface PlatformSettingsDTO {
  general?: GeneralSettingsDTO
  security?: SecuritySettingsDTO
  email?: EmailSettingsDTO
  payments?: PaymentSettingsDTO
  notifications?: NotificationSettingsDTO
}

/**
 * Update settings request DTO (for a specific category)
 */
export interface UpdateSettingsCategoryDTO {
  category: 'general' | 'security' | 'email' | 'payments' | 'notifications'
  settings: Partial<
    | GeneralSettingsDTO
    | SecuritySettingsDTO
    | EmailSettingsDTO
    | PaymentSettingsDTO
    | NotificationSettingsDTO
  >
}

