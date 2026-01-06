/**
 * Velocity Tracking Service
 *
 * Tracks user submission rates and provides rate limiting capabilities:
 * - Track user submission rates
 * - Configurable time windows (1hr, 24hr, 7d)
 * - Alert thresholds
 * - In-memory tracking with optional persistence
 */

/**
 * Time window configuration
 */
interface TimeWindow {
  name: string
  durationMs: number
}

/**
 * Default time windows for tracking
 */
const DEFAULT_TIME_WINDOWS: TimeWindow[] = [
  { name: '1_minute', durationMs: 60 * 1000 },
  { name: '5_minutes', durationMs: 5 * 60 * 1000 },
  { name: '15_minutes', durationMs: 15 * 60 * 1000 },
  { name: '1_hour', durationMs: 60 * 60 * 1000 },
  { name: '24_hours', durationMs: 24 * 60 * 60 * 1000 },
  { name: '7_days', durationMs: 7 * 24 * 60 * 60 * 1000 },
]

/**
 * Alert threshold configuration
 */
interface AlertThreshold {
  windowName: string
  maxSubmissions: number
  alertLevel: 'info' | 'warning' | 'critical'
}

/**
 * Default alert thresholds
 */
const DEFAULT_ALERT_THRESHOLDS: AlertThreshold[] = [
  { windowName: '1_minute', maxSubmissions: 5, alertLevel: 'warning' },
  { windowName: '5_minutes', maxSubmissions: 15, alertLevel: 'warning' },
  { windowName: '1_hour', maxSubmissions: 30, alertLevel: 'warning' },
  { windowName: '24_hours', maxSubmissions: 100, alertLevel: 'info' },
  { windowName: '7_days', maxSubmissions: 500, alertLevel: 'info' },
]

/**
 * Configuration for velocity tracking
 */
interface VelocityTrackingConfig {
  /** Time windows to track */
  timeWindows: TimeWindow[]
  /** Alert thresholds */
  alertThresholds: AlertThreshold[]
  /** Maximum entries to keep per user */
  maxEntriesPerUser: number
  /** Enable automatic cleanup */
  enableAutoCleanup: boolean
  /** Cleanup interval (ms) */
  cleanupIntervalMs: number
  /** Track global (all users) velocity */
  trackGlobalVelocity: boolean
}

const DEFAULT_CONFIG: VelocityTrackingConfig = {
  timeWindows: DEFAULT_TIME_WINDOWS,
  alertThresholds: DEFAULT_ALERT_THRESHOLDS,
  maxEntriesPerUser: 1000,
  enableAutoCleanup: true,
  cleanupIntervalMs: 60 * 60 * 1000, // 1 hour
  trackGlobalVelocity: true,
}

/**
 * Submission entry
 */
interface SubmissionEntry {
  timestamp: Date
  documentId: string
  documentType?: string
  metadata?: Record<string, unknown>
}

/**
 * User velocity data
 */
interface UserVelocityData {
  userId: string
  submissions: SubmissionEntry[]
  firstSubmission?: Date
  lastSubmission?: Date
  totalSubmissions: number
}

/**
 * Velocity check result
 */
export interface VelocityCheckResult {
  userId: string
  isWithinLimits: boolean
  currentCounts: Record<string, number>
  violations: Array<{
    windowName: string
    count: number
    limit: number
    alertLevel: 'info' | 'warning' | 'critical'
  }>
  submissionRate: {
    perMinute: number
    perHour: number
    perDay: number
  }
}

/**
 * Velocity statistics
 */
export interface VelocityStats {
  totalUsers: number
  totalSubmissions: number
  activeUsersLast24h: number
  averageSubmissionsPerUser: number
  globalVelocity: Record<string, number>
}

/**
 * Alert event
 */
export interface VelocityAlert {
  userId: string
  windowName: string
  count: number
  limit: number
  alertLevel: 'info' | 'warning' | 'critical'
  timestamp: Date
}

/**
 * Alert listener type
 */
type AlertListener = (alert: VelocityAlert) => void

/**
 * Velocity Tracking Service
 */
export class VelocityTrackingService {
  private config: VelocityTrackingConfig
  private userVelocityData: Map<string, UserVelocityData> = new Map()
  private globalSubmissions: SubmissionEntry[] = []
  private alertListeners: AlertListener[] = []
  private cleanupTimer: ReturnType<typeof setInterval> | null = null

  constructor(config: Partial<VelocityTrackingConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config }

    if (this.config.enableAutoCleanup) {
      this.startAutoCleanup()
    }
  }

  /**
   * Record a new submission
   */
  recordSubmission(
    userId: string,
    documentId: string,
    documentType?: string,
    metadata?: Record<string, unknown>
  ): VelocityCheckResult {
    const entry: SubmissionEntry = {
      timestamp: new Date(),
      documentId,
      documentType,
      metadata,
    }

    // Get or create user data
    let userData = this.userVelocityData.get(userId)
    if (!userData) {
      userData = {
        userId,
        submissions: [],
        totalSubmissions: 0,
      }
      this.userVelocityData.set(userId, userData)
    }

    // Add submission
    userData.submissions.push(entry)
    userData.totalSubmissions++
    userData.lastSubmission = entry.timestamp

    if (!userData.firstSubmission) {
      userData.firstSubmission = entry.timestamp
    }

    // Trim old entries if needed
    if (userData.submissions.length > this.config.maxEntriesPerUser) {
      userData.submissions = userData.submissions.slice(-this.config.maxEntriesPerUser)
    }

    // Track global velocity
    if (this.config.trackGlobalVelocity) {
      this.globalSubmissions.push(entry)
    }

    // Check velocity and return result
    return this.checkVelocity(userId)
  }

  /**
   * Check velocity for a user
   */
  checkVelocity(userId: string): VelocityCheckResult {
    const userData = this.userVelocityData.get(userId)
    const now = new Date()

    const currentCounts: Record<string, number> = {}
    const violations: VelocityCheckResult['violations'] = []

    // Calculate counts for each time window
    for (const window of this.config.timeWindows) {
      const cutoff = new Date(now.getTime() - window.durationMs)
      const count = userData
        ? userData.submissions.filter((s) => s.timestamp >= cutoff).length
        : 0

      currentCounts[window.name] = count

      // Check against thresholds
      const threshold = this.config.alertThresholds.find(
        (t) => t.windowName === window.name
      )

      if (threshold && count > threshold.maxSubmissions) {
        violations.push({
          windowName: window.name,
          count,
          limit: threshold.maxSubmissions,
          alertLevel: threshold.alertLevel,
        })

        // Emit alert
        this.emitAlert({
          userId,
          windowName: window.name,
          count,
          limit: threshold.maxSubmissions,
          alertLevel: threshold.alertLevel,
          timestamp: now,
        })
      }
    }

    // Calculate submission rates
    const submissionRate = this.calculateSubmissionRate(userData)

    return {
      userId,
      isWithinLimits: violations.length === 0,
      currentCounts,
      violations,
      submissionRate,
    }
  }

  /**
   * Get submission count for a specific window
   */
  getSubmissionCount(userId: string, windowName: string): number {
    const userData = this.userVelocityData.get(userId)
    if (!userData) return 0

    const window = this.config.timeWindows.find((w) => w.name === windowName)
    if (!window) return 0

    const cutoff = new Date(Date.now() - window.durationMs)
    return userData.submissions.filter((s) => s.timestamp >= cutoff).length
  }

  /**
   * Get all submission counts for a user
   */
  getAllSubmissionCounts(userId: string): Record<string, number> {
    const counts: Record<string, number> = {}
    for (const window of this.config.timeWindows) {
      counts[window.name] = this.getSubmissionCount(userId, window.name)
    }
    return counts
  }

  /**
   * Get user submission history
   */
  getUserHistory(userId: string): {
    totalSubmissions: number
    submissionsLastHour: number
    submissionsLast24Hours: number
    submissionsLast7Days: number
    firstSubmissionDate?: Date
    lastSubmissionDate?: Date
    accountAgeDays?: number
  } | null {
    const userData = this.userVelocityData.get(userId)
    if (!userData) return null

    const now = new Date()
    const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000)
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000)
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)

    const submissionsLastHour = userData.submissions.filter(
      (s) => s.timestamp >= oneHourAgo
    ).length
    const submissionsLast24Hours = userData.submissions.filter(
      (s) => s.timestamp >= oneDayAgo
    ).length
    const submissionsLast7Days = userData.submissions.filter(
      (s) => s.timestamp >= sevenDaysAgo
    ).length

    const accountAgeDays = userData.firstSubmission
      ? Math.floor(
          (now.getTime() - userData.firstSubmission.getTime()) / (24 * 60 * 60 * 1000)
        )
      : undefined

    return {
      totalSubmissions: userData.totalSubmissions,
      submissionsLastHour,
      submissionsLast24Hours,
      submissionsLast7Days,
      firstSubmissionDate: userData.firstSubmission,
      lastSubmissionDate: userData.lastSubmission,
      accountAgeDays,
    }
  }

  /**
   * Get global velocity statistics
   */
  getGlobalStats(): VelocityStats {
    const now = new Date()
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000)

    let totalSubmissions = 0
    let activeUsersLast24h = 0

    for (const userData of this.userVelocityData.values()) {
      totalSubmissions += userData.totalSubmissions
      if (
        userData.lastSubmission &&
        userData.lastSubmission >= oneDayAgo
      ) {
        activeUsersLast24h++
      }
    }

    const totalUsers = this.userVelocityData.size
    const averageSubmissionsPerUser =
      totalUsers > 0 ? totalSubmissions / totalUsers : 0

    // Calculate global velocity
    const globalVelocity: Record<string, number> = {}
    for (const window of this.config.timeWindows) {
      const cutoff = new Date(now.getTime() - window.durationMs)
      globalVelocity[window.name] = this.globalSubmissions.filter(
        (s) => s.timestamp >= cutoff
      ).length
    }

    return {
      totalUsers,
      totalSubmissions,
      activeUsersLast24h,
      averageSubmissionsPerUser,
      globalVelocity,
    }
  }

  /**
   * Calculate submission rate for a user
   */
  private calculateSubmissionRate(userData?: UserVelocityData): {
    perMinute: number
    perHour: number
    perDay: number
  } {
    if (!userData || userData.submissions.length === 0) {
      return { perMinute: 0, perHour: 0, perDay: 0 }
    }

    const now = new Date()
    const oneMinuteAgo = new Date(now.getTime() - 60 * 1000)
    const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000)
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000)

    return {
      perMinute: userData.submissions.filter((s) => s.timestamp >= oneMinuteAgo).length,
      perHour: userData.submissions.filter((s) => s.timestamp >= oneHourAgo).length,
      perDay: userData.submissions.filter((s) => s.timestamp >= oneDayAgo).length,
    }
  }

  /**
   * Add an alert listener
   */
  onAlert(listener: AlertListener): () => void {
    this.alertListeners.push(listener)
    return () => {
      const index = this.alertListeners.indexOf(listener)
      if (index > -1) {
        this.alertListeners.splice(index, 1)
      }
    }
  }

  /**
   * Emit an alert
   */
  private emitAlert(alert: VelocityAlert): void {
    for (const listener of this.alertListeners) {
      try {
        listener(alert)
      } catch (error) {
        console.error('Error in velocity alert listener:', error)
      }
    }
  }

  /**
   * Start automatic cleanup
   */
  private startAutoCleanup(): void {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer)
    }

    this.cleanupTimer = setInterval(() => {
      this.cleanup()
    }, this.config.cleanupIntervalMs)
  }

  /**
   * Perform cleanup of old entries
   */
  cleanup(): void {
    const maxAge = Math.max(...this.config.timeWindows.map((w) => w.durationMs))
    const cutoff = new Date(Date.now() - maxAge)

    // Clean up user data
    for (const userData of this.userVelocityData.values()) {
      userData.submissions = userData.submissions.filter(
        (s) => s.timestamp >= cutoff
      )
    }

    // Clean up global submissions
    if (this.config.trackGlobalVelocity) {
      this.globalSubmissions = this.globalSubmissions.filter(
        (s) => s.timestamp >= cutoff
      )
    }

    // Remove users with no recent submissions
    for (const [userId, userData] of this.userVelocityData.entries()) {
      if (userData.submissions.length === 0) {
        this.userVelocityData.delete(userId)
      }
    }
  }

  /**
   * Reset tracking data for a user
   */
  resetUser(userId: string): void {
    this.userVelocityData.delete(userId)
  }

  /**
   * Reset all tracking data
   */
  resetAll(): void {
    this.userVelocityData.clear()
    this.globalSubmissions = []
  }

  /**
   * Update alert thresholds
   */
  updateThresholds(thresholds: AlertThreshold[]): void {
    this.config.alertThresholds = thresholds
  }

  /**
   * Dispose of the service
   */
  dispose(): void {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer)
      this.cleanupTimer = null
    }
    this.alertListeners = []
    this.resetAll()
  }
}

/**
 * Singleton instance
 */
let instance: VelocityTrackingService | null = null

/**
 * Get the default velocity tracking service instance
 */
export function getVelocityTrackingService(): VelocityTrackingService {
  if (!instance) {
    instance = new VelocityTrackingService()
  }
  return instance
}

/**
 * Reset the singleton (mainly for testing)
 */
export function resetVelocityTrackingService(): void {
  if (instance) {
    instance.dispose()
  }
  instance = null
}
