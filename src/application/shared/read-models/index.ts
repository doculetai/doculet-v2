/**
 * Read Models Barrel Export
 *
 * Read models follow CQRS principles by separating query concerns from
 * the command-oriented repository pattern. While repositories deal with
 * aggregates and domain operations, read models provide optimized
 * projections for query operations.
 *
 * Benefits of read models:
 * - Performance: Optimized queries without aggregate hydration
 * - Flexibility: Can use different storage mechanisms (views, caches)
 * - Separation: Query logic isolated from domain invariants
 * - Scalability: Can be scaled independently from command operations
 */

// Wallet Read Model
export type { IWalletReadModel, WalletStatsDTO } from './wallet-read-model.interface'

// Document Read Model
export type {
  IDocumentReadModel,
  DocumentStatsDTO,
  DocumentSummaryDTO,
} from './document-read-model.interface'

// Notification Read Model
export type {
  INotificationReadModel,
  NotificationStatsDTO,
} from './notification-read-model.interface'
