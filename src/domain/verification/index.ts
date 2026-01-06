/**
 * Verification Bounded Context
 *
 * Core domain for document verification.
 * Handles trust scoring, fraud detection, and verification tiers.
 */

// Aggregates
export * from './aggregates'

// Entities
export * from './entities'

// Value Objects - explicit re-exports to avoid conflicts with entities
export {
  VerificationId,
  VerificationStatus,
  OCRResult,
  AIAnalysisResult,
  VerificationConfidence,
  FraudSignals,
  // Note: FraudSignal and FraudSignalType are exported from entities/fraud-signal.ts
  // The value-objects version uses different type names for the interface
} from './value-objects'
export type { ConfidenceLabel, ConfidenceFactor } from './value-objects'

// Events
export * from './events'

// Errors
export * from './errors'

// Repositories
export * from './repositories'

// Specifications
export * from './specifications'

// Policies
export * from './policies'
