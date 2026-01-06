/**
 * Fraud Rules Configuration
 *
 * Centralized configuration for the fraud detection rule system:
 * - Enable/disable rules
 * - Weight adjustments
 * - Threshold configurations
 * - Environment-specific settings
 */

import type { FraudSignalTypeValue } from '@/domain/fraud/value-objects/fraud-signal-type'

/**
 * Risk level thresholds
 */
export interface RiskThresholds {
  /** Score threshold for low risk (below this is minimal) */
  low: number
  /** Score threshold for medium risk */
  medium: number
  /** Score threshold for high risk */
  high: number
  /** Score threshold for critical risk */
  critical: number
}

/**
 * Individual rule configuration
 */
export interface RuleConfig {
  /** Whether the rule is enabled */
  enabled: boolean
  /** Weight override (0-1) */
  weight?: number
  /** Custom thresholds for this rule */
  thresholds?: Record<string, number>
  /** Rule-specific options */
  options?: Record<string, unknown>
}

/**
 * Category-level configuration
 */
export interface CategoryConfig {
  /** Whether all rules in this category are enabled */
  enabled: boolean
  /** Weight multiplier for all rules in category */
  weightMultiplier: number
}

/**
 * Full fraud rules configuration
 */
export interface FraudRulesConfig {
  /** Global settings */
  global: {
    /** Whether fraud detection is enabled globally */
    enabled: boolean
    /** Risk score thresholds */
    riskThresholds: RiskThresholds
    /** Whether to require manual review for high-risk documents */
    requireManualReviewForHighRisk: boolean
    /** Whether to auto-reject critical risk documents */
    autoRejectCriticalRisk: boolean
    /** Maximum rules to execute (for performance) */
    maxRulesToExecute: number
    /** Rule execution timeout (ms) */
    ruleExecutionTimeoutMs: number
    /** Enable parallel rule execution */
    parallelExecution: boolean
    /** Log detailed rule results */
    detailedLogging: boolean
  }

  /** Category-level settings */
  categories: {
    document: CategoryConfig
    'cross-document': CategoryConfig
    behavioral: CategoryConfig
    data: CategoryConfig
    image: CategoryConfig
  }

  /** Individual rule configurations */
  rules: {
    image_manipulation_detection: RuleConfig
    template_matching: RuleConfig
    ocr_confidence_analysis: RuleConfig
    duplicate_detection: RuleConfig
    perceptual_hash_similarity: RuleConfig
    velocity_check: RuleConfig
    geographic_anomaly: RuleConfig
    cross_field_validation: RuleConfig
    date_consistency: RuleConfig
  }

  /** Signal type weights */
  signalWeights: Partial<Record<FraudSignalTypeValue, number>>

  /** Document type specific settings */
  documentTypeSettings: Record<
    string,
    {
      /** Enabled rules for this document type */
      enabledRules?: string[]
      /** Disabled rules for this document type */
      disabledRules?: string[]
      /** Risk threshold overrides */
      riskThresholds?: Partial<RiskThresholds>
    }
  >

  /** Velocity limits */
  velocityLimits: {
    /** Max submissions per minute */
    perMinute: number
    /** Max submissions per hour */
    perHour: number
    /** Max submissions per day */
    perDay: number
    /** Max submissions per week */
    perWeek: number
  }
}

/**
 * Default configuration
 */
export const DEFAULT_FRAUD_RULES_CONFIG: FraudRulesConfig = {
  global: {
    enabled: true,
    riskThresholds: {
      low: 25,
      medium: 50,
      high: 75,
      critical: 90,
    },
    requireManualReviewForHighRisk: true,
    autoRejectCriticalRisk: false,
    maxRulesToExecute: 20,
    ruleExecutionTimeoutMs: 30000,
    parallelExecution: true,
    detailedLogging: process.env.NODE_ENV !== 'production',
  },

  categories: {
    document: {
      enabled: true,
      weightMultiplier: 1.0,
    },
    'cross-document': {
      enabled: true,
      weightMultiplier: 1.0,
    },
    behavioral: {
      enabled: true,
      weightMultiplier: 0.9,
    },
    data: {
      enabled: true,
      weightMultiplier: 1.0,
    },
    image: {
      enabled: true,
      weightMultiplier: 1.1,
    },
  },

  rules: {
    image_manipulation_detection: {
      enabled: true,
      weight: 0.85,
      thresholds: {
        editingSoftwareConfidence: 65,
        suspiciousSoftwareConfidence: 80,
        missingExifConfidence: 30,
      },
    },
    template_matching: {
      enabled: true,
      weight: 0.7,
      thresholds: {
        minPatternMatchRatio: 0.5,
        fontConsistencyThreshold: 25,
      },
    },
    ocr_confidence_analysis: {
      enabled: true,
      weight: 0.65,
      thresholds: {
        minOverallConfidence: 60,
        minWordConfidence: 40,
        maxLowConfidenceWordRatio: 0.3,
      },
    },
    duplicate_detection: {
      enabled: true,
      weight: 0.5,
      thresholds: {
        sameUserDuplicateConfidence: 85,
        crossUserDuplicateConfidence: 95,
      },
    },
    perceptual_hash_similarity: {
      enabled: true,
      weight: 0.55,
      thresholds: {
        similarityThreshold: 0.9,
        maxHammingDistance: 10,
      },
    },
    velocity_check: {
      enabled: true,
      weight: 0.6,
      thresholds: {
        burstConfidence: 85,
        newAccountMultiplier: 0.5,
      },
    },
    geographic_anomaly: {
      enabled: true,
      weight: 0.4,
      thresholds: {
        vpnProxyConfidence: 50,
        countryMismatchConfidence: 60,
      },
    },
    cross_field_validation: {
      enabled: true,
      weight: 0.6,
      thresholds: {
        nameSimilarityThreshold: 0.7,
        calculationTolerance: 0.01,
      },
    },
    date_consistency: {
      enabled: true,
      weight: 0.65,
      thresholds: {
        maxDocumentAgeDays: 1825,
        maxRecentDocumentAgeDays: 90,
        futureDateGraceDays: 1,
      },
    },
  },

  signalWeights: {
    document_tampering: 0.9,
    identity_mismatch: 0.85,
    blacklist_match: 1.0,
    balance_inconsistency: 0.7,
    suspicious_transactions: 0.75,
    velocity_abuse: 0.6,
    duplicate_submission: 0.5,
    ip_anomaly: 0.4,
    device_fingerprint: 0.35,
    behavioral_anomaly: 0.5,
    data_inconsistency: 0.6,
    font_mismatch: 0.8,
    date_anomaly: 0.65,
    manipulation: 0.85,
    other: 0.3,
  },

  documentTypeSettings: {
    transcript: {
      enabledRules: ['template_matching', 'cross_field_validation', 'date_consistency'],
    },
    bank_statement: {
      enabledRules: [
        'template_matching',
        'cross_field_validation',
        'date_consistency',
        'ocr_confidence_analysis',
      ],
      riskThresholds: {
        high: 70, // Lower threshold for bank statements
      },
    },
    id_document: {
      enabledRules: [
        'image_manipulation_detection',
        'template_matching',
        'date_consistency',
        'duplicate_detection',
      ],
      riskThresholds: {
        critical: 85, // Lower threshold for ID documents
      },
    },
    payslip: {
      enabledRules: ['template_matching', 'cross_field_validation', 'date_consistency'],
    },
  },

  velocityLimits: {
    perMinute: 5,
    perHour: 30,
    perDay: 100,
    perWeek: 500,
  },
}

/**
 * Environment-specific configuration overrides
 */
export const ENVIRONMENT_OVERRIDES: Record<string, Partial<FraudRulesConfig>> = {
  development: {
    global: {
      enabled: true,
      riskThresholds: {
        low: 20,
        medium: 40,
        high: 60,
        critical: 80,
      },
      requireManualReviewForHighRisk: false,
      autoRejectCriticalRisk: false,
      detailedLogging: true,
      maxRulesToExecute: 20,
      ruleExecutionTimeoutMs: 30000,
      parallelExecution: true,
    },
  },
  test: {
    global: {
      enabled: true,
      riskThresholds: {
        low: 25,
        medium: 50,
        high: 75,
        critical: 90,
      },
      requireManualReviewForHighRisk: false,
      autoRejectCriticalRisk: false,
      detailedLogging: true,
      maxRulesToExecute: 20,
      ruleExecutionTimeoutMs: 5000,
      parallelExecution: true,
    },
  },
  production: {
    global: {
      enabled: true,
      riskThresholds: {
        low: 25,
        medium: 50,
        high: 75,
        critical: 90,
      },
      requireManualReviewForHighRisk: true,
      autoRejectCriticalRisk: false,
      detailedLogging: false,
      maxRulesToExecute: 20,
      ruleExecutionTimeoutMs: 30000,
      parallelExecution: true,
    },
  },
}

/**
 * Get configuration for current environment
 */
export function getFraudRulesConfig(
  environment?: string
): FraudRulesConfig {
  const env = environment || process.env.NODE_ENV || 'development'
  const override = ENVIRONMENT_OVERRIDES[env]

  if (!override) {
    return DEFAULT_FRAUD_RULES_CONFIG
  }

  // Deep merge config with overrides
  return deepMerge(
    DEFAULT_FRAUD_RULES_CONFIG as unknown as Record<string, unknown>,
    override as unknown as Record<string, unknown>
  ) as unknown as FraudRulesConfig
}

/**
 * Deep merge utility
 */
function deepMerge(
  target: Record<string, unknown>,
  source: Record<string, unknown>
): Record<string, unknown> {
  const result = { ...target }

  for (const key in source) {
    if (Object.prototype.hasOwnProperty.call(source, key)) {
      if (
        source[key] &&
        typeof source[key] === 'object' &&
        !Array.isArray(source[key]) &&
        target[key] &&
        typeof target[key] === 'object'
      ) {
        result[key] = deepMerge(
          target[key] as Record<string, unknown>,
          source[key] as Record<string, unknown>
        )
      } else {
        result[key] = source[key]
      }
    }
  }

  return result
}

/**
 * Get enabled rules based on configuration
 */
export function getEnabledRules(config: FraudRulesConfig): string[] {
  if (!config.global.enabled) {
    return []
  }

  const enabledRules: string[] = []

  for (const [ruleName, ruleConfig] of Object.entries(config.rules)) {
    if (ruleConfig.enabled) {
      enabledRules.push(ruleName)
    }
  }

  return enabledRules
}

/**
 * Get rules for a specific document type
 */
export function getRulesForDocumentType(
  config: FraudRulesConfig,
  documentType: string
): string[] {
  const baseRules = getEnabledRules(config)
  const docSettings = config.documentTypeSettings[documentType]

  if (!docSettings) {
    return baseRules
  }

  let rules = baseRules

  // Apply enabled rules filter
  if (docSettings.enabledRules) {
    rules = rules.filter((rule) => docSettings.enabledRules!.includes(rule))
  }

  // Apply disabled rules filter
  if (docSettings.disabledRules) {
    rules = rules.filter((rule) => !docSettings.disabledRules!.includes(rule))
  }

  return rules
}

/**
 * Get risk thresholds for a document type
 */
export function getRiskThresholds(
  config: FraudRulesConfig,
  documentType?: string
): RiskThresholds {
  const baseThresholds = config.global.riskThresholds

  if (!documentType) {
    return baseThresholds
  }

  const docSettings = config.documentTypeSettings[documentType]
  if (!docSettings?.riskThresholds) {
    return baseThresholds
  }

  return {
    ...baseThresholds,
    ...docSettings.riskThresholds,
  }
}

/**
 * Determine risk level from score
 */
export function getRiskLevelFromScore(
  score: number,
  config: FraudRulesConfig,
  documentType?: string
): 'minimal' | 'low' | 'medium' | 'high' | 'critical' {
  const thresholds = getRiskThresholds(config, documentType)

  if (score >= thresholds.critical) return 'critical'
  if (score >= thresholds.high) return 'high'
  if (score >= thresholds.medium) return 'medium'
  if (score >= thresholds.low) return 'low'
  return 'minimal'
}

/**
 * Configuration manager for runtime updates
 */
export class FraudConfigManager {
  private config: FraudRulesConfig

  constructor(initialConfig?: Partial<FraudRulesConfig>) {
    this.config = initialConfig
      ? (deepMerge(
          DEFAULT_FRAUD_RULES_CONFIG as unknown as Record<string, unknown>,
          initialConfig as unknown as Record<string, unknown>
        ) as unknown as FraudRulesConfig)
      : getFraudRulesConfig()
  }

  getConfig(): FraudRulesConfig {
    return this.config
  }

  updateGlobal(updates: Partial<FraudRulesConfig['global']>): void {
    this.config.global = { ...this.config.global, ...updates }
  }

  updateRule(ruleName: keyof FraudRulesConfig['rules'], updates: Partial<RuleConfig>): void {
    this.config.rules[ruleName] = { ...this.config.rules[ruleName], ...updates }
  }

  updateCategory(
    categoryName: keyof FraudRulesConfig['categories'],
    updates: Partial<CategoryConfig>
  ): void {
    this.config.categories[categoryName] = {
      ...this.config.categories[categoryName],
      ...updates,
    }
  }

  enableRule(ruleName: keyof FraudRulesConfig['rules']): void {
    this.config.rules[ruleName].enabled = true
  }

  disableRule(ruleName: keyof FraudRulesConfig['rules']): void {
    this.config.rules[ruleName].enabled = false
  }

  setRuleWeight(ruleName: keyof FraudRulesConfig['rules'], weight: number): void {
    this.config.rules[ruleName].weight = Math.max(0, Math.min(1, weight))
  }

  reset(): void {
    this.config = getFraudRulesConfig()
  }
}
