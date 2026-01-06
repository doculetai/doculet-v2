/**
 * Notification Infrastructure
 *
 * Exports all notification-related services, channels, and templates.
 */

// Types
export * from './types'

// Channels
export {
  type IEmailChannel,
  type EmailChannelConfig,
  EmailChannel,
  createEmailChannel,
  type ISmsChannel,
  type SmsChannelConfig,
  SmsChannel,
  createSmsChannel,
  type IPushChannel,
  type PushChannelConfig,
  PushChannel,
  createPushChannel,
  type IInAppChannel,
  InAppChannel,
  createInAppChannel,
} from './channels'

// Dispatcher
export {
  type INotificationDispatcher,
  type DispatchResult,
  NotificationDispatcher,
  createNotificationDispatcher,
} from './notification-dispatcher'

// Push subscriptions
export {
  type IPushSubscriptionService,
  type CreatePushSubscriptionData,
  PushSubscriptionService,
  createPushSubscriptionService,
} from './push-subscription-service'

// Templates
export * from './templates'
