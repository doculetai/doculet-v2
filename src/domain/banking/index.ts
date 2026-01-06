/**
 * Banking Domain Module
 *
 * This module contains the domain layer for the Banking bounded context.
 * It handles bank account linking via Mono API and statement retrieval.
 *
 * Includes:
 * - Aggregates: BankAccount
 * - Entities: BankStatement, StatementTransaction
 * - Value Objects: Status, balance, bank codes
 * - Domain Events: Account lifecycle events
 * - Repository Interfaces: Persistence contracts
 */

export * from './aggregates'
export * from './entities'
export * from './value-objects'
export * from './events'
export * from './errors'
export * from './repositories'
export * from './services'
