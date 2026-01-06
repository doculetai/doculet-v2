/**
 * Notification Application Layer
 *
 * Provides CQRS commands and queries for notification management.
 */

// DTOs
export {
  type NotificationDTO,
  type NotificationSummaryDTO,
  type NotificationStatsDTO,
  type RecipientDTO,
  type PaginatedNotificationsDTO,
} from './dto'

// Queries
export {
  // Mappers
  mapNotificationToDTO,
  mapNotificationToSummary,
  mapRecipientToDTO,
  mapNotificationsToSummaries,
  // Get by ID
  GetNotificationByIdQuery,
  GetNotificationByIdHandler,
  // Get User Notifications
  GetUserNotificationsQuery,
  GetUserNotificationsHandler,
  type GetUserNotificationsOptions,
  // Get Pending
  GetPendingNotificationsQuery,
  GetPendingNotificationsHandler,
  // Get Stats
  GetNotificationStatsQuery,
  GetNotificationStatsHandler,
  // Get Unread Count
  GetUnreadCountQuery,
  GetUnreadCountHandler,
  type UnreadCountResult,
} from './queries'

// Commands
export {
  // Send Notification
  SendNotificationCommand,
  SendNotificationHandler,
  // Mark Queued
  MarkQueuedCommand,
  MarkQueuedHandler,
  // Mark Sent
  MarkSentCommand,
  MarkSentHandler,
  // Mark Delivered
  MarkDeliveredCommand,
  MarkDeliveredHandler,
  // Mark Failed
  MarkFailedCommand,
  MarkFailedHandler,
  // Schedule Retry
  ScheduleRetryCommand,
  ScheduleRetryHandler,
  // Cancel Notification
  CancelNotificationCommand,
  CancelNotificationHandler,
  // Mark As Read
  MarkAsReadCommand,
  MarkAsReadHandler,
  // Mark All As Read
  MarkAllAsReadCommand,
  MarkAllAsReadHandler,
  // Mark As Unread
  MarkAsUnreadCommand,
  MarkAsUnreadHandler,
  // Delete Notification
  DeleteNotificationCommand,
  DeleteNotificationHandler,
} from './commands'
