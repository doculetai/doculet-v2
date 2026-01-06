/**
 * Enhanced Fraud Scoring Service
 *
 * Implements a sophisticated scoring algorithm with:
 * - Contextual weights by document type
 * - Signal amplification (multiple signals = exponential risk increase)
 * - User history factor (previous flags increase score)
 * - Confidence intervals
 * - Score normalization (0-100)
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'
import { FraudSignal } from '../entities/fraud-signal'
import { FraudScore, type FraudRiskLevel } from '../value-objects/fraud-score'
import { FRAUD_SIGNAL_WEIGHTS, type FraudSignalTypeValue } from '../value-objects/fraud-signal-type'

/**
 * Document type for contextual weighting
 */
export type DocumentType =
  | 'bank_statement'
  | 'utility_bill'
  | 'identity_document'
  | 'proof_of_address'
  | 'academic_transcript'
  | 'employment_letter'
  | 'tax_document'
  | 'other'

/**
 * Rule configuration from database
 */
export interface FraudRuleConfig {
  ruleName: string
  enabled: boolean
  weight: number
  thresholds: Record<string, unknown>
  category?: string
}

/**
 * Scoring context with all relevant factors
 */
export interface ScoringContext {
  documentType?: DocumentType
  userPreviousFlags?: number
  userRiskMultiplier?: number
  ruleConfigs?: Map<string, FraudRuleConfig>
  ipAddress?: string
  sessionId?: string
}

/**
 * Result of fraud scoring with confidence interval
 */
export interface FraudScoringResult {
  score: number
  normalizedScore: number
  riskLevel: FraudRiskLevel
  confidenceLower: number
  confidenceUpper: number
  signalBreakdown: SignalBreakdown[]
  amplificationFactor: number
  userHistoryFactor: number
  requiresReview: boolean
  isCritical: boolean
}

/**
 * Breakdown of individual signal contributions
 */
export interface SignalBreakdown {
  signalType: FraudSignalTypeValue
  baseScore: number
  weight: number
  contextualWeight: number
  finalContribution: number
  description: string
}

/**
 * Document type weight multipliers
 * Higher value documents have higher weights for fraud signals
 */
const DOCUMENT_TYPE_WEIGHTS: Record<DocumentType, number> = {
  bank_statement: 1.3,
  identity_document: 1.5,
  academic_transcript: 1.2,
  employment_letter: 1.1,
  tax_document: 1.4,
  proof_of_address: 1.0,
  utility_bill: 0.9,
  other: 1.0,
}

/**
 * Signal type to document type affinity
 * Some signal types are more relevant for certain document types
 */
const SIGNAL_DOCUMENT_AFFINITY: Partial<Record<FraudSignalTypeValue, Partial<Record<DocumentType, number>>>> = {
  balance_inconsistency: { bank_statement: 1.5, tax_document: 1.3 },
  suspicious_transactions: { bank_statement: 1.5 },
  date_anomaly: { bank_statement: 1.3, academic_transcript: 1.4 },
  font_mismatch: { identity_document: 1.5, academic_transcript: 1.4 },
  document_tampering: { identity_document: 1.5, bank_statement: 1.4 },
  data_inconsistency: { identity_document: 1.4, employment_letter: 1.3 },
}

/**
 * Amplification curve for multiple signals
 * More signals detected = exponentially higher risk
 */
function calculateAmplificationFactor(signalCount: number): number {
  if (signalCount <= 1) return 1.0
  if (signalCount === 2) return 1.2
  if (signalCount === 3) return 1.5
  if (signalCount === 4) return 1.8
  if (signalCount === 5) return 2.2
  return Math.min(3.0, 2.2 + (signalCount - 5) * 0.2)
}

/**
 * User history factor based on previous flags
 */
function calculateUserHistoryFactor(previousFlags: number, riskMultiplier: number = 1.0): number {
  const baseHistoryFactor = Math.min(2.0, 1.0 + previousFlags * 0.15)
  return baseHistoryFactor * riskMultiplier
}

/**
 * Calculate confidence interval based on signal count and consistency
 */
function calculateConfidenceInterval(
  score: number,
  signalCount: number,
  signalVariance: number
): { lower: number; upper: number } {
  // Base uncertainty (decreases with more signals)
  const baseUncertainty = Math.max(5, 20 / Math.sqrt(signalCount + 1))

  // Variance-based uncertainty
  const varianceUncertainty = Math.sqrt(signalVariance) * 0.5

  // Total uncertainty
  const totalUncertainty = baseUncertainty + varianceUncertainty

  return {
    lower: Math.max(0, score - totalUncertainty),
    upper: Math.min(100, score + totalUncertainty),
  }
}

/**
 * Enhanced Fraud Scoring Service
 */
export class FraudScoringService {
  /**
   * Calculate comprehensive fraud score from signals with context
   */
  static calculateScore(
    signals: FraudSignal[],
    context: ScoringContext = {}
  ): Result<FraudScoringResult, ValidationError> {
    if (signals.length === 0) {
      return Result.ok({
        score: 0,
        normalizedScore: 0,
        riskLevel: 'low',
        confidenceLower: 0,
        confidenceUpper: 10,
        signalBreakdown: [],
        amplificationFactor: 1.0,
        userHistoryFactor: 1.0,
        requiresReview: false,
        isCritical: false,
      })
    }

    const {
      documentType = 'other',
      userPreviousFlags = 0,
      userRiskMultiplier = 1.0,
      ruleConfigs,
    } = context

    // Calculate individual signal contributions
    const breakdown: SignalBreakdown[] = []
    let weightedSum = 0
    let totalWeight = 0
    const scores: number[] = []

    for (const signal of signals) {
      const signalType = signal.signalType.value

      // Get base weight from signal type
      let baseWeight = FRAUD_SIGNAL_WEIGHTS[signalType] ?? 0.5

      // Apply rule config weight if available
      if (ruleConfigs) {
        const ruleKey = signalType.replace(/_/g, '_')
        const ruleConfig = ruleConfigs.get(ruleKey)
        if (ruleConfig && ruleConfig.enabled) {
          baseWeight *= ruleConfig.weight
        } else if (ruleConfig && !ruleConfig.enabled) {
          continue // Skip disabled rules
        }
      }

      // Apply document type weight
      const documentWeight = DOCUMENT_TYPE_WEIGHTS[documentType] ?? 1.0

      // Apply signal-document affinity
      const affinityMap = SIGNAL_DOCUMENT_AFFINITY[signalType]
      const affinity = affinityMap?.[documentType] ?? 1.0

      // Calculate contextual weight
      const contextualWeight = baseWeight * documentWeight * affinity

      // Calculate signal score (severity 1-4 mapped to 0-100)
      const severityScore = signal.severity.severity * 25

      // Calculate contribution
      const contribution = severityScore * contextualWeight

      breakdown.push({
        signalType,
        baseScore: severityScore,
        weight: baseWeight,
        contextualWeight,
        finalContribution: contribution,
        description: signal.description,
      })

      weightedSum += contribution
      totalWeight += contextualWeight
      scores.push(severityScore)
    }

    // Calculate base score (weighted average)
    const baseScore = totalWeight > 0 ? weightedSum / totalWeight : 0

    // Calculate amplification factor
    const amplificationFactor = calculateAmplificationFactor(signals.length)

    // Calculate user history factor
    const userHistoryFactor = calculateUserHistoryFactor(userPreviousFlags, userRiskMultiplier)

    // Apply amplification and history factors
    const amplifiedScore = baseScore * amplificationFactor * userHistoryFactor

    // Normalize to 0-100 range
    const normalizedScore = Math.min(100, Math.max(0, amplifiedScore))

    // Calculate variance for confidence interval
    const mean = scores.reduce((a, b) => a + b, 0) / scores.length
    const variance = scores.reduce((acc, s) => acc + Math.pow(s - mean, 2), 0) / scores.length

    // Calculate confidence interval
    const { lower: confidenceLower, upper: confidenceUpper } = calculateConfidenceInterval(
      normalizedScore,
      signals.length,
      variance
    )

    // Determine risk level
    const riskLevel = FraudScoringService.determineRiskLevel(normalizedScore)

    // Determine if review is required
    const requiresReview = normalizedScore >= 40 || confidenceUpper >= 70

    // Determine if critical
    const isCritical = normalizedScore >= 90 || (normalizedScore >= 80 && confidenceLower >= 70)

    return Result.ok({
      score: baseScore,
      normalizedScore,
      riskLevel,
      confidenceLower,
      confidenceUpper,
      signalBreakdown: breakdown,
      amplificationFactor,
      userHistoryFactor,
      requiresReview,
      isCritical,
    })
  }

  /**
   * Quick score calculation without full breakdown
   */
  static quickScore(signals: FraudSignal[]): Result<FraudScore, ValidationError> {
    return FraudScore.fromSignals(signals)
  }

  /**
   * Determine risk level from normalized score
   */
  static determineRiskLevel(score: number): FraudRiskLevel {
    if (score >= 90) return 'critical'
    if (score >= 70) return 'high'
    if (score >= 40) return 'medium'
    return 'low'
  }

  /**
   * Calculate combined score from multiple detection runs
   */
  static combineScores(
    results: FraudScoringResult[],
    weights?: number[]
  ): FraudScoringResult {
    if (results.length === 0) {
      return {
        score: 0,
        normalizedScore: 0,
        riskLevel: 'low',
        confidenceLower: 0,
        confidenceUpper: 10,
        signalBreakdown: [],
        amplificationFactor: 1.0,
        userHistoryFactor: 1.0,
        requiresReview: false,
        isCritical: false,
      }
    }

    if (results.length === 1) {
      return results[0] as FraudScoringResult
    }

    const effectiveWeights: number[] = weights ?? results.map(() => 1)
    const totalWeight = effectiveWeights.reduce((a: number, b: number) => a + b, 0)

    // Weighted average of scores
    const weightedScore = results.reduce(
      (sum, result, i) => sum + result.normalizedScore * (effectiveWeights[i] ?? 1),
      0
    ) / totalWeight

    // Take the maximum of confidence upper bounds (conservative)
    const maxConfidenceUpper = Math.max(...results.map((r) => r.confidenceUpper))
    const minConfidenceLower = Math.min(...results.map((r) => r.confidenceLower))

    // Combine all breakdowns
    const allBreakdowns = results.flatMap((r) => r.signalBreakdown)

    // Max amplification and history factors
    const maxAmplification = Math.max(...results.map((r) => r.amplificationFactor))
    const maxHistoryFactor = Math.max(...results.map((r) => r.userHistoryFactor))

    const combinedScore = Math.min(100, weightedScore)

    return {
      score: combinedScore,
      normalizedScore: combinedScore,
      riskLevel: FraudScoringService.determineRiskLevel(combinedScore),
      confidenceLower: minConfidenceLower,
      confidenceUpper: maxConfidenceUpper,
      signalBreakdown: allBreakdowns,
      amplificationFactor: maxAmplification,
      userHistoryFactor: maxHistoryFactor,
      requiresReview: results.some((r) => r.requiresReview),
      isCritical: results.some((r) => r.isCritical),
    }
  }

  /**
   * Validate and adjust score based on review outcome
   */
  static adjustForReviewOutcome(
    result: FraudScoringResult,
    decision: 'cleared' | 'blocked' | 'escalated'
  ): FraudScoringResult {
    if (decision === 'cleared') {
      // False positive - narrow confidence interval downward
      return {
        ...result,
        confidenceUpper: Math.min(result.confidenceUpper, result.normalizedScore),
      }
    } else if (decision === 'blocked') {
      // True positive - narrow confidence interval upward
      return {
        ...result,
        confidenceLower: Math.max(result.confidenceLower, result.normalizedScore),
      }
    }
    // Escalated - no adjustment
    return result
  }
}
