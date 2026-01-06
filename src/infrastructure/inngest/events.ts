/**
 * Inngest Event Definitions
 *
 * Typed events that can be sent to Inngest for durable processing.
 * These map domain events to Inngest events for async handling.
 *
 * Events that require durability (external APIs, retries) are processed by Inngest.
 * Events that are simple and fast are processed by the in-process event bus.
 */

// ============================================================================
// User Events
// ============================================================================

export interface UserRegisteredInngestEvent {
  name: 'doculet/user.registered'
  data: {
    eventId: string
    userId: string
    email: string
    name?: string
    role: string
    referralCode?: string
    verificationUrl?: string
    occurredAt: string
  }
}

export interface UserOnboardingCompletedInngestEvent {
  name: 'doculet/user.onboarding_completed'
  data: {
    eventId: string
    userId: string
    role: string
    completedSteps: string[]
    occurredAt: string
  }
}

// ============================================================================
// Document Events
// ============================================================================

export interface DocumentUploadedInngestEvent {
  name: 'doculet/document.uploaded'
  data: {
    eventId: string
    documentId: string
    userId: string
    documentType: string
    fileName: string
    fileSizeBytes: number
    occurredAt: string
  }
}

export interface DocumentVerifiedInngestEvent {
  name: 'doculet/document.verified'
  data: {
    eventId: string
    documentId: string
    userId: string
    userEmail?: string
    userName?: string
    documentType: string
    verificationId: string
    trustScore: number
    certificateId?: string
    documentUrl?: string
    occurredAt: string
  }
}

export interface DocumentRejectedInngestEvent {
  name: 'doculet/document.rejected'
  data: {
    eventId: string
    documentId: string
    userId: string
    documentType: string
    reason: string
    occurredAt: string
  }
}

// ============================================================================
// Verification Events
// ============================================================================

/**
 * Triggered when a document is uploaded and ready for verification
 * Starts the verification pipeline
 */
export interface VerificationDocumentUploadedInngestEvent {
  name: 'verification/document.uploaded'
  data: {
    eventId: string
    verificationId: string
    documentId: string
    userId: string
    documentType: string
    fileName: string
    storageUrl: string
    fileSizeBytes: number
    mimeType: string
    occurredAt: string
  }
}

/**
 * Triggered when OCR processing is complete
 */
export interface VerificationOcrCompletedInngestEvent {
  name: 'verification/ocr.completed'
  data: {
    eventId: string
    verificationId: string
    documentId: string
    userId: string
    ocrText: string
    confidence: number
    language: string
    pageCount: number
    processingTimeMs: number
    occurredAt: string
  }
}

/**
 * Triggered when AI analysis of document is complete
 */
export interface VerificationAnalysisCompletedInngestEvent {
  name: 'verification/analysis.completed'
  data: {
    eventId: string
    verificationId: string
    documentId: string
    userId: string
    documentType: string
    extractedData: Record<string, unknown>
    analysisConfidence: number
    validationResults: {
      field: string
      isValid: boolean
      confidence: number
      issues?: string[]
    }[]
    occurredAt: string
  }
}

/**
 * Triggered when fraud signals are detected during verification
 */
export interface VerificationFraudDetectedInngestEvent {
  name: 'verification/fraud.detected'
  data: {
    eventId: string
    verificationId: string
    documentId: string
    userId: string
    fraudSignals: {
      type: string
      severity: 'low' | 'medium' | 'high' | 'critical'
      description: string
      confidence: number
    }[]
    overallRiskScore: number
    recommendedAction: 'reject' | 'review' | 'flag'
    occurredAt: string
  }
}

/**
 * Triggered when verification requires manual review
 */
export interface VerificationReviewRequiredInngestEvent {
  name: 'verification/review.required'
  data: {
    eventId: string
    verificationId: string
    documentId: string
    userId: string
    reason: string
    priority: 'low' | 'normal' | 'high' | 'urgent'
    reviewType: 'fraud_check' | 'low_confidence' | 'ocr_failure' | 'document_quality' | 'data_mismatch'
    contextData: Record<string, unknown>
    slaDeadline: string
    occurredAt: string
  }
}

export interface VerificationCompletedInngestEvent {
  name: 'doculet/verification.completed'
  data: {
    eventId: string
    verificationId: string
    documentId: string
    userId: string
    status: string
    trustScore: number
    occurredAt: string
  }
}

/**
 * Triggered when verification pipeline completes successfully
 */
export interface VerificationPipelineCompletedInngestEvent {
  name: 'verification/completed'
  data: {
    eventId: string
    verificationId: string
    documentId: string
    userId: string
    userEmail?: string
    userName?: string
    documentType: string
    trustScore: number
    tier: 'basic' | 'standard' | 'enhanced'
    certificateId?: string
    certificateUrl?: string
    verifiedFields: string[]
    processingTimeMs: number
    occurredAt: string
  }
}

/**
 * Triggered when verification is rejected
 */
export interface VerificationRejectedInngestEvent {
  name: 'verification/rejected'
  data: {
    eventId: string
    verificationId: string
    documentId: string
    userId: string
    userEmail?: string
    userName?: string
    documentType: string
    rejectionReason: string
    rejectionCode: string
    canResubmit: boolean
    recommendedActions?: string[]
    occurredAt: string
  }
}

/**
 * Triggered when OCR needs retry with different settings
 */
export interface VerificationOcrRetryInngestEvent {
  name: 'verification/ocr.retry'
  data: {
    eventId: string
    verificationId: string
    documentId: string
    userId: string
    attemptNumber: number
    previousConfidence: number
    previousError?: string
    preprocessingSettings: {
      enhanceContrast: boolean
      deskew: boolean
      removeNoise: boolean
      upscale: boolean
    }
    occurredAt: string
  }
}

export interface VerificationFailedInngestEvent {
  name: 'doculet/verification.failed'
  data: {
    eventId: string
    verificationId: string
    documentId: string
    userId: string
    reason: string
    occurredAt: string
  }
}

export interface VerificationExpiringInngestEvent {
  name: 'doculet/verification.expiring'
  data: {
    eventId: string
    verificationId: string
    userId: string
    userEmail?: string
    userName?: string
    documentName?: string
    documentType: string
    expiresAt?: string
    expiryDate?: string
    daysUntilExpiry: number
    occurredAt: string
  }
}

export interface VerificationExpiredInngestEvent {
  name: 'doculet/verification.expired'
  data: {
    eventId: string
    verificationId: string
    userId: string
    documentType: string
    expiredAt: string
    occurredAt: string
  }
}

export interface VerificationExpiryCheckCompletedInngestEvent {
  name: 'doculet/verification.expiry_check_completed'
  data: {
    eventId: string
    expiringNotified: number
    expired: number
    errors: number
    durationMs: number
    occurredAt: string
  }
}

export interface WalletReservationsCleanedInngestEvent {
  name: 'doculet/wallet.reservations_cleaned'
  data: {
    eventId: string
    walletsProcessed: number
    walletsCleaned: number
    reservationsCancelled: number
    totalAmountReleasedKobo: number
    errors: number
    durationMs: number
    occurredAt: string
  }
}

// ============================================================================
// Identity Events
// ============================================================================

export interface IdentityVerifiedInngestEvent {
  name: 'doculet/identity.verified'
  data: {
    eventId: string
    userId: string
    verificationType: string
    provider: string
    occurredAt: string
  }
}

// ============================================================================
// Subscription Events
// ============================================================================

export interface SubscriptionCreatedInngestEvent {
  name: 'doculet/subscription.created'
  data: {
    eventId: string
    subscriptionId: string
    userId: string
    planType: string
    billingCycle: string
    amountKobo: number
    startDate: string
    endDate: string
    occurredAt: string
  }
}

export interface SubscriptionPaymentFailedInngestEvent {
  name: 'doculet/subscription.payment_failed'
  data: {
    eventId: string
    subscriptionId: string
    userId: string
    planType: string
    amountKobo: number
    reason: string
    attemptNumber: number
    nextRetryAt?: string
    occurredAt: string
  }
}

export interface SubscriptionCancelledInngestEvent {
  name: 'doculet/subscription.cancelled'
  data: {
    eventId: string
    subscriptionId: string
    userId: string
    planType: string
    reason: string
    effectiveDate: string
    occurredAt: string
  }
}

export interface SubscriptionRenewedInngestEvent {
  name: 'doculet/subscription.renewed'
  data: {
    eventId: string
    subscriptionId: string
    userId: string
    userEmail?: string
    planType: string
    amountKobo: number
    transactionId?: string
    paymentReference?: string
    newEndDate?: string
    occurredAt: string
  }
}

// ============================================================================
// Sponsorship Events
// ============================================================================

export interface SponsorshipCreatedInngestEvent {
  name: 'doculet/sponsorship.created'
  data: {
    eventId: string
    sponsorshipId: string
    studentId: string
    sponsorId: string
    amountKobo: number
    occurredAt: string
  }
}

export interface SponsorshipCompletedInngestEvent {
  name: 'doculet/sponsorship.completed'
  data: {
    eventId: string
    sponsorshipId: string
    studentId: string
    sponsorId: string
    totalAmountKobo: number
    occurredAt: string
  }
}

// ============================================================================
// Application Events
// ============================================================================

export interface ApplicationSubmittedInngestEvent {
  name: 'doculet/application.submitted'
  data: {
    eventId: string
    applicationId: string
    studentId: string
    universityId: string
    programId: string
    occurredAt: string
  }
}

export interface ApplicationStatusChangedInngestEvent {
  name: 'doculet/application.status_changed'
  data: {
    eventId: string
    applicationId: string
    studentId: string
    universityId: string
    previousStatus: string
    newStatus: string
    occurredAt: string
  }
}

// ============================================================================
// Transaction Events
// ============================================================================

export interface TransactionCompletedInngestEvent {
  name: 'doculet/transaction.completed'
  data: {
    eventId: string
    transactionId: string
    userId: string
    transactionType: string
    amountKobo: number
    reference: string
    occurredAt: string
  }
}

// ============================================================================
// Payment Events (PayStack)
// ============================================================================

export interface PaymentInitiatedInngestEvent {
  name: 'doculet/payment.initiated'
  data: {
    eventId: string
    paymentId: string
    userId: string
    email: string
    amountKobo: number
    reference: string
    description: string
    callbackUrl?: string
    occurredAt: string
  }
}

export interface PaymentCompletedInngestEvent {
  name: 'doculet/payment.completed'
  data: {
    eventId: string
    paymentId: string
    userId: string
    email: string
    amountKobo: number
    reference: string
    providerReference: string
    paymentMethod?: string
    authorizationCode?: string
    occurredAt: string
  }
}

export interface PaymentFailedInngestEvent {
  name: 'doculet/payment.failed'
  data: {
    eventId: string
    paymentId: string
    userId: string
    email: string
    amountKobo: number
    reference: string
    failureReason: string
    failureCode?: string
    occurredAt: string
  }
}

export interface PaymentRefundedInngestEvent {
  name: 'doculet/payment.refunded'
  data: {
    eventId: string
    paymentId: string
    userId: string
    email: string
    amountKobo: number
    reference: string
    refundReference: string
    refundReason?: string
    refundedBy?: string
    occurredAt: string
  }
}

// ============================================================================
// Status Events
// ============================================================================

export interface StatusCheckRequestedInngestEvent {
  name: 'doculet/status.check_requested'
  data: {
    eventId: string
    requestedBy?: string
    occurredAt: string
  }
}

export interface StatusServiceDownInngestEvent {
  name: 'doculet/status.service_down'
  data: {
    eventId: string
    services: string[]
    serviceNames: string[]
    occurredAt: string
  }
}

export interface StatusServiceRecoveredInngestEvent {
  name: 'doculet/status.service_recovered'
  data: {
    eventId: string
    services: string[]
    serviceNames: string[]
    occurredAt: string
  }
}

// ============================================================================
// Combined Events Type
// ============================================================================

export type InngestEvents = {
  // User events
  'doculet/user.registered': UserRegisteredInngestEvent
  'doculet/user.onboarding_completed': UserOnboardingCompletedInngestEvent

  // Document events
  'doculet/document.uploaded': DocumentUploadedInngestEvent
  'doculet/document.verified': DocumentVerifiedInngestEvent
  'doculet/document.rejected': DocumentRejectedInngestEvent

  // Verification events (legacy doculet prefix)
  'doculet/verification.completed': VerificationCompletedInngestEvent
  'doculet/verification.failed': VerificationFailedInngestEvent
  'doculet/verification.expiring': VerificationExpiringInngestEvent
  'doculet/verification.expired': VerificationExpiredInngestEvent
  'doculet/verification.expiry_check_completed': VerificationExpiryCheckCompletedInngestEvent

  // Wallet events
  'doculet/wallet.reservations_cleaned': WalletReservationsCleanedInngestEvent

  // Verification pipeline events
  'verification/document.uploaded': VerificationDocumentUploadedInngestEvent
  'verification/ocr.completed': VerificationOcrCompletedInngestEvent
  'verification/ocr.retry': VerificationOcrRetryInngestEvent
  'verification/analysis.completed': VerificationAnalysisCompletedInngestEvent
  'verification/fraud.detected': VerificationFraudDetectedInngestEvent
  'verification/review.required': VerificationReviewRequiredInngestEvent
  'verification/completed': VerificationPipelineCompletedInngestEvent
  'verification/rejected': VerificationRejectedInngestEvent

  // Identity events
  'doculet/identity.verified': IdentityVerifiedInngestEvent

  // Subscription events
  'doculet/subscription.created': SubscriptionCreatedInngestEvent
  'doculet/subscription.payment_failed': SubscriptionPaymentFailedInngestEvent
  'doculet/subscription.cancelled': SubscriptionCancelledInngestEvent
  'doculet/subscription.renewed': SubscriptionRenewedInngestEvent

  // Sponsorship events
  'doculet/sponsorship.created': SponsorshipCreatedInngestEvent
  'doculet/sponsorship.completed': SponsorshipCompletedInngestEvent

  // Application events
  'doculet/application.submitted': ApplicationSubmittedInngestEvent
  'doculet/application.status_changed': ApplicationStatusChangedInngestEvent

  // Transaction events
  'doculet/transaction.completed': TransactionCompletedInngestEvent

  // Payment events (PayStack)
  'doculet/payment.initiated': PaymentInitiatedInngestEvent
  'doculet/payment.completed': PaymentCompletedInngestEvent
  'doculet/payment.failed': PaymentFailedInngestEvent
  'doculet/payment.refunded': PaymentRefundedInngestEvent

  // Status events
  'doculet/status.check_requested': StatusCheckRequestedInngestEvent
  'doculet/status.service_down': StatusServiceDownInngestEvent
  'doculet/status.service_recovered': StatusServiceRecoveredInngestEvent
}

// ============================================================================
// Mapping from Domain Events to Inngest Events
// ============================================================================

/**
 * Domain event types that should be forwarded to Inngest
 *
 * These events require durable processing:
 * - External API calls (email, SMS, payment providers)
 * - Operations that need retry logic
 * - Long-running workflows
 */
export const INNGEST_EVENT_MAPPING: Record<string, keyof InngestEvents> = {
  // User events
  'user.registered': 'doculet/user.registered',
  'user.onboarding_completed': 'doculet/user.onboarding_completed',

  // Document events
  'document.uploaded': 'doculet/document.uploaded',
  'document.verified': 'doculet/document.verified',
  'document.rejected': 'doculet/document.rejected',

  // Verification events (legacy)
  'verification.completed': 'doculet/verification.completed',
  'verification.failed': 'doculet/verification.failed',
  'verification.expiring': 'doculet/verification.expiring',
  'verification.expired': 'doculet/verification.expired',
  'verification.expiry_check_completed': 'doculet/verification.expiry_check_completed',

  // Wallet events
  'wallet.reservations_cleaned': 'doculet/wallet.reservations_cleaned',

  // Verification pipeline events
  'verification.document_uploaded': 'verification/document.uploaded',
  'verification.ocr_completed': 'verification/ocr.completed',
  'verification.ocr_retry': 'verification/ocr.retry',
  'verification.analysis_completed': 'verification/analysis.completed',
  'verification.fraud_detected': 'verification/fraud.detected',
  'verification.review_required': 'verification/review.required',
  'verification.pipeline_completed': 'verification/completed',
  'verification.rejected': 'verification/rejected',

  // Identity events
  'identity.verified': 'doculet/identity.verified',

  // Subscription events
  'subscription.created': 'doculet/subscription.created',
  'subscription.payment_failed': 'doculet/subscription.payment_failed',
  'subscription.cancelled': 'doculet/subscription.cancelled',
  'subscription.renewed': 'doculet/subscription.renewed',

  // Sponsorship events
  'sponsorship.created': 'doculet/sponsorship.created',
  'sponsorship.completed': 'doculet/sponsorship.completed',

  // Application events
  'application.submitted': 'doculet/application.submitted',
  'application.status_changed': 'doculet/application.status_changed',

  // Transaction events
  'transaction.completed': 'doculet/transaction.completed',

  // Payment events (PayStack)
  'payment.initiated': 'doculet/payment.initiated',
  'payment.completed': 'doculet/payment.completed',
  'payment.failed': 'doculet/payment.failed',
  'payment.refunded': 'doculet/payment.refunded',

  // Status events
  'status.check_requested': 'doculet/status.check_requested',
  'status.service_down': 'doculet/status.service_down',
  'status.service_recovered': 'doculet/status.service_recovered',
}
