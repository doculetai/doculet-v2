/**
 * Fraud Infrastructure Module
 *
 * Phase 4 implementation of rule-based fraud detection system.
 * Provides comprehensive fraud detection capabilities through
 * configurable rules, services, and utilities.
 */

// Existing Services
export {
  EnhancedFraudDetector,
  type DetectionInput,
  type DocumentData,
  type ImageAnalysisResult,
  type VerificationData,
  type SessionData,
  type RuleResult,
  type EnhancedDetectionResult,
} from './services/enhanced-fraud-detector'

// Repositories
export {
  FraudConfigRepository,
  createFraudConfigRepository,
  type FraudRuleConfigDTO,
  type UpdateRuleConfigInput,
  type VelocityCheckResult as RepositoryVelocityCheckResult,
  type DuplicateCheckResult,
  type UserFraudHistory,
  type FraudAnalyticsEntry,
  type ScoreDistributionBucket,
} from './repositories/fraud-config-repository'

// Phase 4: Rule-based Fraud Detection

// Rules
export * from './rules'

// New Services
export {
  PerceptualHashService,
  getPerceptualHashService,
  resetPerceptualHashService,
  type HashComparisonResult,
  type ImageHashResult,
} from './services/perceptual-hash-service'

export {
  VelocityTrackingService,
  getVelocityTrackingService,
  resetVelocityTrackingService,
  type VelocityCheckResult,
  type VelocityStats,
  type VelocityAlert,
} from './services/velocity-tracking-service'

// Configuration
export {
  DEFAULT_FRAUD_RULES_CONFIG,
  ENVIRONMENT_OVERRIDES,
  getFraudRulesConfig,
  getEnabledRules,
  getRulesForDocumentType,
  getRiskThresholds,
  getRiskLevelFromScore,
  FraudConfigManager,
  type FraudRulesConfig,
  type RuleConfig,
  type CategoryConfig,
  type RiskThresholds,
} from './config/fraud-rules-config'
