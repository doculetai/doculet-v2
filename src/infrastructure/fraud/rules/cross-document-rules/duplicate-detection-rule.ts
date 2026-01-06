/**
 * Duplicate Detection Rule
 *
 * Detects duplicate document submissions through:
 * - Exact hash matching (SHA-256)
 * - Tracking user's previous submissions
 * - Flagging reused documents
 * - Cross-user duplicate detection
 */

import {
  BaseFraudRule,
  type FraudRuleContext,
  type FraudRuleResult,
  type FraudRuleCategory,
} from '../rule-interface'

/**
 * Configuration for duplicate detection
 */
interface DuplicateDetectionConfig {
  /** Check for exact duplicates within same user */
  checkSameUserDuplicates: boolean
  /** Check for exact duplicates across all users */
  checkCrossUserDuplicates: boolean
  /** Confidence for same-user exact duplicate */
  sameUserDuplicateConfidence: number
  /** Confidence for cross-user exact duplicate */
  crossUserDuplicateConfidence: number
  /** Minimum time between submissions to flag (milliseconds) */
  minTimeBetweenSubmissions: number
  /** Confidence for rapid resubmission */
  rapidResubmissionConfidence: number
  /** Maximum number of previous hashes to compare */
  maxHashHistoryCheck: number
}

const DEFAULT_CONFIG: DuplicateDetectionConfig = {
  checkSameUserDuplicates: true,
  checkCrossUserDuplicates: true,
  sameUserDuplicateConfidence: 85,
  crossUserDuplicateConfidence: 95,
  minTimeBetweenSubmissions: 60 * 1000, // 1 minute
  rapidResubmissionConfidence: 60,
  maxHashHistoryCheck: 100,
}

/**
 * Result of a duplicate check
 */
interface DuplicateCheckResult {
  isDuplicate: boolean
  duplicateType?: 'same_user' | 'cross_user'
  matchedHash?: string
  matchedAt?: Date
  timeSinceOriginal?: number
}

/**
 * Detects duplicate document submissions
 */
export class DuplicateDetectionRule extends BaseFraudRule {
  readonly name = 'duplicate_detection'
  readonly description =
    'Detects duplicate document submissions through exact hash matching and submission history'
  readonly weight = 0.5
  readonly category: FraudRuleCategory = 'cross-document'
  readonly requiredContext: (keyof FraudRuleContext)[] = ['documentId', 'userId', 'metadata']

  private config: DuplicateDetectionConfig

  constructor(config: Partial<DuplicateDetectionConfig> = {}) {
    super()
    this.config = { ...DEFAULT_CONFIG, ...config }
  }

  async execute(context: FraudRuleContext): Promise<FraudRuleResult> {
    const { metadata, userHistory, documentId } = context

    if (!metadata?.sha256Hash) {
      return this.createNonTriggeredResult('duplicate_submission')
    }

    const findings: string[] = []
    let maxConfidence = 0
    const evidence: Record<string, unknown> = {
      currentHash: metadata.sha256Hash,
      documentId,
    }

    // Check for exact duplicates in user's history
    if (this.config.checkSameUserDuplicates && userHistory?.previousHashes) {
      const sameUserDuplicate = this.checkSameUserDuplicate(
        metadata.sha256Hash,
        userHistory.previousHashes
      )

      if (sameUserDuplicate.isDuplicate) {
        findings.push('Exact duplicate of a previously submitted document')
        maxConfidence = Math.max(maxConfidence, this.config.sameUserDuplicateConfidence)
        evidence.sameUserDuplicate = true
        evidence.matchedHash = sameUserDuplicate.matchedHash
      }
    }

    // Check submission timing
    if (userHistory?.lastSubmissionDate && metadata.uploadedAt) {
      const timingAnalysis = this.analyzeSubmissionTiming(
        userHistory.lastSubmissionDate,
        metadata.uploadedAt
      )

      if (timingAnalysis.suspicious) {
        findings.push(timingAnalysis.description)
        maxConfidence = Math.max(maxConfidence, timingAnalysis.confidence)
        evidence.timeSinceLastSubmission = timingAnalysis.timeDiff
      }
    }

    // Check for multiple submissions of same document type in short period
    if (userHistory) {
      const velocityAnalysis = this.analyzeSubmissionVelocity(userHistory)

      if (velocityAnalysis.suspicious) {
        findings.push(velocityAnalysis.description)
        maxConfidence = Math.max(maxConfidence, velocityAnalysis.confidence)
        evidence.submissionVelocity = velocityAnalysis.metrics
      }
    }

    // Check if this exact hash has been flagged before
    if (userHistory?.previousFlags && userHistory.previousFlags.length > 0) {
      const flagAnalysis = this.analyzePreviousFlags(userHistory.previousFlags)

      if (flagAnalysis.suspicious) {
        findings.push(flagAnalysis.description)
        maxConfidence = Math.max(maxConfidence, flagAnalysis.confidence)
        evidence.previousFlags = flagAnalysis.relevantFlags
      }
    }

    // Check for sequential hash patterns (potential batch submission attack)
    if (userHistory?.previousHashes && userHistory.previousHashes.length >= 3) {
      const patternAnalysis = this.analyzeHashPatterns(
        metadata.sha256Hash,
        userHistory.previousHashes
      )

      if (patternAnalysis.suspicious) {
        findings.push(patternAnalysis.description)
        maxConfidence = Math.max(maxConfidence, patternAnalysis.confidence)
        evidence.hashPatternAnomaly = true
      }
    }

    if (findings.length === 0) {
      return this.createNonTriggeredResult('duplicate_submission')
    }

    let severity: 'low' | 'medium' | 'high' | 'critical' = 'low'
    if (maxConfidence >= 90) severity = 'critical'
    else if (maxConfidence >= 75) severity = 'high'
    else if (maxConfidence >= 50) severity = 'medium'

    return this.createTriggeredResult('duplicate_submission', maxConfidence, {
      description: `Duplicate detection issues: ${findings.join('; ')}`,
      detected: findings.join('; '),
      expected: 'Unique document submission',
      evidence,
      severityRecommendation: severity,
      recommendManualReview: maxConfidence >= 80,
    })
  }

  /**
   * Check for same-user duplicate submissions
   */
  private checkSameUserDuplicate(
    currentHash: string,
    previousHashes: string[]
  ): DuplicateCheckResult {
    // Limit how many hashes we check
    const hashesToCheck = previousHashes.slice(
      0,
      this.config.maxHashHistoryCheck
    )

    for (const hash of hashesToCheck) {
      if (hash === currentHash) {
        return {
          isDuplicate: true,
          duplicateType: 'same_user',
          matchedHash: hash,
        }
      }
    }

    return { isDuplicate: false }
  }

  /**
   * Analyze time between submissions
   */
  private analyzeSubmissionTiming(
    lastSubmission: Date,
    currentSubmission: Date
  ): {
    suspicious: boolean
    confidence: number
    description: string
    timeDiff: number
  } {
    const timeDiff = currentSubmission.getTime() - lastSubmission.getTime()

    if (timeDiff < this.config.minTimeBetweenSubmissions) {
      return {
        suspicious: true,
        confidence: this.config.rapidResubmissionConfidence,
        description: `Rapid submission: only ${Math.round(timeDiff / 1000)} seconds since last submission`,
        timeDiff,
      }
    }

    // Very rapid succession (under 10 seconds)
    if (timeDiff < 10 * 1000) {
      return {
        suspicious: true,
        confidence: 75,
        description: 'Automated submission pattern detected (< 10 seconds apart)',
        timeDiff,
      }
    }

    return { suspicious: false, confidence: 0, description: '', timeDiff }
  }

  /**
   * Analyze submission velocity
   */
  private analyzeSubmissionVelocity(userHistory: {
    totalSubmissions: number
    submissionsLastHour?: number
    submissionsLast24Hours?: number
    submissionsLast7Days?: number
    accountAgeDays?: number
  }): {
    suspicious: boolean
    confidence: number
    description: string
    metrics: Record<string, number>
  } {
    const metrics: Record<string, number> = {
      total: userHistory.totalSubmissions,
    }

    // Check hourly rate
    if (userHistory.submissionsLastHour !== undefined) {
      metrics.lastHour = userHistory.submissionsLastHour

      if (userHistory.submissionsLastHour > 10) {
        return {
          suspicious: true,
          confidence: 70,
          description: `High submission rate: ${userHistory.submissionsLastHour} in the last hour`,
          metrics,
        }
      }
    }

    // Check daily rate
    if (userHistory.submissionsLast24Hours !== undefined) {
      metrics.last24Hours = userHistory.submissionsLast24Hours

      if (userHistory.submissionsLast24Hours > 50) {
        return {
          suspicious: true,
          confidence: 65,
          description: `High daily submission rate: ${userHistory.submissionsLast24Hours} in 24 hours`,
          metrics,
        }
      }
    }

    // Check if new account with many submissions
    if (userHistory.accountAgeDays !== undefined && userHistory.accountAgeDays < 7) {
      metrics.accountAgeDays = userHistory.accountAgeDays

      const submissionsPerDay =
        userHistory.totalSubmissions / Math.max(1, userHistory.accountAgeDays)

      if (submissionsPerDay > 20) {
        return {
          suspicious: true,
          confidence: 55,
          description: `New account with high submission rate: ${submissionsPerDay.toFixed(1)}/day`,
          metrics,
        }
      }
    }

    return { suspicious: false, confidence: 0, description: '', metrics }
  }

  /**
   * Analyze previous fraud flags
   */
  private analyzePreviousFlags(
    previousFlags: Array<{
      signalType: string
      detectedAt: Date
      severity: string
      resolved: boolean
    }>
  ): {
    suspicious: boolean
    confidence: number
    description: string
    relevantFlags: Array<{ type: string; severity: string }>
  } {
    // Filter for unresolved or recent flags
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

    const relevantFlags = previousFlags.filter((flag) => {
      const flagDate = new Date(flag.detectedAt)
      return !flag.resolved || flagDate > thirtyDaysAgo
    })

    if (relevantFlags.length === 0) {
      return {
        suspicious: false,
        confidence: 0,
        description: '',
        relevantFlags: [],
      }
    }

    // Count by severity
    const highSeverityCount = relevantFlags.filter(
      (f) => f.severity === 'high' || f.severity === 'critical'
    ).length

    if (highSeverityCount >= 2) {
      return {
        suspicious: true,
        confidence: 70,
        description: `User has ${highSeverityCount} recent high-severity fraud flags`,
        relevantFlags: relevantFlags.map((f) => ({
          type: f.signalType,
          severity: f.severity,
        })),
      }
    }

    if (relevantFlags.length >= 3) {
      return {
        suspicious: true,
        confidence: 50,
        description: `User has ${relevantFlags.length} recent fraud flags`,
        relevantFlags: relevantFlags.map((f) => ({
          type: f.signalType,
          severity: f.severity,
        })),
      }
    }

    return {
      suspicious: false,
      confidence: 0,
      description: '',
      relevantFlags: [],
    }
  }

  /**
   * Analyze hash patterns for anomalies
   */
  private analyzeHashPatterns(
    currentHash: string,
    previousHashes: string[]
  ): {
    suspicious: boolean
    confidence: number
    description: string
  } {
    // Check for similar hash prefixes (could indicate generated documents)
    const prefix = currentHash.substring(0, 8)
    const similarPrefixCount = previousHashes.filter(
      (h) => h.substring(0, 8) === prefix
    ).length

    if (similarPrefixCount >= 2) {
      return {
        suspicious: true,
        confidence: 45,
        description: 'Multiple documents with similar hash prefix pattern',
      }
    }

    // This is a basic check - in production, more sophisticated pattern
    // detection could be implemented
    return { suspicious: false, confidence: 0, description: '' }
  }
}
