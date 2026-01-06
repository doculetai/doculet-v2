/**
 * Notification Queries
 */

// Mappers
export {
  mapNotificationToDTO,
  mapNotificationToSummary,
  mapRecipientToDTO,
  mapNotificationsToSummaries,
} from './mappers'

// Get Notification By ID
export {
  GetNotificationByIdQuery,
  GetNotificationByIdHandler,
} from './get-notification-by-id'

// Get User Notifications
export {
  GetUserNotificationsQuery,
  GetUserNotificationsHandler,
  type GetUserNotificationsOptions,
} from './get-user-notifications'

// Get Pending Notifications
export {
  GetPendingNotificationsQuery,
  GetPendingNotificationsHandler,
} from './get-pending-notifications'

// Get Notification Stats
export {
  GetNotificationStatsQuery,
  GetNotificationStatsHandler,
} from './get-notification-stats'

// Get Unread Count
export {
  GetUnreadCountQuery,
  GetUnreadCountHandler,
  type UnreadCountResult,
} from './get-unread-count'

// Alias for backward compatibility
export { GetUnreadCountHandler as GetUnreadNotificationCountHandler } from './get-unread-count'
