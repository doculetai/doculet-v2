/**
 * Notification Bounded Context - Domain Layer
 *
 * Handles multi-channel notifications (email, SMS, in-app, push).
 */

// Aggregates
export { Notification } from './aggregates'

// Entities
export { NotificationRecipient } from './entities'

// Value Objects
export {
  NotificationId,
  NotificationChannel,
  NOTIFICATION_CHANNELS,
  type NotificationChannelType,
  NotificationStatus,
  NOTIFICATION_STATUSES,
  type NotificationStatusType,
  NotificationPriority,
  PRIORITY_LEVELS,
  type NotificationPriorityType,
  TemplateId,
  TemplateVariables,
  type TemplateVariablesData,
  type TemplateVariableValue,
} from './value-objects'

// Events
export {
  NotificationCreatedEvent,
  NotificationQueuedEvent,
  NotificationSentEvent,
  NotificationDeliveredEvent,
  NotificationFailedEvent,
  NotificationStatusChangedEvent,
  NotificationCancelledEvent,
  NotificationRetryScheduledEvent,
  NotificationReadEvent,
  NotificationDeletedEvent,
  type NotificationEvent,
} from './events'

// Repository
export {
  type INotificationRepository,
  type NotificationFilterOptions,
  type NotificationSortOptions,
  type PaginatedNotifications,
  NotificationNotFoundError,
  NotificationPersistenceError,
} from './repositories'

// Errors (additional errors beyond repository)
export * from './errors'

// Services
export {
  type INotificationPreferenceChecker,
  type UserNotificationPreferences,
  type PreferenceCheckResult,
} from './services'
