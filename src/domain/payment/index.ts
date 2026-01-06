/**
 * Payment Bounded Context
 *
 * Manages user credit wallets, transactions, and subscriptions.
 *
 * Key Concepts:
 * - Wallet: User's credit balance with reservations and free verification quota
 * - Transaction: Payment lifecycle (pending → completed/failed → refunded)
 * - Subscription: Recurring plans (Basic, Pro, Enterprise)
 *
 * Business Rules:
 * - 1 credit = 1 NGN = 100 kobo
 * - Users get 3 free AI verifications per month
 * - Credits can be reserved for pending operations
 * - Only completed transactions can be refunded
 */

// Aggregates
export * from './aggregates'

// Entities
export * from './entities'

// Errors
export * from './errors'

// Events
export * from './events'

// Repositories
export * from './repositories'

// Services
export * from './services'

// Value Objects
export * from './value-objects'

// Policies
export * from './policies'
