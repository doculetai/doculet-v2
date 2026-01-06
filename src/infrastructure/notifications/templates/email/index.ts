/**
 * Email Templates
 *
 * Exports all email template functions.
 */

export { baseLayout, type BaseLayoutProps } from './base-layout'
export { welcomeEmail, type WelcomeEmailData } from './welcome'
export { magicLinkEmail, type MagicLinkEmailData } from './magic-link'
export { passwordResetEmail, type PasswordResetEmailData } from './password-reset'
export { loginAlertEmail, type LoginAlertEmailData } from './login-alert'
export { documentVerifiedEmail, type DocumentVerifiedEmailData } from './document-verified'
export { documentRejectedEmail, type DocumentRejectedEmailData } from './document-rejected'
export { verificationExpiringEmail, type VerificationExpiringEmailData } from './verification-expiring'
export { paymentSuccessEmail, type PaymentSuccessEmailData } from './payment-success'
export { paymentFailedEmail, type PaymentFailedEmailData } from './payment-failed'
export { subscriptionRenewedEmail, type SubscriptionRenewedEmailData } from './subscription-renewed'
export { subscriptionCancelledEmail, type SubscriptionCancelledEmailData } from './subscription-cancelled'
export { fraudAlertEmail, type FraudAlertEmailData, type FraudSignal } from './fraud-alert'
export { reviewRequiredEmail, type ReviewRequiredEmailData, type ReviewPriority } from './review-required'
export { identityVerifiedEmail, type IdentityVerifiedEmailData, type VerificationType } from './identity-verified'
export { accountDeletionEmail, type AccountDeletionEmailData } from './account-deletion'
