/**
 * Notification Event Handlers
 *
 * Handles domain events to send notifications via email, SMS, or in-app.
 */

import type { DomainEvent } from '@/domain/shared/entities'
import type {
  UserRegisteredEvent,
  UserSuspendedEvent,
} from '@/domain/user/events/user-events'
import type {
  DocumentVerifiedEvent,
  DocumentRejectedEvent,
} from '@/domain/document/events/document-events'
import type {
  FraudDetectedEvent,
} from '@/domain/verification/events/verification-events'
import type {
  WalletFundedEvent,
  InsufficientCreditsEvent,
} from '@/domain/payment/events/wallet-events'
import type {
  SubscriptionCreatedEvent,
  SubscriptionCancelledEvent,
  SubscriptionPaymentFailedEvent,
} from '@/domain/payment/events/subscription-events'
import type {
  InvitationSentEvent,
  InvitationAcceptedEvent,
  InvitationDeclinedEvent,
  InvitationExpiredEvent,
  InvitationCancelledEvent,
} from '@/domain/sponsorship/events/invitation-events'
import type {
  SponsorshipCreatedEvent,
  SponsorshipAcceptedEvent,
  SponsorshipDeclinedEvent,
  SponsorshipRevokedEvent,
} from '@/domain/sponsorship/events/sponsorship-events'
import type {
  AttestationCreatedEvent,
  AttestationSignedEvent,
  AttestationApprovedEvent,
  AttestationFraudFlaggedEvent,
  AttestationRejectedEvent,
} from '@/domain/sponsorship/events/attestation-events'
import type {
  ApplicationSubmittedEvent,
  ApplicationAcceptedEvent,
} from '@/domain/university/events/application-events'
import { eventBus } from '../event-bus'

// ============================================================================
// Types
// ============================================================================

export type NotificationChannel = 'email' | 'sms' | 'in_app' | 'push'

export interface NotificationPayload {
  userId: string
  channel: NotificationChannel
  template: string
  subject?: string
  title: string
  body: string
  data?: Record<string, unknown>
  actionUrl?: string
  actionLabel?: string
  priority?: 'low' | 'normal' | 'high' | 'urgent'
}

// ============================================================================
// Notification Service Interface
// ============================================================================

interface INotificationService {
  send(payload: NotificationPayload): Promise<void>
  sendBatch(payloads: NotificationPayload[]): Promise<void>
}

// In-memory implementation for development
class InMemoryNotificationService implements INotificationService {
  private queue: NotificationPayload[] = []

  async send(payload: NotificationPayload): Promise<void> {
    this.queue.push(payload)
    if (process.env.NODE_ENV === 'development') {
      console.warn('[Notification]', payload.channel, payload.template, payload.title)
    }
  }

  async sendBatch(payloads: NotificationPayload[]): Promise<void> {
    for (const payload of payloads) {
      await this.send(payload)
    }
  }

  getQueue(): NotificationPayload[] {
    return [...this.queue]
  }
}

let notificationService: INotificationService = new InMemoryNotificationService()

export function setNotificationService(service: INotificationService): void {
  notificationService = service
}

// ============================================================================
// Event Handlers
// ============================================================================

// User Events

async function handleUserRegistered(event: DomainEvent): Promise<void> {
  const typedEvent = event as UserRegisteredEvent

  await notificationService.send({
    userId: event.aggregateId,
    channel: 'email',
    template: 'welcome',
    subject: 'Welcome to Doculet!',
    title: 'Welcome to Doculet',
    body: 'Your account has been created. Please verify your email to get started.',
    data: { email: typedEvent.email, role: typedEvent.role },
    actionUrl: '/verify-email',
    actionLabel: 'Verify Email',
  })
}

async function handleEmailVerified(_event: DomainEvent): Promise<void> {
  await notificationService.send({
    userId: _event.aggregateId,
    channel: 'in_app',
    template: 'email_verified',
    title: 'Email Verified',
    body: 'Your email has been verified. Complete your profile to continue.',
    actionUrl: '/onboarding',
    actionLabel: 'Complete Profile',
  })
}

async function handleUserSuspended(event: DomainEvent): Promise<void> {
  const typedEvent = event as UserSuspendedEvent

  await notificationService.send({
    userId: event.aggregateId,
    channel: 'email',
    template: 'account_suspended',
    subject: 'Account Suspended',
    title: 'Your Account Has Been Suspended',
    body: `Your account has been suspended. Reason: ${typedEvent.reason ?? 'Policy violation'}`,
    priority: 'high',
  })
}

// Document Events

async function handleDocumentVerified(event: DomainEvent): Promise<void> {
  const typedEvent = event as DocumentVerifiedEvent

  await notificationService.send({
    userId: typedEvent.userId,
    channel: 'in_app',
    template: 'document_verified',
    title: 'Document Verified',
    body: `Your ${typedEvent.documentType} has been verified with a trust score of ${typedEvent.trustScore}%.`,
    actionUrl: `/documents/${event.aggregateId}`,
    actionLabel: 'View Document',
  })

  await notificationService.send({
    userId: typedEvent.userId,
    channel: 'email',
    template: 'document_verified_email',
    subject: 'Document Verification Complete',
    title: 'Document Verified',
    body: `Your ${typedEvent.documentType} has been verified successfully.`,
    data: { trustScore: typedEvent.trustScore, documentType: typedEvent.documentType },
  })
}

async function handleDocumentRejected(event: DomainEvent): Promise<void> {
  const typedEvent = event as DocumentRejectedEvent

  await notificationService.send({
    userId: typedEvent.userId,
    channel: 'in_app',
    template: 'document_rejected',
    title: 'Document Rejected',
    body: `Your ${typedEvent.documentType} could not be verified. Reason: ${typedEvent.reason}`,
    actionUrl: `/documents/${event.aggregateId}`,
    actionLabel: 'View Details',
    priority: 'high',
  })

  await notificationService.send({
    userId: typedEvent.userId,
    channel: 'email',
    template: 'document_rejected_email',
    subject: 'Document Verification Failed',
    title: 'Document Could Not Be Verified',
    body: `Your ${typedEvent.documentType} was rejected. Please review and resubmit.`,
    data: { reason: typedEvent.reason, documentType: typedEvent.documentType },
    priority: 'high',
  })
}

// Fraud Detection

async function handleFraudDetected(event: DomainEvent): Promise<void> {
  const typedEvent = event as FraudDetectedEvent

  // Notify user (without revealing too much)
  await notificationService.send({
    userId: typedEvent.userId,
    channel: 'in_app',
    template: 'verification_review',
    title: 'Verification Requires Review',
    body: 'Your document is being reviewed by our team. We will update you shortly.',
    priority: 'high',
  })

  // In production, would also notify admin team
}

// Wallet Events

async function handleWalletFunded(event: DomainEvent): Promise<void> {
  const typedEvent = event as WalletFundedEvent
  const amountNGN = (typedEvent.amountKobo / 100).toFixed(2)

  await notificationService.send({
    userId: typedEvent.userId,
    channel: 'in_app',
    template: 'wallet_funded',
    title: 'Wallet Funded',
    body: `NGN ${amountNGN} has been added to your wallet.`,
  })

  await notificationService.send({
    userId: typedEvent.userId,
    channel: 'email',
    template: 'wallet_funded_email',
    subject: 'Wallet Funded Successfully',
    title: 'Payment Received',
    body: `NGN ${amountNGN} has been added to your Doculet wallet.`,
    data: { amount: amountNGN, transactionId: typedEvent.transactionId },
  })
}

async function handleInsufficientCredits(event: DomainEvent): Promise<void> {
  const typedEvent = event as InsufficientCreditsEvent
  const requestedNGN = (typedEvent.requestedKobo / 100).toFixed(2)
  const availableNGN = (typedEvent.availableKobo / 100).toFixed(2)

  await notificationService.send({
    userId: typedEvent.userId,
    channel: 'in_app',
    template: 'insufficient_credits',
    title: 'Insufficient Credits',
    body: `You need NGN ${requestedNGN} but only have NGN ${availableNGN}. Top up your wallet to continue.`,
    actionUrl: '/wallet/fund',
    actionLabel: 'Fund Wallet',
    priority: 'high',
  })
}

// Subscription Events

async function handleSubscriptionCreated(event: DomainEvent): Promise<void> {
  const typedEvent = event as SubscriptionCreatedEvent

  await notificationService.send({
    userId: typedEvent.userId,
    channel: 'email',
    template: 'subscription_created',
    subject: `Welcome to Doculet ${typedEvent.planType}!`,
    title: 'Subscription Activated',
    body: `Your ${typedEvent.planType} subscription is now active. Enjoy enhanced features!`,
    data: { planType: typedEvent.planType, billingCycle: typedEvent.billingCycle },
  })
}

async function handleSubscriptionCancelled(event: DomainEvent): Promise<void> {
  const typedEvent = event as SubscriptionCancelledEvent

  await notificationService.send({
    userId: typedEvent.userId,
    channel: 'email',
    template: 'subscription_cancelled',
    subject: 'Subscription Cancelled',
    title: 'Subscription Cancelled',
    body: `Your ${typedEvent.planType} subscription has been cancelled. You can continue using it until ${typedEvent.effectiveDate}.`,
    data: { planType: typedEvent.planType, effectiveDate: typedEvent.effectiveDate },
  })
}

async function handleSubscriptionPaymentFailed(event: DomainEvent): Promise<void> {
  const typedEvent = event as SubscriptionPaymentFailedEvent

  await notificationService.send({
    userId: typedEvent.userId,
    channel: 'email',
    template: 'payment_failed',
    subject: 'Payment Failed - Action Required',
    title: 'Payment Failed',
    body: `We couldn't process your subscription payment. Please update your payment method.`,
    actionUrl: '/settings/billing',
    actionLabel: 'Update Payment',
    priority: 'urgent',
  })
}

// Sponsorship Events

async function handleSponsorInvitationSent(event: DomainEvent): Promise<void> {
  const typedEvent = event as InvitationSentEvent

  // Note: Email is sent directly to sponsor, not via user notification system
  if (process.env.NODE_ENV === 'development') {
    console.warn('[Notification] Would send sponsor invitation email to:', typedEvent.sponsorEmail)
  }
}

async function handleInvitationAccepted(event: DomainEvent): Promise<void> {
  const typedEvent = event as InvitationAcceptedEvent

  // Notify the student that their invitation was accepted
  await notificationService.send({
    userId: typedEvent.studentId,
    channel: 'email',
    template: 'invitation_accepted',
    subject: 'Your Sponsor Invitation Was Accepted',
    title: 'Sponsor Invitation Accepted',
    body: 'Great news! Your sponsor has accepted the invitation and is now linked to your account.',
    actionUrl: `/sponsorships/${typedEvent.sponsorshipId}`,
    actionLabel: 'View Sponsorship',
  })

  await notificationService.send({
    userId: typedEvent.studentId,
    channel: 'in_app',
    template: 'invitation_accepted',
    title: 'Sponsor Invitation Accepted',
    body: 'Your sponsor has accepted the invitation.',
    actionUrl: `/sponsorships/${typedEvent.sponsorshipId}`,
    actionLabel: 'View Sponsorship',
  })
}

async function handleInvitationDeclined(event: DomainEvent): Promise<void> {
  const typedEvent = event as InvitationDeclinedEvent

  await notificationService.send({
    userId: typedEvent.studentId,
    channel: 'in_app',
    template: 'invitation_declined',
    title: 'Sponsor Invitation Declined',
    body: typedEvent.reason
      ? `Your sponsor invitation was declined. Reason: ${typedEvent.reason}`
      : 'Your sponsor invitation was declined.',
    priority: 'high',
  })
}

async function handleInvitationExpired(event: DomainEvent): Promise<void> {
  const typedEvent = event as InvitationExpiredEvent

  await notificationService.send({
    userId: typedEvent.studentId,
    channel: 'in_app',
    template: 'invitation_expired',
    title: 'Sponsor Invitation Expired',
    body: 'Your sponsor invitation has expired. You can send a new invitation if needed.',
    actionUrl: '/sponsorships/invite',
    actionLabel: 'Send New Invitation',
  })
}

async function handleInvitationCancelled(event: DomainEvent): Promise<void> {
  const typedEvent = event as InvitationCancelledEvent

  // Log for development; in production could notify sponsor via email
  if (process.env.NODE_ENV === 'development') {
    console.warn('[Notification] Invitation cancelled for:', typedEvent.sponsorEmail)
  }
}

async function handleSponsorshipCreated(event: DomainEvent): Promise<void> {
  const typedEvent = event as SponsorshipCreatedEvent

  // Notify the sponsor that sponsorship was created
  await notificationService.send({
    userId: typedEvent.sponsorId,
    channel: 'email',
    template: 'sponsorship_created',
    subject: 'Sponsorship Created Successfully',
    title: 'Sponsorship Created',
    body: 'You have successfully created a sponsorship. The student has been notified.',
    actionUrl: `/sponsorships/${event.aggregateId}`,
    actionLabel: 'View Sponsorship',
  })

  await notificationService.send({
    userId: typedEvent.sponsorId,
    channel: 'in_app',
    template: 'sponsorship_created',
    title: 'Sponsorship Created',
    body: 'Your sponsorship has been created successfully.',
    actionUrl: `/sponsorships/${event.aggregateId}`,
    actionLabel: 'View Sponsorship',
  })
}

async function handleSponsorshipAccepted(event: DomainEvent): Promise<void> {
  const typedEvent = event as SponsorshipAcceptedEvent

  // Notify the student that sponsorship was accepted
  await notificationService.send({
    userId: typedEvent.studentId,
    channel: 'email',
    template: 'sponsorship_accepted',
    subject: 'Your Sponsorship Has Been Accepted',
    title: 'Sponsorship Accepted',
    body: 'Great news! Your sponsorship has been accepted. You can now access sponsorship features.',
    actionUrl: `/sponsorships/${event.aggregateId}`,
    actionLabel: 'View Sponsorship',
  })

  await notificationService.send({
    userId: typedEvent.studentId,
    channel: 'in_app',
    template: 'sponsorship_accepted',
    title: 'Sponsorship Accepted',
    body: 'Your sponsorship has been accepted.',
    actionUrl: `/sponsorships/${event.aggregateId}`,
    actionLabel: 'View Sponsorship',
  })
}

async function handleSponsorshipDeclined(event: DomainEvent): Promise<void> {
  const typedEvent = event as SponsorshipDeclinedEvent

  // Notify the student that sponsorship was declined
  await notificationService.send({
    userId: typedEvent.studentId,
    channel: 'email',
    template: 'sponsorship_declined',
    subject: 'Sponsorship Request Declined',
    title: 'Sponsorship Declined',
    body: typedEvent.reason
      ? `Your sponsorship request was declined. Reason: ${typedEvent.reason}`
      : 'Your sponsorship request was declined.',
    priority: 'high',
  })

  await notificationService.send({
    userId: typedEvent.studentId,
    channel: 'in_app',
    template: 'sponsorship_declined',
    title: 'Sponsorship Declined',
    body: typedEvent.reason
      ? `Your sponsorship request was declined. Reason: ${typedEvent.reason}`
      : 'Your sponsorship request was declined.',
    priority: 'high',
  })
}

async function handleSponsorshipRevoked(event: DomainEvent): Promise<void> {
  const typedEvent = event as SponsorshipRevokedEvent

  // Notify both parties
  await notificationService.sendBatch([
    {
      userId: typedEvent.studentId,
      channel: 'email',
      template: 'sponsorship_revoked_student',
      subject: 'Sponsorship Has Been Revoked',
      title: 'Sponsorship Revoked',
      body: typedEvent.reason
        ? `Your sponsorship has been revoked. Reason: ${typedEvent.reason}`
        : 'Your sponsorship has been revoked.',
      priority: 'urgent',
    },
    {
      userId: typedEvent.studentId,
      channel: 'in_app',
      template: 'sponsorship_revoked_student',
      title: 'Sponsorship Revoked',
      body: typedEvent.reason
        ? `Your sponsorship has been revoked. Reason: ${typedEvent.reason}`
        : 'Your sponsorship has been revoked.',
      priority: 'urgent',
    },
    {
      userId: typedEvent.sponsorId,
      channel: 'email',
      template: 'sponsorship_revoked_sponsor',
      subject: 'Sponsorship Has Been Revoked',
      title: 'Sponsorship Revoked',
      body: typedEvent.reason
        ? `The sponsorship has been revoked. Reason: ${typedEvent.reason}`
        : 'The sponsorship has been revoked.',
      priority: 'high',
    },
    {
      userId: typedEvent.sponsorId,
      channel: 'in_app',
      template: 'sponsorship_revoked_sponsor',
      title: 'Sponsorship Revoked',
      body: typedEvent.reason
        ? `The sponsorship has been revoked. Reason: ${typedEvent.reason}`
        : 'The sponsorship has been revoked.',
      priority: 'high',
    },
  ])
}

// Attestation Events

async function handleAttestationCreated(event: DomainEvent): Promise<void> {
  const typedEvent = event as AttestationCreatedEvent

  // Notify the sponsor that an attestation was requested
  await notificationService.send({
    userId: typedEvent.sponsorId,
    channel: 'email',
    template: 'attestation_created',
    subject: 'Attestation Request',
    title: 'Attestation Requested',
    body: 'A document requires your attestation. Please review and sign to verify the document.',
    actionUrl: `/attestations/${event.aggregateId}`,
    actionLabel: 'Review Document',
    priority: 'high',
  })

  await notificationService.send({
    userId: typedEvent.sponsorId,
    channel: 'in_app',
    template: 'attestation_created',
    title: 'Attestation Requested',
    body: 'A document requires your attestation.',
    actionUrl: `/attestations/${event.aggregateId}`,
    actionLabel: 'Review Document',
    priority: 'high',
  })
}

async function handleAttestationSigned(event: DomainEvent): Promise<void> {
  const typedEvent = event as AttestationSignedEvent

  // We need to look up the student ID from the attestation - for now notify sponsor
  // In a real implementation, we'd fetch the attestation to get studentId
  await notificationService.send({
    userId: typedEvent.sponsorId,
    channel: 'in_app',
    template: 'attestation_signed_confirmation',
    title: 'Attestation Signed',
    body: 'Your attestation has been recorded and is awaiting approval.',
    actionUrl: `/attestations/${event.aggregateId}`,
    actionLabel: 'View Attestation',
  })

  // In production, would also notify student
  if (process.env.NODE_ENV === 'development') {
    console.warn('[Notification] Attestation signed, student should be notified for attestation:', event.aggregateId)
  }
}

async function handleAttestationApproved(event: DomainEvent): Promise<void> {
  const typedEvent = event as AttestationApprovedEvent

  // In production, we'd look up both sponsor and student IDs
  // For now, log that both parties should be notified
  if (process.env.NODE_ENV === 'development') {
    console.warn('[Notification] Attestation approved by:', typedEvent.approvedBy, 'for attestation:', event.aggregateId)
  }

  // Notify via admin/system channel that approval was processed
  await notificationService.send({
    userId: typedEvent.approvedBy,
    channel: 'in_app',
    template: 'attestation_approved_confirmation',
    title: 'Attestation Approved',
    body: 'The attestation has been approved successfully.',
    actionUrl: `/attestations/${event.aggregateId}`,
    actionLabel: 'View Attestation',
  })
}

async function handleAttestationFraudFlagged(event: DomainEvent): Promise<void> {
  const typedEvent = event as AttestationFraudFlaggedEvent

  // Notify admin team about fraud flag
  // In production, this would go to a dedicated admin notification queue
  if (process.env.NODE_ENV === 'development') {
    console.warn(
      '[Notification] FRAUD FLAGGED - Attestation:',
      event.aggregateId,
      'Reasons:',
      typedEvent.flagReasons,
      'Risk Score:',
      typedEvent.riskScore
    )
  }

  // Send high-priority notification to the user who flagged it
  await notificationService.send({
    userId: typedEvent.flaggedBy,
    channel: 'in_app',
    template: 'attestation_fraud_flagged_confirmation',
    title: 'Fraud Flag Recorded',
    body: 'The attestation has been flagged for fraud review.',
    actionUrl: `/admin/attestations/${event.aggregateId}`,
    actionLabel: 'View Details',
    priority: 'urgent',
  })
}

async function handleAttestationRejected(event: DomainEvent): Promise<void> {
  const typedEvent = event as AttestationRejectedEvent

  // Notify the rejector of confirmation
  await notificationService.send({
    userId: typedEvent.rejectedBy,
    channel: 'in_app',
    template: 'attestation_rejected_confirmation',
    title: 'Attestation Rejected',
    body: `The attestation has been rejected. Reason: ${typedEvent.reason}`,
    actionUrl: `/attestations/${event.aggregateId}`,
    actionLabel: 'View Details',
  })

  // In production, would notify sponsor and student
  if (process.env.NODE_ENV === 'development') {
    console.warn('[Notification] Attestation rejected:', event.aggregateId, 'Reason:', typedEvent.reason)
  }
}

// Application Events

async function handleApplicationSubmitted(event: DomainEvent): Promise<void> {
  const typedEvent = event as ApplicationSubmittedEvent

  await notificationService.send({
    userId: typedEvent.studentId,
    channel: 'email',
    template: 'application_submitted',
    subject: `Application Submitted - ${event.aggregateId}`,
    title: 'Application Submitted',
    body: 'Your application has been submitted successfully and is under review.',
    data: { applicationId: event.aggregateId, programId: typedEvent.programId },
  })
}

async function handleApplicationApproved(event: DomainEvent): Promise<void> {
  const typedEvent = event as ApplicationAcceptedEvent

  await notificationService.send({
    userId: typedEvent.studentId,
    channel: 'email',
    template: 'application_approved',
    subject: 'Congratulations! Your Application Has Been Approved',
    title: 'Application Approved',
    body: 'Great news! Your application has been approved.',
    actionUrl: `/applications/${event.aggregateId}`,
    actionLabel: 'View Details',
    priority: 'high',
  })

  await notificationService.send({
    userId: typedEvent.studentId,
    channel: 'in_app',
    template: 'application_approved',
    title: 'Application Approved!',
    body: 'Your application has been approved. Check your email for details.',
    actionUrl: `/applications/${event.aggregateId}`,
    actionLabel: 'View Details',
    priority: 'high',
  })
}

// ============================================================================
// Registration
// ============================================================================

export function registerNotificationHandlers(): void {
  // User events
  eventBus.subscribe('user.registered', handleUserRegistered)
  eventBus.subscribe('user.email_verified', handleEmailVerified)
  eventBus.subscribe('user.suspended', handleUserSuspended)

  // Document events
  eventBus.subscribe('document.verified', handleDocumentVerified)
  eventBus.subscribe('document.rejected', handleDocumentRejected)

  // Verification events
  eventBus.subscribe('fraud.detected', handleFraudDetected)

  // Wallet events
  eventBus.subscribe('wallet.funded', handleWalletFunded)
  eventBus.subscribe('wallet.insufficient_credits', handleInsufficientCredits)

  // Subscription events
  eventBus.subscribe('subscription.created', handleSubscriptionCreated)
  eventBus.subscribe('subscription.cancelled', handleSubscriptionCancelled)
  eventBus.subscribe('subscription.payment_failed', handleSubscriptionPaymentFailed)

  // Invitation events
  eventBus.subscribe('invitation.sent', handleSponsorInvitationSent)
  eventBus.subscribe('invitation.accepted', handleInvitationAccepted)
  eventBus.subscribe('invitation.declined', handleInvitationDeclined)
  eventBus.subscribe('invitation.expired', handleInvitationExpired)
  eventBus.subscribe('invitation.cancelled', handleInvitationCancelled)

  // Sponsorship events
  eventBus.subscribe('sponsorship.created', handleSponsorshipCreated)
  eventBus.subscribe('sponsorship.accepted', handleSponsorshipAccepted)
  eventBus.subscribe('sponsorship.declined', handleSponsorshipDeclined)
  eventBus.subscribe('sponsorship.revoked', handleSponsorshipRevoked)

  // Attestation events
  eventBus.subscribe('attestation.created', handleAttestationCreated)
  eventBus.subscribe('attestation.signed', handleAttestationSigned)
  eventBus.subscribe('attestation.approved', handleAttestationApproved)
  eventBus.subscribe('attestation.fraud_flagged', handleAttestationFraudFlagged)
  eventBus.subscribe('attestation.rejected', handleAttestationRejected)

  // Application events
  eventBus.subscribe('application.submitted', handleApplicationSubmitted)
  eventBus.subscribe('application.approved', handleApplicationApproved)
}
