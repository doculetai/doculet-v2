/**
 * Notification Aggregate Root
 *
 * Manages the lifecycle of a notification from creation to delivery.
 *
 * Invariants:
 * - A notification must have a recipient and template
 * - Status transitions must follow the state machine
 * - Retry attempts cannot exceed the priority's max retries
 * - Only non-terminal notifications can be cancelled
 */

import { AggregateRoot, createAuditInfo, updateAuditInfo, type AuditInfo } from '@/domain/shared/entities/aggregate-root'
import { Result } from '@/domain/shared/types'
import { ValidationError, InvalidStateTransitionError, GenericDomainError } from '@/domain/shared/errors'
import { NotificationId } from '../value-objects/notification-id'
import { NotificationChannel } from '../value-objects/notification-channel'
import { NotificationStatus } from '../value-objects/notification-status'
import { NotificationPriority } from '../value-objects/notification-priority'
import { TemplateId } from '../value-objects/template-id'
import { TemplateVariables } from '../value-objects/template-variables'
import { NotificationRecipient } from '../entities/notification-recipient'
import {
  NotificationCreatedEvent,
  NotificationQueuedEvent,
  NotificationSentEvent,
  NotificationDeliveredEvent,
  NotificationFailedEvent,
  NotificationStatusChangedEvent,
  NotificationCancelledEvent,
  NotificationRetryScheduledEvent,
  NotificationReadEvent,
  NotificationUnreadEvent,
  NotificationDeletedEvent,
} from '../events/notification-events'

interface CreateNotificationProps {
  userId: string
  recipient: NotificationRecipient
  channel: NotificationChannel
  priority: NotificationPriority
  templateId: TemplateId
  variables: TemplateVariables
  subject?: string
  scheduledFor?: Date
  expiresAt?: Date
  sourceEventId?: string
  correlationId?: string
}

interface ReconstitutedNotificationProps {
  id: NotificationId
  userId: string
  recipient: NotificationRecipient
  channel: NotificationChannel
  status: NotificationStatus
  priority: NotificationPriority
  templateId: TemplateId
  variables: TemplateVariables
  subject: string | null
  scheduledFor: Date | null
  expiresAt: Date | null
  attemptCount: number
  lastAttemptAt: Date | null
  nextRetryAt: Date | null
  lastError: string | null
  providerMessageId: string | null
  sentAt: Date | null
  deliveredAt: Date | null
  isRead: boolean
  readAt: Date | null
  sourceEventId: string | null
  correlationId: string | null
  auditInfo: AuditInfo
  version: number
}

export class Notification extends AggregateRoot<NotificationId> {
  private _userId: string
  private _recipient: NotificationRecipient
  private _channel: NotificationChannel
  private _status: NotificationStatus
  private _priority: NotificationPriority
  private _templateId: TemplateId
  private _variables: TemplateVariables
  private _subject: string | null
  private _scheduledFor: Date | null
  private _expiresAt: Date | null
  private _attemptCount: number
  private _lastAttemptAt: Date | null
  private _nextRetryAt: Date | null
  private _lastError: string | null
  private _providerMessageId: string | null
  private _sentAt: Date | null
  private _deliveredAt: Date | null
  private _isRead: boolean
  private _readAt: Date | null
  private _sourceEventId: string | null
  private _correlationId: string | null
  private _auditInfo: AuditInfo

  protected get aggregateType(): string {
    return 'Notification'
  }

  private constructor(
    id: NotificationId,
    props: {
      userId: string
      recipient: NotificationRecipient
      channel: NotificationChannel
      status: NotificationStatus
      priority: NotificationPriority
      templateId: TemplateId
      variables: TemplateVariables
      subject: string | null
      scheduledFor: Date | null
      expiresAt: Date | null
      attemptCount: number
      lastAttemptAt: Date | null
      nextRetryAt: Date | null
      lastError: string | null
      providerMessageId: string | null
      sentAt: Date | null
      deliveredAt: Date | null
      isRead: boolean
      readAt: Date | null
      sourceEventId: string | null
      correlationId: string | null
      auditInfo: AuditInfo
    },
    version: number = 0
  ) {
    super(id, version)
    this._userId = props.userId
    this._recipient = props.recipient
    this._channel = props.channel
    this._status = props.status
    this._priority = props.priority
    this._templateId = props.templateId
    this._variables = props.variables
    this._subject = props.subject
    this._scheduledFor = props.scheduledFor
    this._expiresAt = props.expiresAt
    this._attemptCount = props.attemptCount
    this._lastAttemptAt = props.lastAttemptAt
    this._nextRetryAt = props.nextRetryAt
    this._lastError = props.lastError
    this._providerMessageId = props.providerMessageId
    this._sentAt = props.sentAt
    this._deliveredAt = props.deliveredAt
    this._isRead = props.isRead
    this._readAt = props.readAt
    this._sourceEventId = props.sourceEventId
    this._correlationId = props.correlationId
    this._auditInfo = props.auditInfo
  }

  // Getters
  get userId(): string { return this._userId }
  get recipient(): NotificationRecipient { return this._recipient }
  get channel(): NotificationChannel { return this._channel }
  get status(): NotificationStatus { return this._status }
  get priority(): NotificationPriority { return this._priority }
  get templateId(): TemplateId { return this._templateId }
  get variables(): TemplateVariables { return this._variables }
  get subject(): string | null { return this._subject }
  get scheduledFor(): Date | null { return this._scheduledFor }
  get expiresAt(): Date | null { return this._expiresAt }
  get attemptCount(): number { return this._attemptCount }
  get lastAttemptAt(): Date | null { return this._lastAttemptAt }
  get nextRetryAt(): Date | null { return this._nextRetryAt }
  get lastError(): string | null { return this._lastError }
  get providerMessageId(): string | null { return this._providerMessageId }
  get sentAt(): Date | null { return this._sentAt }
  get deliveredAt(): Date | null { return this._deliveredAt }
  get isRead(): boolean { return this._isRead }
  get readAt(): Date | null { return this._readAt }
  get sourceEventId(): string | null { return this._sourceEventId }
  get correlationId(): string | null { return this._correlationId }
  get auditInfo(): AuditInfo { return { ...this._auditInfo } }

  get isDelivered(): boolean {
    return this._status.isDelivered()
  }

  get canRetry(): boolean {
    return this._status.isRetryable && this._attemptCount < this._priority.maxRetries
  }

  get isExpired(): boolean {
    return this._expiresAt !== null && new Date() > this._expiresAt
  }

  // Factory Methods
  static create(props: CreateNotificationProps): Result<Notification, ValidationError> {
    if (!props.userId || typeof props.userId !== 'string') {
      return Result.fail(new ValidationError('User ID is required', 'userId'))
    }

    const id = NotificationId.generate()
    const auditInfo = createAuditInfo(props.userId)

    const notification = new Notification(id, {
      userId: props.userId,
      recipient: props.recipient,
      channel: props.channel,
      status: NotificationStatus.pending(),
      priority: props.priority,
      templateId: props.templateId,
      variables: props.variables,
      subject: props.subject ?? null,
      scheduledFor: props.scheduledFor ?? null,
      expiresAt: props.expiresAt ?? null,
      attemptCount: 0,
      lastAttemptAt: null,
      nextRetryAt: null,
      lastError: null,
      providerMessageId: null,
      sentAt: null,
      deliveredAt: null,
      isRead: false,
      readAt: null,
      sourceEventId: props.sourceEventId ?? null,
      correlationId: props.correlationId ?? null,
      auditInfo,
    })

    notification.addDomainEvent(
      new NotificationCreatedEvent({
        aggregateId: id.value,
        aggregateType: 'Notification',
        version: 0,
        userId: props.userId,
        channel: props.channel.value,
        priority: props.priority.value,
        templateId: props.templateId.value,
        subject: props.subject,
      })
    )

    return Result.ok(notification)
  }

  static reconstitute(props: ReconstitutedNotificationProps): Result<Notification, ValidationError> {
    // Validate required fields during reconstitution
    if (!props.id) {
      return Result.fail(new ValidationError('Notification ID is required for reconstitution', 'id'))
    }

    if (!props.userId || typeof props.userId !== 'string') {
      return Result.fail(new ValidationError('User ID is required', 'userId'))
    }

    return Result.ok(
      new Notification(
        props.id,
        {
          userId: props.userId,
          recipient: props.recipient,
          channel: props.channel,
          status: props.status,
          priority: props.priority,
          templateId: props.templateId,
          variables: props.variables,
          subject: props.subject,
          scheduledFor: props.scheduledFor,
          expiresAt: props.expiresAt,
          attemptCount: props.attemptCount,
          lastAttemptAt: props.lastAttemptAt,
          nextRetryAt: props.nextRetryAt,
          lastError: props.lastError,
          providerMessageId: props.providerMessageId,
          sentAt: props.sentAt,
          deliveredAt: props.deliveredAt,
          isRead: props.isRead,
          readAt: props.readAt,
          sourceEventId: props.sourceEventId,
          correlationId: props.correlationId,
          auditInfo: props.auditInfo,
        },
        props.version
      )
    )
  }

  // Commands
  markQueued(): Result<void, InvalidStateTransitionError> {
    const transitionResult = this._status.transitionTo(NotificationStatus.queued())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(transitionResult.error)
    }

    const previousStatus = this._status.value
    this._status = transitionResult.value
    this._auditInfo = updateAuditInfo(this._auditInfo)

    this.addDomainEvent(
      new NotificationStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Notification',
        version: this.version,
        userId: this._userId,
        previousStatus,
        newStatus: this._status.value,
      })
    )

    this.addDomainEvent(
      new NotificationQueuedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Notification',
        version: this.version,
        userId: this._userId,
        channel: this._channel.value,
        queuedAt: new Date().toISOString(),
      })
    )

    return Result.ok(undefined)
  }

  markSent(providerMessageId?: string): Result<void, InvalidStateTransitionError> {
    const transitionResult = this._status.transitionTo(NotificationStatus.sent())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(transitionResult.error)
    }

    const previousStatus = this._status.value
    this._status = transitionResult.value
    this._sentAt = new Date()
    this._lastAttemptAt = this._sentAt
    this._attemptCount++
    if (providerMessageId) {
      this._providerMessageId = providerMessageId
    }
    this._auditInfo = updateAuditInfo(this._auditInfo)

    this.addDomainEvent(
      new NotificationStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Notification',
        version: this.version,
        userId: this._userId,
        previousStatus,
        newStatus: this._status.value,
      })
    )

    this.addDomainEvent(
      new NotificationSentEvent({
        aggregateId: this._id.value,
        aggregateType: 'Notification',
        version: this.version,
        userId: this._userId,
        channel: this._channel.value,
        sentAt: this._sentAt.toISOString(),
        providerMessageId: this._providerMessageId ?? undefined,
        attemptNumber: this._attemptCount,
      })
    )

    return Result.ok(undefined)
  }

  markDelivered(): Result<void, InvalidStateTransitionError> {
    const transitionResult = this._status.transitionTo(NotificationStatus.delivered())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(transitionResult.error)
    }

    const previousStatus = this._status.value
    this._status = transitionResult.value
    this._deliveredAt = new Date()
    this._auditInfo = updateAuditInfo(this._auditInfo)

    this.addDomainEvent(
      new NotificationStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Notification',
        version: this.version,
        userId: this._userId,
        previousStatus,
        newStatus: this._status.value,
      })
    )

    this.addDomainEvent(
      new NotificationDeliveredEvent({
        aggregateId: this._id.value,
        aggregateType: 'Notification',
        version: this.version,
        userId: this._userId,
        channel: this._channel.value,
        deliveredAt: this._deliveredAt.toISOString(),
        providerMessageId: this._providerMessageId ?? undefined,
      })
    )

    return Result.ok(undefined)
  }

  markFailed(reason: string, errorCode?: string): Result<void, InvalidStateTransitionError> {
    const transitionResult = this._status.transitionTo(NotificationStatus.failed())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(transitionResult.error)
    }

    const previousStatus = this._status.value
    this._status = transitionResult.value
    this._lastError = reason
    this._lastAttemptAt = new Date()
    this._attemptCount++
    this._auditInfo = updateAuditInfo(this._auditInfo)

    const willRetry = this.canRetry

    this.addDomainEvent(
      new NotificationStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Notification',
        version: this.version,
        userId: this._userId,
        previousStatus,
        newStatus: this._status.value,
      })
    )

    this.addDomainEvent(
      new NotificationFailedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Notification',
        version: this.version,
        userId: this._userId,
        channel: this._channel.value,
        reason,
        errorCode,
        attemptNumber: this._attemptCount,
        willRetry,
        nextRetryAt: this._nextRetryAt?.toISOString(),
      })
    )

    return Result.ok(undefined)
  }

  scheduleRetry(): Result<void, GenericDomainError> {
    if (!this.canRetry) {
      return Result.fail(
        new GenericDomainError(
          'Notification',
          `Cannot retry: max attempts (${this._priority.maxRetries}) exceeded or not retryable`
        )
      )
    }

    const transitionResult = this._status.transitionTo(NotificationStatus.retryPending())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(
        new GenericDomainError('Notification', `Cannot schedule retry: ${transitionResult.error.message}`)
      )
    }

    const previousStatus = this._status.value
    this._status = transitionResult.value

    // Calculate next retry time with exponential backoff
    const baseDelay = this._priority.retryDelayMinutes
    const backoffMultiplier = Math.pow(2, this._attemptCount - 1)
    const delayMinutes = baseDelay * backoffMultiplier
    this._nextRetryAt = new Date(Date.now() + delayMinutes * 60 * 1000)
    this._auditInfo = updateAuditInfo(this._auditInfo)

    this.addDomainEvent(
      new NotificationStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Notification',
        version: this.version,
        userId: this._userId,
        previousStatus,
        newStatus: this._status.value,
      })
    )

    this.addDomainEvent(
      new NotificationRetryScheduledEvent({
        aggregateId: this._id.value,
        aggregateType: 'Notification',
        version: this.version,
        userId: this._userId,
        channel: this._channel.value,
        attemptNumber: this._attemptCount + 1,
        scheduledFor: this._nextRetryAt.toISOString(),
        previousError: this._lastError ?? 'Unknown error',
      })
    )

    return Result.ok(undefined)
  }

  cancel(cancelledBy: string, reason?: string): Result<void, GenericDomainError> {
    if (this._status.isTerminal) {
      return Result.fail(
        new GenericDomainError('Notification', 'Cannot cancel a notification in terminal state')
      )
    }

    const transitionResult = this._status.transitionTo(NotificationStatus.cancelled())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(
        new GenericDomainError('Notification', `Cannot cancel: ${transitionResult.error.message}`)
      )
    }

    const previousStatus = this._status.value
    this._status = transitionResult.value
    this._auditInfo = updateAuditInfo(this._auditInfo, cancelledBy)

    this.addDomainEvent(
      new NotificationStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Notification',
        version: this.version,
        userId: this._userId,
        previousStatus,
        newStatus: this._status.value,
      })
    )

    this.addDomainEvent(
      new NotificationCancelledEvent({
        aggregateId: this._id.value,
        aggregateType: 'Notification',
        version: this.version,
        userId: this._userId,
        channel: this._channel.value,
        cancelledBy,
        reason,
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Mark notification as read (for in-app notifications)
   */
  markAsRead(): Result<void, GenericDomainError> {
    // Only in-app notifications can be marked as read
    if (!this._channel.isInApp()) {
      return Result.fail(
        new GenericDomainError('Notification', 'Only in-app notifications can be marked as read')
      )
    }

    // Already read
    if (this._isRead) {
      return Result.ok(undefined)
    }

    this._isRead = true
    this._readAt = new Date()
    this._auditInfo = updateAuditInfo(this._auditInfo)

    this.addDomainEvent(
      new NotificationReadEvent({
        aggregateId: this._id.value,
        aggregateType: 'Notification',
        version: this.version,
        userId: this._userId,
        channel: this._channel.value,
        readAt: this._readAt.toISOString(),
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Mark notification as unread (for in-app notifications)
   */
  markAsUnread(): Result<void, GenericDomainError> {
    // Only in-app notifications can be marked as unread
    if (!this._channel.isInApp()) {
      return Result.fail(
        new GenericDomainError('Notification', 'Only in-app notifications can be marked as unread')
      )
    }

    // Already unread
    if (!this._isRead) {
      return Result.ok(undefined)
    }

    this._isRead = false
    this._readAt = null
    this._auditInfo = updateAuditInfo(this._auditInfo)

    this.addDomainEvent(
      new NotificationUnreadEvent({
        aggregateId: this._id.value,
        aggregateType: 'Notification',
        version: this.version,
        userId: this._userId,
        channel: this._channel.value,
        unreadAt: new Date().toISOString(),
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Delete notification (soft delete by marking status)
   */
  delete(deletedBy: string): Result<void, GenericDomainError> {
    // Cannot delete terminal notifications that are already processed
    if (this._status.isTerminal && !this._status.isCancelled()) {
      return Result.fail(
        new GenericDomainError('Notification', 'Cannot delete processed notifications')
      )
    }

    this._auditInfo = updateAuditInfo(this._auditInfo, deletedBy)

    this.addDomainEvent(
      new NotificationDeletedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Notification',
        version: this.version,
        userId: this._userId,
        channel: this._channel.value,
        deletedBy,
      })
    )

    return Result.ok(undefined)
  }

  // Queries
  isReadyToSend(): boolean {
    if (!this._status.isPending() && !this._status.isRetryPending()) {
      return false
    }

    if (this.isExpired) {
      return false
    }

    if (this._scheduledFor && new Date() < this._scheduledFor) {
      return false
    }

    if (this._status.isRetryPending() && this._nextRetryAt && new Date() < this._nextRetryAt) {
      return false
    }

    return true
  }

  toJSON(): Record<string, unknown> {
    return {
      id: this._id.value,
      userId: this._userId,
      recipient: this._recipient.toJSON(),
      channel: this._channel.value,
      status: this._status.value,
      priority: this._priority.value,
      templateId: this._templateId.value,
      variables: this._variables.toJSON(),
      subject: this._subject,
      scheduledFor: this._scheduledFor?.toISOString() ?? null,
      expiresAt: this._expiresAt?.toISOString() ?? null,
      attemptCount: this._attemptCount,
      lastAttemptAt: this._lastAttemptAt?.toISOString() ?? null,
      nextRetryAt: this._nextRetryAt?.toISOString() ?? null,
      lastError: this._lastError,
      providerMessageId: this._providerMessageId,
      sentAt: this._sentAt?.toISOString() ?? null,
      deliveredAt: this._deliveredAt?.toISOString() ?? null,
      isRead: this._isRead,
      readAt: this._readAt?.toISOString() ?? null,
      sourceEventId: this._sourceEventId,
      correlationId: this._correlationId,
      auditInfo: {
        createdAt: this._auditInfo.createdAt.toISOString(),
        createdBy: this._auditInfo.createdBy,
        updatedAt: this._auditInfo.updatedAt.toISOString(),
        updatedBy: this._auditInfo.updatedBy,
      },
    }
  }
}
