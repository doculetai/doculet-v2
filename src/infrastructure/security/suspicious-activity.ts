/**
 * Suspicious Activity Detector
 *
 * Detects anomalous behavior patterns that may indicate:
 * - Account takeover attempts
 * - Credential stuffing
 * - Impossible travel
 * - Device switching attacks
 */

import { getKVClient, type IKVClient } from '../cache/vercel-kv'
import { CacheKeys, CacheTTL } from '../cache/cache-keys'

/**
 * Login context for analysis
 */
export interface LoginContext {
  readonly userId: string
  readonly email: string
  readonly ip: string
  readonly userAgent: string
  readonly deviceFingerprint?: string
  readonly timestamp?: Date
}

/**
 * Suspicious activity check result
 */
export interface SuspiciousActivityResult {
  readonly suspicious: boolean
  readonly riskLevel: 'low' | 'medium' | 'high' | 'critical'
  readonly reasons: string[]
  readonly requiresMfa: boolean
  readonly shouldNotify: boolean
  readonly shouldBlock: boolean
}

/**
 * Device trust info
 */
interface DeviceTrustInfo {
  readonly fingerprint: string
  readonly firstSeen: string
  readonly lastSeen: string
  readonly loginCount: number
  readonly trusted: boolean
}

/**
 * Login history entry
 */
interface LoginHistoryEntry {
  readonly ip: string
  readonly userAgent: string
  readonly fingerprint?: string
  readonly timestamp: string
  readonly success: boolean
  readonly country?: string
  readonly city?: string
}

/**
 * Suspicious activity detector interface
 */
export interface ISuspiciousActivityDetector {
  checkLogin(context: LoginContext): Promise<SuspiciousActivityResult>
  recordLoginAttempt(context: LoginContext, success: boolean): Promise<void>
  markDeviceTrusted(userId: string, fingerprint: string): Promise<void>
  getLoginHistory(userId: string, limit?: number): Promise<LoginHistoryEntry[]>
}

/**
 * Suspicious activity detector implementation
 */
export class SuspiciousActivityDetector implements ISuspiciousActivityDetector {
  private readonly kv: IKVClient

  constructor(kv?: IKVClient) {
    this.kv = kv ?? getKVClient()
  }

  /**
   * Check if a login attempt is suspicious
   */
  async checkLogin(context: LoginContext): Promise<SuspiciousActivityResult> {
    const reasons: string[] = []
    let riskLevel: 'low' | 'medium' | 'high' | 'critical' = 'low'

    // Check for failed login attempts
    const failedAttempts = await this.getFailedLoginCount(context.ip)
    if (failedAttempts >= 10) {
      reasons.push('Excessive failed login attempts from this IP')
      riskLevel = this.elevateRisk(riskLevel, 'critical')
    } else if (failedAttempts >= 5) {
      reasons.push('Multiple failed login attempts from this IP')
      riskLevel = this.elevateRisk(riskLevel, 'high')
    }

    // Check if this is a new device
    if (context.deviceFingerprint) {
      const isKnownDevice = await this.isKnownDevice(context.userId, context.deviceFingerprint)
      if (!isKnownDevice) {
        reasons.push('Login from new device')
        riskLevel = this.elevateRisk(riskLevel, 'medium')
      }
    }

    // Check for suspicious IP
    const isSuspiciousIp = await this.isSuspiciousIp(context.ip)
    if (isSuspiciousIp) {
      reasons.push('Login from suspicious IP address')
      riskLevel = this.elevateRisk(riskLevel, 'high')
    }

    // Check for impossible travel
    const impossibleTravel = await this.checkImpossibleTravel(context)
    if (impossibleTravel) {
      reasons.push('Impossible travel detected - login from distant location')
      riskLevel = this.elevateRisk(riskLevel, 'critical')
    }

    // Check for rapid device switching
    const rapidDeviceSwitch = await this.checkRapidDeviceSwitch(context.userId)
    if (rapidDeviceSwitch) {
      reasons.push('Rapid switching between multiple devices')
      riskLevel = this.elevateRisk(riskLevel, 'high')
    }

    // Determine actions based on risk level
    return {
      suspicious: riskLevel !== 'low',
      riskLevel,
      reasons,
      requiresMfa: riskLevel === 'high' || riskLevel === 'critical',
      shouldNotify: riskLevel === 'medium' || riskLevel === 'high' || riskLevel === 'critical',
      shouldBlock: riskLevel === 'critical',
    }
  }

  /**
   * Record a login attempt
   */
  async recordLoginAttempt(context: LoginContext, success: boolean): Promise<void> {
    const timestamp = (context.timestamp ?? new Date()).toISOString()

    // Record in login history
    const historyKey = `login-history:${context.userId}`
    const entry: LoginHistoryEntry = {
      ip: context.ip,
      userAgent: context.userAgent,
      fingerprint: context.deviceFingerprint,
      timestamp,
      success,
    }

    await this.kv.zadd(historyKey, Date.now(), JSON.stringify(entry))
    await this.kv.expire(historyKey, CacheTTL.loginAttempts)

    // Keep only last 100 entries
    const count = await this.kv.zcard(historyKey)
    if (count > 100) {
      await this.kv.zremrangebyscore(historyKey, 0, Date.now() - 100 * 24 * 60 * 60 * 1000)
    }

    // Track failed attempts by IP
    if (!success) {
      const failedKey = CacheKeys.loginAttempts(context.ip)
      await this.kv.incr(failedKey)
      await this.kv.expire(failedKey, CacheTTL.loginAttempts)
    }

    // Update device info if successful
    if (success && context.deviceFingerprint) {
      await this.updateDeviceInfo(context.userId, context.deviceFingerprint)
    }
  }

  /**
   * Mark a device as trusted
   */
  async markDeviceTrusted(userId: string, fingerprint: string): Promise<void> {
    const key = CacheKeys.deviceTrust(userId, fingerprint)
    const info = await this.kv.get<DeviceTrustInfo>(key)

    if (info) {
      await this.kv.set(
        key,
        { ...info, trusted: true },
        CacheTTL.deviceTrust
      )
    } else {
      const newInfo: DeviceTrustInfo = {
        fingerprint,
        firstSeen: new Date().toISOString(),
        lastSeen: new Date().toISOString(),
        loginCount: 1,
        trusted: true,
      }
      await this.kv.set(key, newInfo, CacheTTL.deviceTrust)
    }
  }

  /**
   * Get login history for a user
   */
  async getLoginHistory(userId: string, limit: number = 20): Promise<LoginHistoryEntry[]> {
    const key = `login-history:${userId}`
    const entries = await this.kv.zrange(key, -limit, -1)

    return entries
      .map((entry) => {
        try {
          return JSON.parse(entry) as LoginHistoryEntry
        } catch {
          return null
        }
      })
      .filter((entry): entry is LoginHistoryEntry => entry !== null)
      .reverse()
  }

  /**
   * Get failed login count for an IP
   */
  private async getFailedLoginCount(ip: string): Promise<number> {
    const key = CacheKeys.loginAttempts(ip)
    const count = await this.kv.get<number>(key)
    return count ?? 0
  }

  /**
   * Check if a device is known for a user
   */
  private async isKnownDevice(userId: string, fingerprint: string): Promise<boolean> {
    const key = CacheKeys.deviceTrust(userId, fingerprint)
    const info = await this.kv.get<DeviceTrustInfo>(key)
    return info !== null
  }

  /**
   * Check if an IP is marked as suspicious
   */
  private async isSuspiciousIp(ip: string): Promise<boolean> {
    const key = CacheKeys.suspiciousIp(ip)
    return await this.kv.exists(key)
  }

  /**
   * Check for impossible travel (login from distant location in short time)
   */
  private async checkImpossibleTravel(context: LoginContext): Promise<boolean> {
    const history = await this.getLoginHistory(context.userId, 5)

    if (history.length === 0) return false

    const lastLogin = history[0]
    if (!lastLogin) return false

    const timeDiff = Date.now() - new Date(lastLogin.timestamp).getTime()
    const hoursDiff = timeDiff / (1000 * 60 * 60)

    // If last login was within 2 hours and IP is very different, could be suspicious
    // Note: This is a simplified check. Real implementation would use IP geolocation
    if (hoursDiff < 2 && lastLogin.ip !== context.ip) {
      // Check if IPs are in completely different ranges
      const lastIpParts = lastLogin.ip.split('.')
      const currentIpParts = context.ip.split('.')

      // Very basic check - if first octet is different, flag as potentially suspicious
      if (lastIpParts[0] !== currentIpParts[0]) {
        return true
      }
    }

    return false
  }

  /**
   * Check for rapid device switching
   */
  private async checkRapidDeviceSwitch(userId: string): Promise<boolean> {
    const history = await this.getLoginHistory(userId, 10)

    if (history.length < 5) return false

    // Count unique fingerprints in last 10 logins
    const recentHistory = history.slice(0, 10)
    const uniqueFingerprints = new Set(
      recentHistory
        .filter((h) => h.fingerprint)
        .map((h) => h.fingerprint)
    )

    // If 4+ unique devices in last 10 logins, flag as suspicious
    return uniqueFingerprints.size >= 4
  }

  /**
   * Update device info on successful login
   */
  private async updateDeviceInfo(userId: string, fingerprint: string): Promise<void> {
    const key = CacheKeys.deviceTrust(userId, fingerprint)
    const info = await this.kv.get<DeviceTrustInfo>(key)

    if (info) {
      await this.kv.set(
        key,
        {
          ...info,
          lastSeen: new Date().toISOString(),
          loginCount: info.loginCount + 1,
        },
        CacheTTL.deviceTrust
      )
    } else {
      const newInfo: DeviceTrustInfo = {
        fingerprint,
        firstSeen: new Date().toISOString(),
        lastSeen: new Date().toISOString(),
        loginCount: 1,
        trusted: false,
      }
      await this.kv.set(key, newInfo, CacheTTL.deviceTrust)
    }
  }

  /**
   * Elevate risk level if the new level is higher
   */
  private elevateRisk(
    current: 'low' | 'medium' | 'high' | 'critical',
    newLevel: 'low' | 'medium' | 'high' | 'critical'
  ): 'low' | 'medium' | 'high' | 'critical' {
    const levels = { low: 0, medium: 1, high: 2, critical: 3 }
    return levels[newLevel] > levels[current] ? newLevel : current
  }
}

/**
 * Singleton suspicious activity detector instance
 */
let detector: SuspiciousActivityDetector | null = null

/**
 * Get or create suspicious activity detector instance
 */
export function getSuspiciousActivityDetector(): SuspiciousActivityDetector {
  if (!detector) {
    detector = new SuspiciousActivityDetector()
  }
  return detector
}

/**
 * Create a new suspicious activity detector instance
 */
export function createSuspiciousActivityDetector(kv?: IKVClient): SuspiciousActivityDetector {
  return new SuspiciousActivityDetector(kv)
}
