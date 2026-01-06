/**
 * Student Domain Module
 *
 * Exports all public types from the student bounded context.
 */

// Aggregates
export { Student } from './aggregates'
export type {
  StudentState,
  FinancialProfile as StudentFinancialProfileState,
  VerificationProgress as StudentVerificationProgressState,
  ApplicationHistoryEntry,
} from './aggregates'

// Events
export * from './events'

// Errors
export * from './errors'

// Repositories
export * from './repositories'

// Value Objects
export * from './value-objects'
