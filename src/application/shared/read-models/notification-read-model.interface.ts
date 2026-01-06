/**
 * Notification Read Model Interface
 *
 * Following CQRS principles, this read model separates query concerns from the
 * repository pattern (which should only return aggregates). Read models provide
 * optimized projections for query operations.
 *
 * The read model is responsible for:
 * - Fetching unread notification counts efficiently
 * - Providing notification statistics for badges and indicators
 * - Optimized queries that don't require loading full notification aggregates
 */

// ============================================================================
// DTOs
// ============================================================================

/**
 * Notification statistics data transfer object
 *
 * Provides aggregated notification metrics for UI badges,
 * indicators, and dashboard displays.
 */
export interface NotificationStatsDTO {
  /**
   * Number of unread notifications
   */
  unreadCount: number

  /**
   * Total number of notifications
   */
  totalCount: number

  /**
   * Date of the most recent notification, or null if none exist
   */
  lastNotificationAt: Date | null
}

// ============================================================================
// Read Model Interface
// ============================================================================

/**
 * Notification Read Model Interface
 *
 * Provides query operations for notification data without requiring
 * full aggregate hydration. Implementations may use optimized
 * database queries or cached counts.
 *
 * @example
 * ```typescript
 * const readModel = container.get<INotificationReadModel>(TYPES.INotificationReadModel)
 * const unreadCount = await readModel.getUnreadCount(userId)
 * const stats = await readModel.getNotificationStats(userId)
 * ```
 */
export interface INotificationReadModel {
  /**
   * Get the count of unread notifications for a user
   *
   * This is an optimized operation that returns only the count
   * without loading full notification entities.
   *
   * @param userId - The user's unique identifier
   * @returns Number of unread notifications
   */
  getUnreadCount(userId: string): Promise<number>

  /**
   * Get comprehensive notification statistics for a user
   *
   * @param userId - The user's unique identifier
   * @returns Notification statistics including counts and timestamps
   */
  getNotificationStats(userId: string): Promise<NotificationStatsDTO>
}
