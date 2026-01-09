/**
 * Enhanced Fraud Detector Orchestrator
 *
 * Main fraud detection service that:
 * - Loads all rules from config
 * - Executes rules in parallel
 * - Aggregates results
 * - Calculates final score using scoring service
 * - Returns FraudDetection aggregate
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'
import { RiskLevel } from '@/domain/shared/value-objects/risk-level'
import { FraudDetection, type FraudContext } from '@/domain/fraud/aggregates/fraud-detection'
import { FraudSignal } from '@/domain/fraud/entities/fraud-signal'
import { FraudSignalType, type FraudSignalTypeValue } from '@/domain/fraud/value-objects/fraud-signal-type'
import {
  FraudScoringService,
  type ScoringContext,
  type FraudScoringResult,
  type FraudRuleConfig,
  type DocumentType,
} from '@/domain/fraud/services/fraud-scoring-service'
import { FraudConfigRepository } from '../repositories/fraud-config-repository'

/**
 * Detection input data
 */
export interface DetectionInput {
  userId: string
  resourceId: string
  context: FraudContext
  documentType?: DocumentType
  documentData?: DocumentData
  verificationData?: VerificationData
  sessionData?: SessionData
}

/**
 * Document-specific data for analysis
 */
export interface DocumentData {
  exactHash?: string
  perceptualHash?: string
  ocrConfidence?: number
  metadata?: Record<string, unknown>
  extractedFields?: Record<string, string>
  imageAnalysis?: ImageAnalysisResult
}

/**
 * Image analysis result from external service
 */
export interface ImageAnalysisResult {
  manipulationScore?: number
  compressionArtifacts?: number
  noiseLevel?: number
  metadataInconsistencies?: string[]
  templateMatchScore?: number
}

/**
 * Verification-specific data
 */
export interface VerificationData {
  bvnData?: Record<string, unknown>
  ninData?: Record<string, unknown>
  livenessScore?: number
  faceMatchScore?: number
  nameMatchScore?: number
}

/**
 * Session and behavioral data
 */
export interface SessionData {
  ipAddress?: string
  userAgent?: string
  sessionDuration?: number
  clickPattern?: number[]
  geolocation?: {
    latitude: number
    longitude: number
    country?: string
  }
}

/**
 * Individual rule result
 */
export interface RuleResult {
  ruleName: string
  triggered: boolean
  score: number
  confidence: number
  details: string
  evidence?: Record<string, unknown>
}

/**
 * Detection result with all details
 */
export interface EnhancedDetectionResult {
  fraudDetection: FraudDetection
  scoringResult: FraudScoringResult
  ruleResults: Map<string, RuleResult>
  executionTimeMs: number
}

/**
 * Enhanced Fraud Detector
 */
export class EnhancedFraudDetector {
  private ruleConfigs: Map<string, FraudRuleConfig> = new Map()
  private configRepository: FraudConfigRepository
  private configLoaded: boolean = false

  constructor(configRepository: FraudConfigRepository) {
    this.configRepository = configRepository
  }

  /**
   * Load rule configurations from repository
   */
  async loadConfigs(): Promise<void> {
    const result = await this.configRepository.getAllRuleConfigs()
    if (Result.isOk(result)) {
      this.ruleConfigs.clear()
      for (const config of result.value) {
        this.ruleConfigs.set(config.ruleName, {
          ruleName: config.ruleName,
          enabled: config.enabled,
          weight: config.weight,
          thresholds: config.thresholds,
          category: config.category,
        })
      }
      this.configLoaded = true
    }
  }

  /**
   * Run full fraud detection on input
   */
  async detect(input: DetectionInput): Promise<Result<EnhancedDetectionResult, ValidationError>> {
    const startTime = Date.now()

    // Ensure configs are loaded
    if (!this.configLoaded) {
      await this.loadConfigs()
    }

    // Get user history for context
    const userHistory = await this.getUserHistory(input.userId)

    // Execute all rules in parallel
    const ruleResults = await this.executeRules(input)

    // Convert rule results to fraud signals
    const signals = this.convertToSignals(ruleResults)

    // Build scoring context
    const scoringContext: ScoringContext = {
      documentType: input.documentType,
      userPreviousFlags: userHistory.previousFlags,
      userRiskMultiplier: userHistory.riskMultiplier,
      ruleConfigs: this.ruleConfigs,
      ipAddress: input.sessionData?.ipAddress,
    }

    // Calculate score using enhanced scoring service
    const scoringResult = FraudScoringService.calculateScore(signals, scoringContext)
    if (!Result.isOk(scoringResult)) {
      return Result.fail(scoringResult.error)
    }

    // Create FraudDetection aggregate
    const fraudDetectionResult = FraudDetection.create({
      context: input.context,
      resourceId: input.resourceId,
      userId: input.userId,
      initialSignals: signals,
    })

    if (!Result.isOk(fraudDetectionResult)) {
      return Result.fail(fraudDetectionResult.error)
    }

    const executionTimeMs = Date.now() - startTime

    return Result.ok({
      fraudDetection: fraudDetectionResult.value,
      scoringResult: scoringResult.value,
      ruleResults,
      executionTimeMs,
    })
  }

  /**
   * Execute all enabled rules in parallel
   */
  private async executeRules(input: DetectionInput): Promise<Map<string, RuleResult>> {
    const results = new Map<string, RuleResult>()
    const rulePromises: Promise<void>[] = []

    // Image manipulation check
    if (this.isRuleEnabled('image_manipulation') && input.documentData?.imageAnalysis) {
      rulePromises.push(
        this.executeImageManipulationRule(input.documentData.imageAnalysis).then((r) => {
          results.set('image_manipulation', r)
        })
      )
    }

    // Template matching check
    if (this.isRuleEnabled('template_matching') && input.documentData?.imageAnalysis?.templateMatchScore !== undefined) {
      rulePromises.push(
        this.executeTemplateMatchingRule(input.documentData.imageAnalysis.templateMatchScore).then((r) => {
          results.set('template_matching', r)
        })
      )
    }

    // OCR confidence check
    if (this.isRuleEnabled('ocr_confidence') && input.documentData?.ocrConfidence !== undefined) {
      rulePromises.push(
        this.executeOcrConfidenceRule(input.documentData.ocrConfidence).then((r) => {
          results.set('ocr_confidence', r)
        })
      )
    }

    // Duplicate detection check
    if (this.isRuleEnabled('duplicate_detection') && input.documentData?.exactHash) {
      rulePromises.push(
        this.executeDuplicateDetectionRule(input.userId, input.documentData.exactHash, input.documentData.perceptualHash).then((r) => {
          results.set('duplicate_detection', r)
        })
      )
    }

    // Velocity check
    if (this.isRuleEnabled('velocity_check')) {
      rulePromises.push(
        this.executeVelocityCheckRule(input.userId, input.sessionData?.ipAddress).then((r) => {
          results.set('velocity_check', r)
        })
      )
    }

    // Cross-field validation
    if (this.isRuleEnabled('cross_field_validation') && input.documentData?.extractedFields && input.verificationData) {
      rulePromises.push(
        this.executeCrossFieldValidationRule(input.documentData.extractedFields, input.verificationData).then((r) => {
          results.set('cross_field_validation', r)
        })
      )
    }

    // Date consistency check
    if (this.isRuleEnabled('date_consistency') && input.documentData?.extractedFields) {
      rulePromises.push(
        this.executeDateConsistencyRule(input.documentData.extractedFields).then((r) => {
          results.set('date_consistency', r)
        })
      )
    }

    // Geographic anomaly check
    if (this.isRuleEnabled('geographic_anomaly') && input.sessionData?.geolocation) {
      rulePromises.push(
        this.executeGeographicAnomalyRule(input.userId, input.sessionData.geolocation).then((r) => {
          results.set('geographic_anomaly', r)
        })
      )
    }

    // Behavioral pattern check
    if (this.isRuleEnabled('behavioral_pattern') && input.sessionData) {
      rulePromises.push(
        this.executeBehavioralPatternRule(input.sessionData).then((r) => {
          results.set('behavioral_pattern', r)
        })
      )
    }

    // Wait for all rules to complete
    await Promise.all(rulePromises)

    return results
  }

  /**
   * Check if a rule is enabled
   */
  private isRuleEnabled(ruleName: string): boolean {
    const config = this.ruleConfigs.get(ruleName)
    return config?.enabled ?? true
  }

  /**
   * Get rule threshold
   */
  private getRuleThreshold(ruleName: string, key: string, defaultValue: number): number {
    const config = this.ruleConfigs.get(ruleName)
    const value = config?.thresholds?.[key]
    return typeof value === 'number' ? value : defaultValue
  }

  /**
   * Image manipulation detection rule
   */
  private async executeImageManipulationRule(analysis: ImageAnalysisResult): Promise<RuleResult> {
    const compressionThreshold = this.getRuleThreshold('image_manipulation', 'compression_threshold', 0.7)
    const noiseThreshold = this.getRuleThreshold('image_manipulation', 'noise_threshold', 0.3)

    let score = 0
    const details: string[] = []

    if (analysis.manipulationScore && analysis.manipulationScore > 0.5) {
      score += analysis.manipulationScore * 50
      details.push(`Manipulation score: ${(analysis.manipulationScore * 100).toFixed(1)}%`)
    }

    if (analysis.compressionArtifacts && analysis.compressionArtifacts > compressionThreshold) {
      score += 20
      details.push('High compression artifacts detected')
    }

    if (analysis.noiseLevel && analysis.noiseLevel > noiseThreshold) {
      score += 15
      details.push('Unusual noise patterns detected')
    }

    if (analysis.metadataInconsistencies && analysis.metadataInconsistencies.length > 0) {
      score += analysis.metadataInconsistencies.length * 10
      details.push(`Metadata inconsistencies: ${analysis.metadataInconsistencies.join(', ')}`)
    }

    return {
      ruleName: 'image_manipulation',
      triggered: score > 0,
      score: Math.min(100, score),
      confidence: 0.8,
      details: details.join('; ') || 'No manipulation detected',
      evidence: { analysis },
    }
  }

  /**
   * Template matching rule
   */
  private async executeTemplateMatchingRule(templateMatchScore: number): Promise<RuleResult> {
    const threshold = this.getRuleThreshold('template_matching', 'similarity_threshold', 0.85)
    const triggered = templateMatchScore >= threshold

    return {
      ruleName: 'template_matching',
      triggered,
      score: triggered ? templateMatchScore * 100 : 0,
      confidence: 0.9,
      details: triggered
        ? `Document matches known fake template with ${(templateMatchScore * 100).toFixed(1)}% similarity`
        : 'No template match detected',
      evidence: { templateMatchScore, threshold },
    }
  }

  /**
   * OCR confidence rule
   */
  private async executeOcrConfidenceRule(ocrConfidence: number): Promise<RuleResult> {
    const minConfidence = this.getRuleThreshold('ocr_confidence', 'min_confidence', 0.75)
    const triggered = ocrConfidence < minConfidence

    return {
      ruleName: 'ocr_confidence',
      triggered,
      score: triggered ? (1 - ocrConfidence) * 100 : 0,
      confidence: 0.7,
      details: triggered
        ? `Low OCR confidence: ${(ocrConfidence * 100).toFixed(1)}% (threshold: ${(minConfidence * 100).toFixed(1)}%)`
        : 'OCR confidence acceptable',
      evidence: { ocrConfidence, minConfidence },
    }
  }

  /**
   * Duplicate detection rule
   */
  private async executeDuplicateDetectionRule(
    userId: string,
    exactHash: string,
    perceptualHash?: string
  ): Promise<RuleResult> {
    // This would call the database function in production
    // For now, we simulate the check
    const duplicateResult = await this.configRepository.findSimilarDocuments(
      exactHash,
      perceptualHash ?? '',
      userId
    )

    if (!Result.isOk(duplicateResult)) {
      return {
        ruleName: 'duplicate_detection',
        triggered: false,
        score: 0,
        confidence: 0.5,
        details: 'Unable to check for duplicates',
        evidence: {},
      }
    }

    const { exactMatches, similarMatches, duplicateDetected } = duplicateResult.value

    return {
      ruleName: 'duplicate_detection',
      triggered: duplicateDetected,
      score: exactMatches > 0 ? 100 : similarMatches > 0 ? 80 : 0,
      confidence: 0.95,
      details: duplicateDetected
        ? `Duplicate detected: ${exactMatches} exact, ${similarMatches} similar matches from other users`
        : 'No duplicates found',
      evidence: { exactMatches, similarMatches },
    }
  }

  /**
   * Velocity check rule
   */
  private async executeVelocityCheckRule(userId: string, _ipAddress?: string): Promise<RuleResult> {
    const maxPerHour = this.getRuleThreshold('velocity_check', 'max_submissions_per_hour', 5)
    const maxPerDay = this.getRuleThreshold('velocity_check', 'max_submissions_per_day', 20)

    const velocityResult = await this.configRepository.checkVelocityLimit(
      userId,
      'document_submission',
      maxPerHour,
      maxPerDay
    )

    if (!Result.isOk(velocityResult)) {
      return {
        ruleName: 'velocity_check',
        triggered: false,
        score: 0,
        confidence: 0.5,
        details: 'Unable to check velocity',
        evidence: {},
      }
    }

    const { hourlyExceeded, dailyExceeded, velocityScore } = velocityResult.value

    return {
      ruleName: 'velocity_check',
      triggered: hourlyExceeded || dailyExceeded,
      score: velocityScore,
      confidence: 0.85,
      details: hourlyExceeded
        ? 'Hourly submission limit exceeded'
        : dailyExceeded
          ? 'Daily submission limit exceeded'
          : 'Submission rate normal',
      evidence: velocityResult.value as unknown as Record<string, unknown>,
    }
  }

  /**
   * Cross-field validation rule
   */
  private async executeCrossFieldValidationRule(
    extractedFields: Record<string, string>,
    verificationData: VerificationData
  ): Promise<RuleResult> {
    const nameMatchThreshold = this.getRuleThreshold('cross_field_validation', 'name_match_threshold', 0.85)
    const issues: string[] = []
    let score = 0

    // Check name consistency if available
    if (extractedFields.name && verificationData.bvnData) {
      const bvnName = verificationData.bvnData.fullName as string | undefined
      if (bvnName) {
        const similarity = this.calculateStringSimilarity(extractedFields.name, bvnName)
        if (similarity < nameMatchThreshold) {
          score += 40
          issues.push(`Name mismatch: document says "${extractedFields.name}", BVN says "${bvnName}"`)
        }
      }
    }

    // Check date of birth consistency
    if (extractedFields.dateOfBirth && verificationData.ninData) {
      const ninDob = verificationData.ninData.dateOfBirth as string | undefined
      if (ninDob && extractedFields.dateOfBirth !== ninDob) {
        score += 30
        issues.push('Date of birth mismatch between document and NIN')
      }
    }

    return {
      ruleName: 'cross_field_validation',
      triggered: issues.length > 0,
      score: Math.min(100, score),
      confidence: 0.8,
      details: issues.length > 0 ? issues.join('; ') : 'All fields consistent',
      evidence: { extractedFields },
    }
  }

  /**
   * Date consistency rule
   */
  private async executeDateConsistencyRule(extractedFields: Record<string, string>): Promise<RuleResult> {
    const futureAllowed = this.getRuleThreshold('date_consistency', 'future_date_allowed', 0) === 1
    const maxAgeYears = this.getRuleThreshold('date_consistency', 'max_age_years', 100)
    const issues: string[] = []
    let score = 0

    const now = new Date()
    const dateFields = ['issueDate', 'expiryDate', 'dateOfBirth', 'statementDate']

    for (const field of dateFields) {
      if (extractedFields[field]) {
        try {
          const date = new Date(extractedFields[field])

          // Check for future dates (except expiry)
          if (!futureAllowed && field !== 'expiryDate' && date > now) {
            score += 30
            issues.push(`Future date detected in ${field}: ${extractedFields[field]}`)
          }

          // Check for unreasonably old dates
          const ageInYears = (now.getTime() - date.getTime()) / (365.25 * 24 * 60 * 60 * 1000)
          if (ageInYears > maxAgeYears) {
            score += 25
            issues.push(`Unreasonably old date in ${field}: ${extractedFields[field]}`)
          }

          // Check for expired documents
          if (field === 'expiryDate' && date < now) {
            score += 20
            issues.push('Document has expired')
          }
        } catch {
          score += 10
          issues.push(`Invalid date format in ${field}`)
        }
      }
    }

    return {
      ruleName: 'date_consistency',
      triggered: issues.length > 0,
      score: Math.min(100, score),
      confidence: 0.9,
      details: issues.length > 0 ? issues.join('; ') : 'All dates consistent',
      evidence: { extractedFields },
    }
  }

  /**
   * Geographic anomaly rule
   */
  private async executeGeographicAnomalyRule(
    userId: string,
    geolocation: { latitude: number; longitude: number; country?: string }
  ): Promise<RuleResult> {
    // In production, this would check against user's historical locations
    const _maxDistanceKm = this.getRuleThreshold('geographic_anomaly', 'max_distance_km', 500)

    // For now, just check if country matches expected (Nigeria)
    const expectedCountry = 'NG'
    const countryMismatch = Boolean(geolocation.country && geolocation.country !== expectedCountry)

    return {
      ruleName: 'geographic_anomaly',
      triggered: countryMismatch,
      score: countryMismatch ? 60 : 0,
      confidence: 0.7,
      details: countryMismatch
        ? `Submission from unexpected country: ${geolocation.country}`
        : 'Geographic location normal',
      evidence: { geolocation, expectedCountry },
    }
  }

  /**
   * Behavioral pattern rule
   */
  private async executeBehavioralPatternRule(sessionData: SessionData): Promise<RuleResult> {
    const minSessionDuration = this.getRuleThreshold('behavioral_pattern', 'session_duration_min', 60)
    const issues: string[] = []
    let score = 0

    // Check session duration (too fast might indicate automation)
    if (sessionData.sessionDuration && sessionData.sessionDuration < minSessionDuration) {
      score += 30
      issues.push(`Suspiciously fast session: ${sessionData.sessionDuration}s`)
    }

    // Check for bot-like user agent
    if (sessionData.userAgent) {
      const botIndicators = ['bot', 'crawler', 'spider', 'headless']
      const isBot = botIndicators.some((indicator) =>
        sessionData.userAgent!.toLowerCase().includes(indicator)
      )
      if (isBot) {
        score += 50
        issues.push('Bot-like user agent detected')
      }
    }

    return {
      ruleName: 'behavioral_pattern',
      triggered: issues.length > 0,
      score: Math.min(100, score),
      confidence: 0.65,
      details: issues.length > 0 ? issues.join('; ') : 'Behavior patterns normal',
      evidence: { sessionDuration: sessionData.sessionDuration, userAgent: sessionData.userAgent },
    }
  }

  /**
   * Convert rule results to fraud signals
   */
  private convertToSignals(ruleResults: Map<string, RuleResult>): FraudSignal[] {
    const signals: FraudSignal[] = []

    for (const [ruleName, result] of ruleResults) {
      if (result.triggered && result.score > 0) {
        const signalType = this.mapRuleToSignalType(ruleName)
        const severity = this.mapScoreToSeverity(result.score)

        signals.push(
          FraudSignal.create({
            signalType: FraudSignalType.create(signalType),
            severity,
            description: result.details,
            evidence: result.evidence,
            source: `rule:${ruleName}`,
          })
        )
      }
    }

    return signals
  }

  /**
   * Map rule name to signal type
   */
  private mapRuleToSignalType(ruleName: string): FraudSignalTypeValue {
    const mapping: Record<string, FraudSignalTypeValue> = {
      image_manipulation: 'manipulation',
      template_matching: 'document_tampering',
      ocr_confidence: 'data_inconsistency',
      duplicate_detection: 'duplicate_submission',
      perceptual_hash: 'duplicate_submission',
      velocity_check: 'velocity_abuse',
      geographic_anomaly: 'ip_anomaly',
      cross_field_validation: 'data_inconsistency',
      date_consistency: 'date_anomaly',
      behavioral_pattern: 'behavioral_anomaly',
      metadata_analysis: 'manipulation',
    }

    return mapping[ruleName] ?? 'other'
  }

  /**
   * Map score to severity level
   */
  private mapScoreToSeverity(score: number): RiskLevel {
    if (score >= 80) return RiskLevel.CRITICAL
    if (score >= 60) return RiskLevel.HIGH
    if (score >= 40) return RiskLevel.MEDIUM
    return RiskLevel.LOW
  }

  /**
   * Get user fraud history
   */
  private async getUserHistory(userId: string): Promise<{
    previousFlags: number
    riskMultiplier: number
  }> {
    const result = await this.configRepository.getUserFraudHistory(userId)
    if (Result.isOk(result) && result.value) {
      return {
        previousFlags: result.value.previousFlags,
        riskMultiplier: result.value.riskMultiplier,
      }
    }
    return { previousFlags: 0, riskMultiplier: 1.0 }
  }

  /**
   * Calculate string similarity (Levenshtein-based)
   */
  private calculateStringSimilarity(s1: string, s2: string): number {
    const longer = s1.length > s2.length ? s1 : s2
    const shorter = s1.length > s2.length ? s2 : s1

    if (longer.length === 0) return 1.0

    const editDistance = this.levenshteinDistance(
      longer.toLowerCase(),
      shorter.toLowerCase()
    )

    return (longer.length - editDistance) / longer.length
  }

  /**
   * Levenshtein distance calculation
   */
  private levenshteinDistance(s1: string, s2: string): number {
    const costs: number[] = []

    for (let i = 0; i <= s1.length; i++) {
      let lastValue = i
      for (let j = 0; j <= s2.length; j++) {
        if (i === 0) {
          costs[j] = j
        } else if (j > 0) {
          let newValue = costs[j - 1] ?? 0
          if (s1.charAt(i - 1) !== s2.charAt(j - 1)) {
            newValue = Math.min(Math.min(newValue, lastValue), costs[j] ?? 0) + 1
          }
          costs[j - 1] = lastValue
          lastValue = newValue
        }
      }
      if (i > 0) costs[s2.length] = lastValue
    }

    return costs[s2.length] ?? 0
  }
}
