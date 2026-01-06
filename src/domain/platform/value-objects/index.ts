/**
 * Platform Value Objects - Barrel Export
 */

export { GeneralConfig, type GeneralConfigProps } from './general-config'
export { SecurityConfig, type SecurityConfigProps } from './security-config'
export { EmailConfig, type EmailConfigProps, type SMTPProvider, type SMTPEncryption } from './email-config'
export { PaymentConfig, type PaymentConfigProps, type PaymentProvider } from './payment-config'
export { NotificationConfig, type NotificationConfigProps, type NotificationChannel } from './notification-config'

