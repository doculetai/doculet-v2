/**
 * Notification Repository Errors
 *
 * Domain-specific error types for notification repository operations.
 */

import { DomainError } from '@/domain/shared/types/result'

/**
 * Error codes for notification repository operations
 */
export const NotificationErrorCodes = {
  NOTIFICATION_NOT_FOUND: 'NOTIFICATION_NOT_FOUND',
  NOTIFICATION_PERSISTENCE_ERROR: 'NOTIFICATION_PERSISTENCE_ERROR',
  NOTIFICATION_VALIDATION_ERROR: 'NOTIFICATION_VALIDATION_ERROR',
  NOTIFICATION_ALREADY_SENT: 'NOTIFICATION_ALREADY_SENT',
  NOTIFICATION_DELIVERY_FAILED: 'NOTIFICATION_DELIVERY_FAILED',
  NOTIFICATION_TEMPLATE_NOT_FOUND: 'NOTIFICATION_TEMPLATE_NOT_FOUND',
  NOTIFICATION_CHANNEL_UNAVAILABLE: 'NOTIFICATION_CHANNEL_UNAVAILABLE',
} as const

export type NotificationErrorCode = (typeof NotificationErrorCodes)[keyof typeof NotificationErrorCodes]

/**
 * Notification Not Found Error
 */
export class NotificationNotFoundError extends DomainError {
  readonly code = NotificationErrorCodes.NOTIFICATION_NOT_FOUND
  readonly notificationId?: string
  readonly correlationId?: string
  readonly resourceType = 'Notification'
  readonly resourceId?: string

  constructor(id: string) {
    super(`Notification not found: ${id}`)
    this.notificationId = id
    this.resourceId = id
  }

  static byCorrelationId(correlationId: string): NotificationNotFoundError {
    const error = new NotificationNotFoundError(`correlation:${correlationId}`)
    ;(error as { correlationId: string }).correlationId = correlationId
    return error
  }
}

/**
 * Notification Persistence Error
 */
export class NotificationPersistenceError extends DomainError {
  readonly code = NotificationErrorCodes.NOTIFICATION_PERSISTENCE_ERROR
  readonly operation: 'save' | 'update' | 'delete' | 'query' | 'bulkUpdate'
  readonly notificationId?: string
  readonly cause?: unknown

  constructor(
    message: string,
    cause?: unknown,
    options?: { operation?: 'save' | 'update' | 'delete' | 'query' | 'bulkUpdate'; notificationId?: string }
  ) {
    super(message)
    this.operation = options?.operation ?? 'query'
    this.notificationId = options?.notificationId
    this.cause = cause
  }
}

/**
 * Notification Validation Error
 */
export class NotificationValidationError extends DomainError {
  readonly code = NotificationErrorCodes.NOTIFICATION_VALIDATION_ERROR
  readonly field?: string
  readonly value?: unknown

  constructor(message: string, options?: { field?: string; value?: unknown }) {
    super(message)
    this.field = options?.field
    this.value = options?.value
  }
}

/**
 * Notification Already Sent Error
 */
export class NotificationAlreadySentError extends DomainError {
  readonly code = NotificationErrorCodes.NOTIFICATION_ALREADY_SENT
  readonly notificationId: string
  readonly sentAt?: Date

  constructor(notificationId: string, sentAt?: Date) {
    super(`Notification ${notificationId} has already been sent`)
    this.notificationId = notificationId
    this.sentAt = sentAt
  }
}

/**
 * Notification Delivery Failed Error
 */
export class NotificationDeliveryFailedError extends DomainError {
  readonly code = NotificationErrorCodes.NOTIFICATION_DELIVERY_FAILED
  readonly notificationId: string
  readonly channel: string
  readonly attemptCount: number
  readonly lastError?: string
  readonly cause?: unknown

  constructor(
    notificationId: string,
    channel: string,
    attemptCount: number,
    options?: { lastError?: string; cause?: unknown }
  ) {
    super(
      `Notification ${notificationId} delivery failed via ${channel} after ${attemptCount} attempt(s)${options?.lastError ? `: ${options.lastError}` : ''}`
    )
    this.notificationId = notificationId
    this.channel = channel
    this.attemptCount = attemptCount
    this.lastError = options?.lastError
    this.cause = options?.cause
  }
}

/**
 * Notification Template Not Found Error
 */
export class NotificationTemplateNotFoundError extends DomainError {
  readonly code = NotificationErrorCodes.NOTIFICATION_TEMPLATE_NOT_FOUND
  readonly templateId: string
  readonly channel?: string

  constructor(templateId: string, channel?: string) {
    super(`Notification template not found: ${templateId}${channel ? ` (channel: ${channel})` : ''}`)
    this.templateId = templateId
    this.channel = channel
  }
}

/**
 * Notification Channel Unavailable Error
 */
export class NotificationChannelUnavailableError extends DomainError {
  readonly code = NotificationErrorCodes.NOTIFICATION_CHANNEL_UNAVAILABLE
  readonly channel: string
  readonly reason?: string

  constructor(channel: string, reason?: string) {
    super(`Notification channel ${channel} is unavailable${reason ? `: ${reason}` : ''}`)
    this.channel = channel
    this.reason = reason
  }
}
