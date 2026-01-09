/**
 * Disbursement Event Handlers
 *
 * Handles domain events related to disbursements.
 * Coordinates notifications, analytics, and cross-context integrations.
 */

import type { DomainEvent } from '@/domain/shared/entities'
import type {
  DisbursementCreatedEvent,
  DisbursementApprovedEvent,
  DisbursementRejectedEvent,
  DisbursementProcessingEvent,
  DisbursementCompletedEvent,
  DisbursementFailedEvent,
  DisbursementCancelledEvent,
  DisbursementRefundedEvent,
} from '@/domain/sponsorship/events/disbursement-events'
import { eventBus } from '../event-bus'

// ============================================================================
// Types
// ============================================================================

interface NotificationService {
  notifyDisbursementCreated(
    recipientId: string,
    sponsorId: string,
    amountKobo: number,
    currency: string,
    purpose: string
  ): Promise<void>
  notifyDisbursementApproved(
    recipientId: string,
    disbursementId: string,
    amountKobo: number
  ): Promise<void>
  notifyDisbursementRejected(
    recipientId: string,
    disbursementId: string,
    reason: string
  ): Promise<void>
  notifyDisbursementCompleted(
    recipientId: string,
    disbursementId: string,
    amountKobo: number,
    transactionId?: string
  ): Promise<void>
  notifyDisbursementFailed(
    recipientId: string,
    sponsorId: string,
    disbursementId: string,
    reason: string
  ): Promise<void>
}

interface AnalyticsService {
  trackDisbursement(event: string, properties: Record<string, unknown>): void
}

// ============================================================================
// Services (to be injected)
// ============================================================================

let notificationService: NotificationService | null = null
let analyticsService: AnalyticsService | null = null

export function setNotificationService(service: NotificationService): void {
  notificationService = service
}

export function setAnalyticsService(service: AnalyticsService): void {
  analyticsService = service
}

// ============================================================================
// Event Handlers
// ============================================================================

/**
 * Handle disbursement created event
 */
async function handleDisbursementCreated(event: DomainEvent): Promise<void> {
  const typedEvent = event as DisbursementCreatedEvent

  // Log for development
  if (process.env.NODE_ENV === 'development') {
    console.debug('[DisbursementHandler] Disbursement created:', {
      disbursementId: event.aggregateId,
      sponsorId: typedEvent.sponsorId,
      recipientId: typedEvent.recipientId,
      amountKobo: typedEvent.amountKobo,
      currency: typedEvent.currency,
      purpose: typedEvent.purpose,
    })
  }

  // Send notification to recipient
  if (notificationService) {
    await notificationService.notifyDisbursementCreated(
      typedEvent.recipientId,
      typedEvent.sponsorId,
      typedEvent.amountKobo,
      typedEvent.currency,
      typedEvent.purpose
    )
  }

  // Track analytics
  if (analyticsService) {
    analyticsService.trackDisbursement('disbursement_created', {
      disbursementId: event.aggregateId,
      sponsorId: typedEvent.sponsorId,
      recipientId: typedEvent.recipientId,
      amountKobo: typedEvent.amountKobo,
      currency: typedEvent.currency,
      purpose: typedEvent.purpose,
      recipientType: typedEvent.recipientType,
    })
  }
}

/**
 * Handle disbursement approved event
 */
async function handleDisbursementApproved(event: DomainEvent): Promise<void> {
  const typedEvent = event as DisbursementApprovedEvent

  if (process.env.NODE_ENV === 'development') {
    console.debug('[DisbursementHandler] Disbursement approved:', {
      disbursementId: event.aggregateId,
      approvedBy: typedEvent.approvedBy,
    })
  }

  // Notify recipient that disbursement was approved
  if (notificationService) {
    // Note: Would need to fetch amount from disbursement in production
    await notificationService.notifyDisbursementApproved(
      typedEvent.recipientId,
      event.aggregateId,
      0 // Amount would be fetched in production
    )
  }

  // Track analytics
  if (analyticsService) {
    analyticsService.trackDisbursement('disbursement_approved', {
      disbursementId: event.aggregateId,
      sponsorId: typedEvent.sponsorId,
      recipientId: typedEvent.recipientId,
      approvedBy: typedEvent.approvedBy,
    })
  }
}

/**
 * Handle disbursement rejected event
 */
async function handleDisbursementRejected(event: DomainEvent): Promise<void> {
  const typedEvent = event as DisbursementRejectedEvent

  if (process.env.NODE_ENV === 'development') {
    console.warn('[DisbursementHandler] Disbursement rejected:', {
      disbursementId: event.aggregateId,
      rejectedBy: typedEvent.rejectedBy,
      reason: typedEvent.reason,
    })
  }

  // Notify recipient that disbursement was rejected
  if (notificationService) {
    await notificationService.notifyDisbursementRejected(
      typedEvent.recipientId,
      event.aggregateId,
      typedEvent.reason
    )
  }

  // Track analytics
  if (analyticsService) {
    analyticsService.trackDisbursement('disbursement_rejected', {
      disbursementId: event.aggregateId,
      sponsorId: typedEvent.sponsorId,
      recipientId: typedEvent.recipientId,
      rejectedBy: typedEvent.rejectedBy,
      reason: typedEvent.reason,
    })
  }
}

/**
 * Handle disbursement processing event
 */
async function handleDisbursementProcessing(event: DomainEvent): Promise<void> {
  const typedEvent = event as DisbursementProcessingEvent

  if (process.env.NODE_ENV === 'development') {
    console.debug('[DisbursementHandler] Disbursement processing:', {
      disbursementId: event.aggregateId,
      processedBy: typedEvent.processedBy,
      paymentMethod: typedEvent.paymentMethod,
    })
  }

  // Track analytics
  if (analyticsService) {
    analyticsService.trackDisbursement('disbursement_processing', {
      disbursementId: event.aggregateId,
      sponsorId: typedEvent.sponsorId,
      recipientId: typedEvent.recipientId,
      processedBy: typedEvent.processedBy,
      paymentMethod: typedEvent.paymentMethod,
    })
  }
}

/**
 * Handle disbursement completed event
 */
async function handleDisbursementCompleted(event: DomainEvent): Promise<void> {
  const typedEvent = event as DisbursementCompletedEvent

  if (process.env.NODE_ENV === 'development') {
    console.debug('[DisbursementHandler] Disbursement completed:', {
      disbursementId: event.aggregateId,
      transactionId: typedEvent.transactionId,
      paymentReference: typedEvent.paymentReference,
    })
  }

  // Notify recipient that disbursement is complete
  if (notificationService) {
    await notificationService.notifyDisbursementCompleted(
      typedEvent.recipientId,
      event.aggregateId,
      0, // Amount would be fetched in production
      typedEvent.transactionId
    )
  }

  // Track analytics
  if (analyticsService) {
    analyticsService.trackDisbursement('disbursement_completed', {
      disbursementId: event.aggregateId,
      sponsorId: typedEvent.sponsorId,
      recipientId: typedEvent.recipientId,
      transactionId: typedEvent.transactionId,
      paymentReference: typedEvent.paymentReference,
    })
  }
}

/**
 * Handle disbursement failed event
 */
async function handleDisbursementFailed(event: DomainEvent): Promise<void> {
  const typedEvent = event as DisbursementFailedEvent

  if (process.env.NODE_ENV === 'development') {
    console.error('[DisbursementHandler] Disbursement failed:', {
      disbursementId: event.aggregateId,
      failureReason: typedEvent.failureReason,
    })
  }

  // Notify both sponsor and recipient of failure
  if (notificationService) {
    await notificationService.notifyDisbursementFailed(
      typedEvent.recipientId,
      typedEvent.sponsorId,
      event.aggregateId,
      typedEvent.failureReason
    )
  }

  // Track analytics
  if (analyticsService) {
    analyticsService.trackDisbursement('disbursement_failed', {
      disbursementId: event.aggregateId,
      sponsorId: typedEvent.sponsorId,
      recipientId: typedEvent.recipientId,
      failureReason: typedEvent.failureReason,
    })
  }
}

/**
 * Handle disbursement cancelled event
 */
async function handleDisbursementCancelled(event: DomainEvent): Promise<void> {
  const typedEvent = event as DisbursementCancelledEvent

  if (process.env.NODE_ENV === 'development') {
    console.warn('[DisbursementHandler] Disbursement cancelled:', {
      disbursementId: event.aggregateId,
      cancelledBy: typedEvent.cancelledBy,
      reason: typedEvent.reason,
    })
  }

  // Track analytics
  if (analyticsService) {
    analyticsService.trackDisbursement('disbursement_cancelled', {
      disbursementId: event.aggregateId,
      sponsorId: typedEvent.sponsorId,
      recipientId: typedEvent.recipientId,
      cancelledBy: typedEvent.cancelledBy,
      reason: typedEvent.reason,
    })
  }
}

/**
 * Handle disbursement refunded event
 */
async function handleDisbursementRefunded(event: DomainEvent): Promise<void> {
  const typedEvent = event as DisbursementRefundedEvent

  if (process.env.NODE_ENV === 'development') {
    console.warn('[DisbursementHandler] Disbursement refunded:', {
      disbursementId: event.aggregateId,
      refundedBy: typedEvent.refundedBy,
      reason: typedEvent.reason,
    })
  }

  // Track analytics
  if (analyticsService) {
    analyticsService.trackDisbursement('disbursement_refunded', {
      disbursementId: event.aggregateId,
      sponsorId: typedEvent.sponsorId,
      recipientId: typedEvent.recipientId,
      refundedBy: typedEvent.refundedBy,
      reason: typedEvent.reason,
    })
  }
}

// ============================================================================
// Registration
// ============================================================================

export function registerDisbursementHandlers(): void {
  eventBus.subscribe('disbursement.created', handleDisbursementCreated)
  eventBus.subscribe('disbursement.approved', handleDisbursementApproved)
  eventBus.subscribe('disbursement.rejected', handleDisbursementRejected)
  eventBus.subscribe('disbursement.processing', handleDisbursementProcessing)
  eventBus.subscribe('disbursement.completed', handleDisbursementCompleted)
  eventBus.subscribe('disbursement.failed', handleDisbursementFailed)
  eventBus.subscribe('disbursement.cancelled', handleDisbursementCancelled)
  eventBus.subscribe('disbursement.refunded', handleDisbursementRefunded)
}
