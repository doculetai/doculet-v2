/**
 * Event Handlers Index
 *
 * Exports all event handlers and provides registration function.
 */

export { registerAuditHandlers, setAuditService } from './audit-handlers'
export { getSupabaseAuditLogService, SupabaseAuditLogService } from './supabase-audit-service'
export {
  registerNotificationHandlers,
  setNotificationService,
  type NotificationPayload,
  type NotificationChannel,
} from './notification-handlers'
export { registerPaymentHandlers, setWalletService } from './payment-handlers'
export { registerCacheInvalidationHandlers } from './cache-invalidation-handlers'
export {
  registerDisbursementHandlers,
  setNotificationService as setDisbursementNotificationService,
  setAnalyticsService as setDisbursementAnalyticsService,
} from './disbursement-handlers'

import { registerAuditHandlers } from './audit-handlers'
import { registerNotificationHandlers } from './notification-handlers'
import { registerPaymentHandlers } from './payment-handlers'
import { registerCacheInvalidationHandlers } from './cache-invalidation-handlers'
import { registerDisbursementHandlers } from './disbursement-handlers'

/**
 * Register all event handlers
 * Call this once during application startup
 */
export function registerAllEventHandlers(): void {
  // Cache invalidation first (highest priority - must run before other handlers)
  registerCacheInvalidationHandlers()
  registerNotificationHandlers()
  registerPaymentHandlers()
  registerDisbursementHandlers()
  registerAuditHandlers() // Audit last (lowest priority)

  if (process.env.NODE_ENV === 'development') {
    console.warn('[Events] All event handlers registered')
  }
}
