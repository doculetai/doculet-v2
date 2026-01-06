/**
 * Notification Domain Events
 *
 * Events emitted by the Notification aggregate to notify other contexts
 * of important changes in the notification lifecycle.
 */

import { BaseDomainEvent } from '@/domain/shared/entities/aggregate-root'
import { type NotificationChannelType } from '../value-objects/notification-channel'
import { type NotificationPriorityType } from '../value-objects/notification-priority'
import { type NotificationStatusType } from '../value-objects/notification-status'

/**
 * Base props for notification events
 */
interface NotificationEventProps {
  aggregateId: string
  aggregateType: string
  version: number
}

/**
 * Notification created event
 */
export class NotificationCreatedEvent extends BaseDomainEvent {
  readonly eventType = 'notification.created' as const
  readonly userId: string
  readonly channel: NotificationChannelType
  readonly priority: NotificationPriorityType
  readonly templateId: string
  readonly subject?: string

  constructor(
    props: NotificationEventProps & {
      userId: string
      channel: NotificationChannelType
      priority: NotificationPriorityType
      templateId: string
      subject?: string
    }
  ) {
    super(props)
    this.userId = props.userId
    this.channel = props.channel
    this.priority = props.priority
    this.templateId = props.templateId
    this.subject = props.subject
  }
}

/**
 * Notification queued event
 */
export class NotificationQueuedEvent extends BaseDomainEvent {
  readonly eventType = 'notification.queued' as const
  readonly userId: string
  readonly channel: NotificationChannelType
  readonly queuedAt: string

  constructor(
    props: NotificationEventProps & {
      userId: string
      channel: NotificationChannelType
      queuedAt: string
    }
  ) {
    super(props)
    this.userId = props.userId
    this.channel = props.channel
    this.queuedAt = props.queuedAt
  }
}

/**
 * Notification sent event
 */
export class NotificationSentEvent extends BaseDomainEvent {
  readonly eventType = 'notification.sent' as const
  readonly userId: string
  readonly channel: NotificationChannelType
  readonly sentAt: string
  readonly providerMessageId?: string
  readonly attemptNumber: number

  constructor(
    props: NotificationEventProps & {
      userId: string
      channel: NotificationChannelType
      sentAt: string
      providerMessageId?: string
      attemptNumber: number
    }
  ) {
    super(props)
    this.userId = props.userId
    this.channel = props.channel
    this.sentAt = props.sentAt
    this.providerMessageId = props.providerMessageId
    this.attemptNumber = props.attemptNumber
  }
}

/**
 * Notification delivered event
 */
export class NotificationDeliveredEvent extends BaseDomainEvent {
  readonly eventType = 'notification.delivered' as const
  readonly userId: string
  readonly channel: NotificationChannelType
  readonly deliveredAt: string
  readonly providerMessageId?: string

  constructor(
    props: NotificationEventProps & {
      userId: string
      channel: NotificationChannelType
      deliveredAt: string
      providerMessageId?: string
    }
  ) {
    super(props)
    this.userId = props.userId
    this.channel = props.channel
    this.deliveredAt = props.deliveredAt
    this.providerMessageId = props.providerMessageId
  }
}

/**
 * Notification failed event
 */
export class NotificationFailedEvent extends BaseDomainEvent {
  readonly eventType = 'notification.failed' as const
  readonly userId: string
  readonly channel: NotificationChannelType
  readonly reason: string
  readonly errorCode?: string
  readonly attemptNumber: number
  readonly willRetry: boolean
  readonly nextRetryAt?: string

  constructor(
    props: NotificationEventProps & {
      userId: string
      channel: NotificationChannelType
      reason: string
      errorCode?: string
      attemptNumber: number
      willRetry: boolean
      nextRetryAt?: string
    }
  ) {
    super(props)
    this.userId = props.userId
    this.channel = props.channel
    this.reason = props.reason
    this.errorCode = props.errorCode
    this.attemptNumber = props.attemptNumber
    this.willRetry = props.willRetry
    this.nextRetryAt = props.nextRetryAt
  }
}

/**
 * Notification status changed event
 */
export class NotificationStatusChangedEvent extends BaseDomainEvent {
  readonly eventType = 'notification.status_changed' as const
  readonly userId: string
  readonly previousStatus: NotificationStatusType
  readonly newStatus: NotificationStatusType

  constructor(
    props: NotificationEventProps & {
      userId: string
      previousStatus: NotificationStatusType
      newStatus: NotificationStatusType
    }
  ) {
    super(props)
    this.userId = props.userId
    this.previousStatus = props.previousStatus
    this.newStatus = props.newStatus
  }
}

/**
 * Notification cancelled event
 */
export class NotificationCancelledEvent extends BaseDomainEvent {
  readonly eventType = 'notification.cancelled' as const
  readonly userId: string
  readonly channel: NotificationChannelType
  readonly cancelledBy: string
  readonly reason?: string

  constructor(
    props: NotificationEventProps & {
      userId: string
      channel: NotificationChannelType
      cancelledBy: string
      reason?: string
    }
  ) {
    super(props)
    this.userId = props.userId
    this.channel = props.channel
    this.cancelledBy = props.cancelledBy
    this.reason = props.reason
  }
}

/**
 * Notification retry scheduled event
 */
export class NotificationRetryScheduledEvent extends BaseDomainEvent {
  readonly eventType = 'notification.retry_scheduled' as const
  readonly userId: string
  readonly channel: NotificationChannelType
  readonly attemptNumber: number
  readonly scheduledFor: string
  readonly previousError: string

  constructor(
    props: NotificationEventProps & {
      userId: string
      channel: NotificationChannelType
      attemptNumber: number
      scheduledFor: string
      previousError: string
    }
  ) {
    super(props)
    this.userId = props.userId
    this.channel = props.channel
    this.attemptNumber = props.attemptNumber
    this.scheduledFor = props.scheduledFor
    this.previousError = props.previousError
  }
}

/**
 * Notification read event (for in-app notifications)
 */
export class NotificationReadEvent extends BaseDomainEvent {
  readonly eventType = 'notification.read' as const
  readonly userId: string
  readonly channel: NotificationChannelType
  readonly readAt: string

  constructor(
    props: NotificationEventProps & {
      userId: string
      channel: NotificationChannelType
      readAt: string
    }
  ) {
    super(props)
    this.userId = props.userId
    this.channel = props.channel
    this.readAt = props.readAt
  }
}

/**
 * Notification unread event (for in-app notifications)
 */
export class NotificationUnreadEvent extends BaseDomainEvent {
  readonly eventType = 'notification.unread' as const
  readonly userId: string
  readonly channel: NotificationChannelType
  readonly unreadAt: string

  constructor(
    props: NotificationEventProps & {
      userId: string
      channel: NotificationChannelType
      unreadAt: string
    }
  ) {
    super(props)
    this.userId = props.userId
    this.channel = props.channel
    this.unreadAt = props.unreadAt
  }
}

/**
 * Notification deleted event
 */
export class NotificationDeletedEvent extends BaseDomainEvent {
  readonly eventType = 'notification.deleted' as const
  readonly userId: string
  readonly channel: NotificationChannelType
  readonly deletedBy: string

  constructor(
    props: NotificationEventProps & {
      userId: string
      channel: NotificationChannelType
      deletedBy: string
    }
  ) {
    super(props)
    this.userId = props.userId
    this.channel = props.channel
    this.deletedBy = props.deletedBy
  }
}

/**
 * Type union of all notification events
 */
export type NotificationEvent =
  | NotificationCreatedEvent
  | NotificationQueuedEvent
  | NotificationSentEvent
  | NotificationDeliveredEvent
  | NotificationFailedEvent
  | NotificationStatusChangedEvent
  | NotificationCancelledEvent
  | NotificationRetryScheduledEvent
  | NotificationReadEvent
  | NotificationUnreadEvent
  | NotificationDeletedEvent
