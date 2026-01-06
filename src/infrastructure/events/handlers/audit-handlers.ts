/**
 * Audit Event Handlers
 *
 * Handles domain events to create audit log entries.
 * All significant actions are recorded for compliance and debugging.
 */

import type { DomainEvent } from '@/domain/shared/entities'
import type {
  UserSuspendedEvent,
} from '@/domain/user/events/user-events'
import type {
  DocumentUploadedEvent,
  DocumentVerifiedEvent,
  DocumentRejectedEvent,
  ShareLinkAccessedEvent,
} from '@/domain/document/events/document-events'
import type {
  VerificationStartedEvent,
  VerificationCompletedEvent,
  VerificationRejectedEvent,
  FraudDetectedEvent,
} from '@/domain/verification/events/verification-events'
import type {
  WalletFundedEvent,
  WalletDebitedEvent,
  WalletFrozenEvent,
} from '@/domain/payment/events/wallet-events'
import type {
  TransactionCompletedEvent,
  TransactionFailedEvent,
  TransactionRefundedEvent,
} from '@/domain/payment/events/transaction-events'
import type {
  SubscriptionCreatedEvent,
  SubscriptionCancelledEvent,
} from '@/domain/payment/events/subscription-events'
// TODO: Add SponsorshipCreatedEvent when sponsorship audit handlers are implemented
import type {
  ApplicationSubmittedEvent,
  ApplicationRejectedEvent,
} from '@/domain/university/events/application-events'
import { eventBus } from '../event-bus'
import { getSupabaseAuditLogService } from './supabase-audit-service'

// ============================================================================
// Types
// ============================================================================

interface AuditLogEntry {
  eventType: string
  aggregateId: string
  aggregateType: string
  action: string
  resourceType: string
  resourceId: string
  actorId?: string
  description: string
  metadata: Record<string, unknown>
  severity: 'info' | 'warning' | 'critical'
  timestamp: Date
}

// ============================================================================
// Audit Log Service Interface
// ============================================================================

interface IAuditLogService {
  create(entry: AuditLogEntry): Promise<void>
}

// In-memory implementation for development/testing
class InMemoryAuditLogService implements IAuditLogService {
  private logs: AuditLogEntry[] = []

  async create(entry: AuditLogEntry): Promise<void> {
    this.logs.push(entry)
    if (process.env.NODE_ENV === 'development') {
      console.warn('[AuditLog]', entry.action, entry.resourceType, entry.resourceId)
    }
  }

  getLogs(): AuditLogEntry[] {
    return [...this.logs]
  }
}

// Default to Supabase in production, in-memory for development without DB
let auditService: IAuditLogService

// Initialize the audit service based on environment
function getAuditService(): IAuditLogService {
  if (!auditService) {
    // Use Supabase service if we have database config
    if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
      auditService = getSupabaseAuditLogService()
    } else {
      auditService = new InMemoryAuditLogService()
    }
  }
  return auditService
}

export function setAuditService(service: IAuditLogService): void {
  auditService = service
}

// ============================================================================
// Type-safe event property extraction
// ============================================================================

/**
 * Helper to safely extract a property from an event.
 * Events extend DomainEvent but have additional properties based on their type.
 */
function getEventProperty<T>(event: DomainEvent, key: string): T | undefined {
  return (event as unknown as Record<string, T>)[key]
}

// ============================================================================
// Event to Audit Log Mapping
// ============================================================================

const EVENT_AUDIT_CONFIG: Record<
  string,
  { action: string; severity: 'info' | 'warning' | 'critical'; description: (event: DomainEvent) => string }
> = {
  // User events
  'user.registered': {
    action: 'create',
    severity: 'info',
    description: () => 'User account created',
  },
  'user.email_verified': {
    action: 'verify',
    severity: 'info',
    description: () => 'Email address verified',
  },
  'user.suspended': {
    action: 'suspend',
    severity: 'warning',
    description: (e) => {
      const event = e as UserSuspendedEvent
      return `User suspended: ${event.reason ?? 'No reason'}`
    },
  },
  'user.deleted': {
    action: 'delete',
    severity: 'critical',
    description: () => 'User account deleted',
  },
  'user.logged_in': {
    action: 'login',
    severity: 'info',
    description: () => 'User logged in',
  },
  'user.logged_out': {
    action: 'logout',
    severity: 'info',
    description: () => 'User logged out',
  },

  // Document events
  'document.uploaded': {
    action: 'create',
    severity: 'info',
    description: (e) => {
      const event = e as DocumentUploadedEvent
      return `Document uploaded: ${event.documentType}`
    },
  },
  'document.verified': {
    action: 'verify',
    severity: 'info',
    description: (e) => {
      const event = e as DocumentVerifiedEvent
      return `Document verified with score: ${event.trustScore}`
    },
  },
  'document.rejected': {
    action: 'reject',
    severity: 'warning',
    description: (e) => {
      const event = e as DocumentRejectedEvent
      return `Document rejected: ${event.reason}`
    },
  },
  'document.archived': {
    action: 'delete',
    severity: 'info',
    description: () => 'Document archived',
  },

  // Share link events (note: event types are 'document.share_link_*')
  'document.share_link_created': {
    action: 'share',
    severity: 'info',
    description: () => 'Share link created',
  },
  'document.share_link_accessed': {
    action: 'read',
    severity: 'info',
    description: (e) => {
      const event = e as ShareLinkAccessedEvent
      return `Share link accessed by ${event.viewerEmail ?? 'anonymous'}`
    },
  },
  'document.share_link_revoked': {
    action: 'revoke',
    severity: 'info',
    description: () => 'Share link revoked',
  },

  // Verification events
  'verification.started': {
    action: 'create',
    severity: 'info',
    description: (e) => {
      const event = e as VerificationStartedEvent
      return `Verification started: tier ${event.tier}`
    },
  },
  'verification.completed': {
    action: 'verify',
    severity: 'info',
    description: (e) => {
      const event = e as VerificationCompletedEvent
      return `Verification completed with score: ${event.trustScore}`
    },
  },
  'verification.rejected': {
    action: 'reject',
    severity: 'warning',
    description: (e) => {
      const event = e as VerificationRejectedEvent
      return `Verification rejected: ${event.reason}`
    },
  },
  'verification.fraud_detected': {
    action: 'verify',
    severity: 'critical',
    description: (e) => {
      const event = e as FraudDetectedEvent
      return `Fraud detected: ${event.overallRiskLevel} risk`
    },
  },

  // Wallet events
  'wallet.created': {
    action: 'create',
    severity: 'info',
    description: () => 'Wallet created',
  },
  'wallet.funded': {
    action: 'update',
    severity: 'info',
    description: (e) => {
      const event = e as WalletFundedEvent
      return `Wallet funded: ${event.amountKobo} kobo`
    },
  },
  'wallet.debited': {
    action: 'update',
    severity: 'info',
    description: (e) => {
      const event = e as WalletDebitedEvent
      return `Wallet debited: ${event.amountKobo} kobo`
    },
  },
  'wallet.frozen': {
    action: 'suspend',
    severity: 'warning',
    description: (e) => {
      const event = e as WalletFrozenEvent
      return `Wallet frozen: ${event.reason}`
    },
  },

  // Transaction events
  'transaction.completed': {
    action: 'update',
    severity: 'info',
    description: (e) => {
      const event = e as TransactionCompletedEvent
      return `Transaction completed: ${event.amountKobo} kobo`
    },
  },
  'transaction.failed': {
    action: 'update',
    severity: 'warning',
    description: (e) => {
      const event = e as TransactionFailedEvent
      return `Transaction failed: ${event.reason}`
    },
  },
  'transaction.refunded': {
    action: 'update',
    severity: 'info',
    description: (e) => {
      const event = e as TransactionRefundedEvent
      return `Transaction refunded: ${event.amountKobo} kobo`
    },
  },

  // Subscription events
  'subscription.created': {
    action: 'create',
    severity: 'info',
    description: (e) => {
      const event = e as SubscriptionCreatedEvent
      return `Subscription created: ${event.planType}`
    },
  },
  'subscription.cancelled': {
    action: 'update',
    severity: 'info',
    description: (e) => {
      const event = e as SubscriptionCancelledEvent
      return `Subscription cancelled: ${event.reason}`
    },
  },

  // Sponsorship events
  'sponsorship.created': {
    action: 'create',
    severity: 'info',
    description: () => 'Sponsorship relationship created',
  },
  'sponsorship.revoked': {
    action: 'update',
    severity: 'warning',
    description: (e) => {
      const reason = getEventProperty<string>(e, 'reason')
      return `Sponsorship revoked: ${reason ?? 'No reason'}`
    },
  },

  // Application events
  'application.submitted': {
    action: 'create',
    severity: 'info',
    description: (e) => {
      const event = e as ApplicationSubmittedEvent
      return `Application submitted for program: ${event.programId}`
    },
  },
  'application.accepted': {
    action: 'approve',
    severity: 'info',
    description: () => 'Application approved',
  },
  'application.rejected': {
    action: 'reject',
    severity: 'info',
    description: (e) => {
      const event = e as ApplicationRejectedEvent
      return `Application rejected: ${event.reason ?? 'No reason provided'}`
    },
  },
}

// ============================================================================
// Handler
// ============================================================================

async function handleAuditableEvent(event: DomainEvent): Promise<void> {
  const config = EVENT_AUDIT_CONFIG[event.eventType]

  if (!config) {
    // Skip events without audit config
    return
  }

  // Extract userId from event if present (many events have this property)
  const actorId = getEventProperty<string>(event, 'userId')

  const entry: AuditLogEntry = {
    eventType: event.eventType,
    aggregateId: event.aggregateId,
    aggregateType: event.aggregateType,
    action: config.action,
    resourceType: event.aggregateType.toLowerCase(),
    resourceId: event.aggregateId,
    actorId,
    description: config.description(event),
    metadata: {
      eventId: event.eventId,
      eventType: event.eventType,
      aggregateId: event.aggregateId,
      aggregateType: event.aggregateType,
      occurredAt: event.occurredAt.toISOString(),
      version: event.version,
    },
    severity: config.severity,
    timestamp: event.occurredAt,
  }

  await getAuditService().create(entry)
}

// ============================================================================
// Registration
// ============================================================================

export function registerAuditHandlers(): void {
  // Subscribe to all events with low priority (runs last)
  eventBus.subscribe('*', handleAuditableEvent, -100)
}
