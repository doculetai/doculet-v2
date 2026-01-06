/**
 * Inngest Functions Index
 *
 * Exports all Inngest functions for registration with the API route.
 * Add new functions here as they are created.
 */

// Notification functions
import { sendWelcomeEmail } from './notifications/send-welcome-email'
import { sendDocumentVerifiedNotification } from './notifications/send-document-verified'
import { sendVerificationReminder } from './notifications/send-verification-reminder'

// Payment functions
import { subscriptionPaymentRetry } from './payments/subscription-payment-retry'
import { subscriptionRenewal } from './payments/subscription-renewal'
import { cancelExpiredReservations } from './payments/cancel-expired-reservations'

// Document functions
import { analyzeDocument } from './documents/analyze-document'

// Verification functions
import { checkVerificationExpiry } from './verifications/check-expiry'

// Status functions
import { healthCheck, manualHealthCheck } from './status/health-check'

// User functions
import { accountDeletionGracePeriod } from './users/account-deletion-grace-period'
import { dataExportCooldown } from './users/data-export-cooldown'

// Outbox processing
import { processOutboxEvents } from './process-outbox'

/**
 * All Inngest functions to be registered with the API
 *
 * These functions handle durable, async processing of domain events:
 * - Notification delivery (email, push, SMS)
 * - Payment processing and retries
 * - Document analysis and processing
 * - Verification expiry management
 * - Credit reservation cleanup
 */
export const inngestFunctions = [
  // Notification functions
  sendWelcomeEmail,
  sendDocumentVerifiedNotification,
  sendVerificationReminder,

  // Payment functions
  subscriptionPaymentRetry,
  subscriptionRenewal,
  cancelExpiredReservations,

  // Document functions
  analyzeDocument,

  // Verification functions
  checkVerificationExpiry,

  // Status functions
  healthCheck,
  manualHealthCheck,

  // User functions
  accountDeletionGracePeriod,
  dataExportCooldown,

  // Outbox processing
  processOutboxEvents,
]

// Re-export individual functions for direct access
export {
  // Notification functions
  sendWelcomeEmail,
  sendDocumentVerifiedNotification,
  sendVerificationReminder,
  // Payment functions
  subscriptionPaymentRetry,
  subscriptionRenewal,
  cancelExpiredReservations,
  // Document functions
  analyzeDocument,
  // Verification functions
  checkVerificationExpiry,
  // Status functions
  healthCheck,
  manualHealthCheck,
  // User functions
  accountDeletionGracePeriod,
  dataExportCooldown,
  // Outbox processing
  processOutboxEvents,
}
