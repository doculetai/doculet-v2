/**
 * Velocity Check Rule
 *
 * Implements rate limiting and submission velocity analysis:
 * - Tracks submission frequency
 * - Flags unusual submission patterns
 * - Per-user and global thresholds
 * - Adaptive thresholds based on account age
 */

import {
  BaseFraudRule,
  type FraudRuleContext,
  type FraudRuleResult,
  type FraudRuleCategory,
  type UserSubmissionHistory,
} from '../rule-interface'

/**
 * Time window configuration
 */
interface TimeWindow {
  name: string
  durationMs: number
  maxSubmissions: number
  confidence: number
}

/**
 * Configuration for velocity checks
 */
interface VelocityCheckConfig {
  /** Time windows to check */
  timeWindows: TimeWindow[]
  /** New account threshold (days) */
  newAccountThresholdDays: number
  /** Multiplier for new account limits (stricter) */
  newAccountMultiplier: number
  /** Burst detection - max submissions in very short period */
  burstThreshold: {
    maxSubmissions: number
    durationMs: number
    confidence: number
  }
  /** Pattern detection settings */
  patternDetection: {
    /** Check for regular interval submissions */
    checkRegularIntervals: boolean
    /** Tolerance for interval matching (ms) */
    intervalTolerance: number
    /** Minimum submissions to detect pattern */
    minSubmissionsForPattern: number
  }
}

const DEFAULT_CONFIG: VelocityCheckConfig = {
  timeWindows: [
    {
      name: '1_minute',
      durationMs: 60 * 1000,
      maxSubmissions: 5,
      confidence: 80,
    },
    {
      name: '5_minutes',
      durationMs: 5 * 60 * 1000,
      maxSubmissions: 15,
      confidence: 70,
    },
    {
      name: '1_hour',
      durationMs: 60 * 60 * 1000,
      maxSubmissions: 30,
      confidence: 65,
    },
    {
      name: '24_hours',
      durationMs: 24 * 60 * 60 * 1000,
      maxSubmissions: 100,
      confidence: 55,
    },
    {
      name: '7_days',
      durationMs: 7 * 24 * 60 * 60 * 1000,
      maxSubmissions: 500,
      confidence: 45,
    },
  ],
  newAccountThresholdDays: 7,
  newAccountMultiplier: 0.5, // New accounts get 50% of normal limits
  burstThreshold: {
    maxSubmissions: 10,
    durationMs: 30 * 1000, // 30 seconds
    confidence: 85,
  },
  patternDetection: {
    checkRegularIntervals: true,
    intervalTolerance: 1000, // 1 second
    minSubmissionsForPattern: 5,
  },
}

/**
 * Velocity violation details
 */
interface VelocityViolation {
  windowName: string
  submissions: number
  limit: number
  percentageOver: number
  confidence: number
}

/**
 * Pattern detection result
 */
interface PatternResult {
  detected: boolean
  patternType?: 'regular_interval' | 'burst' | 'accelerating'
  description?: string
  confidence: number
}

/**
 * Velocity check rule for rate limiting and pattern detection
 */
export class VelocityCheckRule extends BaseFraudRule {
  readonly name = 'velocity_check'
  readonly description =
    'Tracks submission frequency and flags unusual submission patterns with per-user and global thresholds'
  readonly weight = 0.6
  readonly category: FraudRuleCategory = 'behavioral'
  readonly requiredContext: (keyof FraudRuleContext)[] = ['documentId', 'userId', 'userHistory']

  private config: VelocityCheckConfig

  constructor(config: Partial<VelocityCheckConfig> = {}) {
    super()
    this.config = { ...DEFAULT_CONFIG, ...config }
  }

  async execute(context: FraudRuleContext): Promise<FraudRuleResult> {
    const { userHistory, userId } = context

    if (!userHistory) {
      return this.createNonTriggeredResult('velocity_abuse')
    }

    const findings: string[] = []
    let maxConfidence = 0
    const evidence: Record<string, unknown> = {
      userId,
      totalSubmissions: userHistory.totalSubmissions,
    }

    // Determine if this is a new account
    const isNewAccount =
      userHistory.accountAgeDays !== undefined &&
      userHistory.accountAgeDays < this.config.newAccountThresholdDays

    // Check each time window
    const violations = this.checkTimeWindows(userHistory, isNewAccount)

    if (violations.length > 0) {
      for (const violation of violations) {
        findings.push(
          `Exceeded ${violation.windowName} limit: ${violation.submissions}/${violation.limit} (${violation.percentageOver.toFixed(0)}% over)`
        )
        maxConfidence = Math.max(maxConfidence, violation.confidence)
      }
      evidence.violations = violations
    }

    // Check for burst patterns
    const burstResult = this.checkBurstPattern(userHistory)
    if (burstResult.detected) {
      findings.push(burstResult.description!)
      maxConfidence = Math.max(maxConfidence, burstResult.confidence)
      evidence.burstDetected = true
    }

    // Check for automated patterns
    if (this.config.patternDetection.checkRegularIntervals) {
      const patternResult = this.detectAutomatedPatterns(userHistory)
      if (patternResult.detected) {
        findings.push(patternResult.description!)
        maxConfidence = Math.max(maxConfidence, patternResult.confidence)
        evidence.automatedPattern = patternResult.patternType
      }
    }

    // Check for suspicious acceleration
    const accelerationResult = this.checkAcceleration(userHistory)
    if (accelerationResult.detected) {
      findings.push(accelerationResult.description!)
      maxConfidence = Math.max(maxConfidence, accelerationResult.confidence)
      evidence.accelerationDetected = true
    }

    // Add new account flag to evidence
    if (isNewAccount) {
      evidence.isNewAccount = true
      evidence.accountAgeDays = userHistory.accountAgeDays
    }

    if (findings.length === 0) {
      return this.createNonTriggeredResult('velocity_abuse')
    }

    let severity: 'low' | 'medium' | 'high' | 'critical' = 'low'
    if (maxConfidence >= 85) severity = 'critical'
    else if (maxConfidence >= 70) severity = 'high'
    else if (maxConfidence >= 50) severity = 'medium'

    return this.createTriggeredResult('velocity_abuse', maxConfidence, {
      description: `Velocity violations detected: ${findings.join('; ')}`,
      detected: findings.join('; '),
      expected: 'Normal submission frequency within limits',
      evidence,
      severityRecommendation: severity,
      recommendManualReview: maxConfidence >= 70,
    })
  }

  /**
   * Check submissions against time windows
   */
  private checkTimeWindows(
    userHistory: UserSubmissionHistory,
    isNewAccount: boolean
  ): VelocityViolation[] {
    const violations: VelocityViolation[] = []

    for (const window of this.config.timeWindows) {
      // Get submission count for this window
      const submissions = this.getSubmissionsForWindow(userHistory, window.name)
      if (submissions === null) continue

      // Calculate limit (stricter for new accounts)
      let limit = window.maxSubmissions
      if (isNewAccount) {
        limit = Math.floor(limit * this.config.newAccountMultiplier)
      }

      if (submissions > limit) {
        const percentageOver = ((submissions - limit) / limit) * 100
        violations.push({
          windowName: window.name,
          submissions,
          limit,
          percentageOver,
          // Increase confidence based on how much over the limit
          confidence: Math.min(95, window.confidence + percentageOver / 10),
        })
      }
    }

    return violations
  }

  /**
   * Get submission count for a specific time window
   */
  private getSubmissionsForWindow(
    userHistory: UserSubmissionHistory,
    windowName: string
  ): number | null {
    switch (windowName) {
      case '1_minute':
      case '5_minutes':
        // These would need more granular data - approximate from hourly
        return userHistory.submissionsLastHour !== undefined
          ? Math.ceil(userHistory.submissionsLastHour / 12) // rough estimate
          : null
      case '1_hour':
        return userHistory.submissionsLastHour ?? null
      case '24_hours':
        return userHistory.submissionsLast24Hours ?? null
      case '7_days':
        return userHistory.submissionsLast7Days ?? null
      default:
        return null
    }
  }

  /**
   * Check for burst submission pattern
   */
  private checkBurstPattern(userHistory: UserSubmissionHistory): PatternResult {
    // Check if many submissions in the last hour suggests burst
    if (
      userHistory.submissionsLastHour !== undefined &&
      userHistory.submissionsLastHour >= this.config.burstThreshold.maxSubmissions
    ) {
      // Approximate burst detection - if hourly rate is very high
      // and significantly more than daily average
      if (userHistory.submissionsLast24Hours !== undefined) {
        const hourlyAverage = userHistory.submissionsLast24Hours / 24
        const currentRate = userHistory.submissionsLastHour

        if (currentRate > hourlyAverage * 5) {
          return {
            detected: true,
            patternType: 'burst',
            description: `Burst pattern detected: ${currentRate} submissions in last hour (avg: ${hourlyAverage.toFixed(1)}/hr)`,
            confidence: this.config.burstThreshold.confidence,
          }
        }
      }
    }

    return { detected: false, confidence: 0 }
  }

  /**
   * Detect automated submission patterns
   */
  private detectAutomatedPatterns(userHistory: UserSubmissionHistory): PatternResult {
    // This would ideally analyze actual timestamps, but we can detect
    // patterns from the aggregated data

    // Suspiciously consistent rates across time windows
    if (
      userHistory.submissionsLastHour !== undefined &&
      userHistory.submissionsLast24Hours !== undefined &&
      userHistory.submissionsLastHour > 0
    ) {
      const hourlyRate = userHistory.submissionsLastHour
      const expectedHourlyFromDaily = userHistory.submissionsLast24Hours / 24

      // If current hour is very close to average, might be automated
      // (humans are usually more variable)
      const variance = Math.abs(hourlyRate - expectedHourlyFromDaily) / expectedHourlyFromDaily

      if (variance < 0.1 && hourlyRate > 5) {
        return {
          detected: true,
          patternType: 'regular_interval',
          description: 'Suspiciously consistent submission rate detected',
          confidence: 55,
        }
      }
    }

    // Check for round number patterns (automated systems often submit at intervals)
    if (
      userHistory.totalSubmissions > 0 &&
      userHistory.totalSubmissions % 10 === 0 &&
      userHistory.submissionsLast24Hours !== undefined &&
      userHistory.submissionsLast24Hours % 10 === 0
    ) {
      // Multiple round numbers suggest automated batching
      return {
        detected: true,
        patternType: 'regular_interval',
        description: 'Submission counts suggest automated batching',
        confidence: 40,
      }
    }

    return { detected: false, confidence: 0 }
  }

  /**
   * Check for accelerating submission rate
   */
  private checkAcceleration(userHistory: UserSubmissionHistory): PatternResult {
    // Check if recent rate is much higher than historical rate
    if (
      userHistory.submissionsLast24Hours !== undefined &&
      userHistory.submissionsLast7Days !== undefined &&
      userHistory.submissionsLast24Hours > 0
    ) {
      const last24HRate = userHistory.submissionsLast24Hours
      const avgDailyRate = (userHistory.submissionsLast7Days - last24HRate) / 6

      if (avgDailyRate > 0 && last24HRate > avgDailyRate * 3) {
        return {
          detected: true,
          patternType: 'accelerating',
          description: `Submission rate accelerating: ${last24HRate}/day vs ${avgDailyRate.toFixed(1)}/day average`,
          confidence: 60,
        }
      }
    }

    // Check new account with high volume
    if (
      userHistory.accountAgeDays !== undefined &&
      userHistory.accountAgeDays < 3 &&
      userHistory.totalSubmissions > 50
    ) {
      return {
        detected: true,
        patternType: 'accelerating',
        description: `New account (${userHistory.accountAgeDays} days) with ${userHistory.totalSubmissions} submissions`,
        confidence: 65,
      }
    }

    return { detected: false, confidence: 0 }
  }
}
