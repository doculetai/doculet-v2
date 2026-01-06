/**
 * Email Service Types
 *
 * TypeScript types for email payloads and Resend API interactions.
 * These are the raw API shapes - the adapter converts these to domain types.
 */

/**
 * Resend client configuration
 */
export interface ResendConfig {
  apiKey: string
  fromEmail: string
  fromName?: string
  replyTo?: string
}

/**
 * Email recipient
 */
export interface EmailRecipient {
  email: string
  name?: string
}

/**
 * Email attachment
 */
export interface EmailAttachment {
  filename: string
  content: string | Buffer
  contentType?: string
}

/**
 * Base email payload
 */
export interface BaseEmailPayload {
  to: string | string[] | EmailRecipient | EmailRecipient[]
  subject: string
  replyTo?: string
  cc?: string | string[]
  bcc?: string | string[]
  attachments?: EmailAttachment[]
  tags?: Array<{ name: string; value: string }>
}

/**
 * HTML email payload
 */
export interface HtmlEmailPayload extends BaseEmailPayload {
  html: string
  text?: string
}

/**
 * Template-based email payload
 */
export interface TemplateEmailPayload extends BaseEmailPayload {
  template: EmailTemplate
  data: Record<string, unknown>
}

/**
 * Combined email payload type
 */
export type EmailPayload = HtmlEmailPayload | TemplateEmailPayload

/**
 * Supported email templates
 */
export type EmailTemplate =
  // User lifecycle
  | 'welcome'
  | 'email_verified'
  | 'email_verification'
  | 'password_reset'
  | 'account_suspended'
  | 'account_reactivated'
  | 'account_deletion'
  // Document verification
  | 'document_verified'
  | 'document_verified_email'
  | 'document_rejected'
  | 'document_rejected_email'
  | 'verification_review'
  | 'verification_expiring'
  // Identity verification
  | 'identity_verified'
  // Wallet & payments
  | 'wallet_funded'
  | 'wallet_funded_email'
  | 'insufficient_credits'
  | 'payment_received'
  | 'payment_failed'
  | 'payment_success'
  // Subscriptions
  | 'subscription_created'
  | 'subscription_cancelled'
  | 'subscription_renewed'
  | 'subscription_expiring'
  // Sponsorship
  | 'sponsor_invitation'
  | 'sponsorship_accepted'
  | 'sponsorship_revoked'
  // Applications
  | 'application_submitted'
  | 'application_approved'
  | 'application_rejected'
  | 'application_update'
  // Admin templates
  | 'fraud_alert'
  | 'review_required'

/**
 * Template data types for type-safe template rendering
 */
export interface TemplateDataMap {
  welcome: {
    userName: string
    email: string
    role: string
    verificationUrl?: string
  }
  email_verified: {
    userName: string
  }
  email_verification: {
    userName: string
    verificationUrl: string
    expiresIn: string
  }
  password_reset: {
    userName: string
    resetUrl: string
    expiresIn: string
  }
  account_suspended: {
    userName: string
    reason: string
    supportEmail: string
  }
  account_reactivated: {
    userName: string
  }
  document_verified: {
    userName: string
    documentType: string
    trustScore: number
    documentUrl?: string
  }
  document_verified_email: {
    userName: string
    documentType: string
    trustScore: number
  }
  document_rejected: {
    userName: string
    documentType: string
    reason: string
    documentUrl?: string
  }
  document_rejected_email: {
    userName: string
    documentType: string
    reason: string
  }
  verification_review: {
    userName: string
    estimatedTime?: string
  }
  wallet_funded: {
    userName: string
    amount: string
    currency: string
    newBalance?: string
  }
  wallet_funded_email: {
    userName: string
    amount: string
    currency: string
    transactionId: string
    newBalance?: string
  }
  insufficient_credits: {
    userName: string
    requiredAmount: string
    availableAmount: string
    currency: string
    fundUrl: string
  }
  payment_received: {
    userName: string
    amount: string
    currency: string
    transactionId: string
    description?: string
  }
  payment_failed: {
    userName: string
    amount?: string
    reason?: string
    updatePaymentUrl: string
  }
  subscription_created: {
    userName: string
    planType: string
    billingCycle: string
    nextBillingDate?: string
    amount?: string
  }
  subscription_cancelled: {
    userName: string
    planType: string
    effectiveDate: string
  }
  subscription_renewed: {
    userName: string
    planType: string
    nextBillingDate: string
    amount: string
  }
  subscription_expiring: {
    userName: string
    planType: string
    expirationDate: string
    renewUrl: string
  }
  sponsor_invitation: {
    sponsorName: string
    studentName: string
    invitationUrl: string
    expiresIn: string
  }
  sponsorship_accepted: {
    sponsorName: string
    studentName: string
  }
  sponsorship_revoked: {
    studentName: string
    reason?: string
  }
  application_submitted: {
    userName: string
    applicationId: string
    programName?: string
    universityName?: string
  }
  application_approved: {
    userName: string
    applicationId: string
    programName?: string
    universityName?: string
    nextSteps?: string
  }
  application_rejected: {
    userName: string
    applicationId: string
    programName?: string
    reason?: string
  }
  application_update: {
    userName: string
    applicationId: string
    status: string
    message?: string
  }
  // New templates
  verification_expiring: {
    userName: string
    documentName: string
    documentType: string
    expiryDate: string
    daysUntilExpiry: number
    renewUrl: string
  }
  payment_success: {
    userName: string
    amount: string
    currency: string
    paymentReference: string
    paymentDate: string
    description: string
    receiptUrl: string
  }
  identity_verified: {
    userName: string
    verificationType: 'BVN' | 'NIN' | 'BVN_NIN'
    verifiedDate: string
    maskedId: string
    dashboardUrl: string
  }
  account_deletion: {
    userName: string
    scheduledDeletionDate: string
    daysRemaining: number
    cancelUrl: string
  }
  // Admin templates
  fraud_alert: {
    adminName: string
    userId: string
    userEmail: string
    userName: string
    fraudSignals: Array<{
      type: string
      description: string
      severity: 'low' | 'medium' | 'high' | 'critical'
      detectedAt: string
    }>
    riskScore: number
    detectedAt: string
    reviewUrl: string
  }
  review_required: {
    adminName: string
    reviewType: string
    reviewSubject: string
    priority: 'low' | 'normal' | 'high' | 'urgent'
    slaDeadline: string
    requestedAt: string
    requestedBy: string
    description: string
    reviewUrl: string
  }
}

/**
 * Resend API response
 */
export interface ResendResponse {
  id: string
}

/**
 * Resend API error
 */
export interface ResendError {
  statusCode: number
  message: string
  name: string
}

/**
 * Email send result
 */
export interface EmailSendResult {
  success: boolean
  messageId?: string
  error?: string
}

/**
 * Batch email send result
 */
export interface BatchEmailResult {
  total: number
  successful: number
  failed: number
  results: EmailSendResult[]
}

/**
 * Retry configuration
 */
export interface RetryConfig {
  maxRetries: number
  initialDelayMs: number
  maxDelayMs: number
  backoffMultiplier: number
  retryableStatusCodes: number[]
}
