/**
 * Fraud Detection Bounded Context
 *
 * Cross-domain fraud detection and risk assessment.
 * Aggregates fraud signals from multiple sources (verification, payments, identity, etc.)
 * and provides unified fraud scoring and risk assessment.
 */

// Aggregates
export * from './aggregates/fraud-detection'

// Entities
export * from './entities/fraud-signal'

// Value Objects
export * from './value-objects/fraud-signal-type'
export * from './value-objects/fraud-score'

// Services
export {
  FraudScoringService,
  type DocumentType,
  type FraudRuleConfig,
  type ScoringContext,
  type FraudScoringResult,
  type SignalBreakdown,
} from './services/fraud-scoring-service'

