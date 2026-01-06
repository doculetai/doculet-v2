/**
 * IP Service
 *
 * Provides IP address utilities including:
 * - Geolocation (city, country)
 * - VPN/proxy detection
 * - IP reputation checking
 */

import { Result } from '@/domain/shared/types'
import { DomainError } from '@/domain/shared/types/result'

/**
 * IP service error
 */
export class IpServiceError extends DomainError {
  readonly code = 'IP_SERVICE_ERROR'

  constructor(message: string) {
    super(message)
    this.name = 'IpServiceError'
  }
}

/**
 * IP geolocation data
 */
export interface IpGeolocation {
  readonly ip: string
  readonly country: string
  readonly countryCode: string
  readonly region: string
  readonly city: string
  readonly latitude: number
  readonly longitude: number
  readonly timezone: string
  readonly isp: string
  readonly org: string
}

/**
 * IP security info
 */
export interface IpSecurityInfo {
  readonly ip: string
  readonly isVpn: boolean
  readonly isProxy: boolean
  readonly isTor: boolean
  readonly isHosting: boolean
  readonly isMobile: boolean
  readonly threatLevel: 'none' | 'low' | 'medium' | 'high'
}

/**
 * IP service interface
 */
export interface IIpService {
  getGeolocation(ip: string): Promise<Result<IpGeolocation, IpServiceError>>
  getSecurityInfo(ip: string): Promise<Result<IpSecurityInfo, IpServiceError>>
  isValidIp(ip: string): boolean
  normalizeIp(ip: string): string
  getClientIp(headers: Headers): string | null
}

/**
 * IP service implementation
 */
export class IpService implements IIpService {
  private readonly ipApiUrl: string
  private readonly vpnApiUrl: string
  private readonly apiKey: string | undefined

  constructor(apiKey?: string) {
    this.ipApiUrl = 'http://ip-api.com/json'
    this.vpnApiUrl = 'https://ipqualityscore.com/api/json/ip'
    this.apiKey = apiKey ?? process.env.IP_QUALITY_SCORE_API_KEY
  }

  /**
   * Get geolocation for an IP address
   */
  async getGeolocation(ip: string): Promise<Result<IpGeolocation, IpServiceError>> {
    try {
      const normalizedIp = this.normalizeIp(ip)

      if (!this.isValidIp(normalizedIp)) {
        return Result.fail(new IpServiceError(`Invalid IP address: ${ip}`))
      }

      // Skip geolocation for private/localhost IPs
      if (this.isPrivateIp(normalizedIp)) {
        return Result.ok({
          ip: normalizedIp,
          country: 'Local',
          countryCode: 'LO',
          region: 'Local',
          city: 'Localhost',
          latitude: 0,
          longitude: 0,
          timezone: 'UTC',
          isp: 'Local Network',
          org: 'Local Network',
        })
      }

      // Use ip-api.com for basic geolocation (free tier)
      const response = await fetch(
        `${this.ipApiUrl}/${normalizedIp}?fields=status,country,countryCode,regionName,city,lat,lon,timezone,isp,org`,
        { signal: AbortSignal.timeout(5000) }
      )

      if (!response.ok) {
        return Result.fail(new IpServiceError('Failed to fetch geolocation data'))
      }

      const data = await response.json()

      if (data.status === 'fail') {
        return Result.fail(new IpServiceError(data.message || 'Geolocation lookup failed'))
      }

      return Result.ok({
        ip: normalizedIp,
        country: data.country || 'Unknown',
        countryCode: data.countryCode || 'XX',
        region: data.regionName || 'Unknown',
        city: data.city || 'Unknown',
        latitude: data.lat || 0,
        longitude: data.lon || 0,
        timezone: data.timezone || 'UTC',
        isp: data.isp || 'Unknown',
        org: data.org || 'Unknown',
      })
    } catch (error) {
      console.error('[IpService] getGeolocation error:', error)
      return Result.fail(
        new IpServiceError(
          error instanceof Error ? error.message : 'Failed to get geolocation'
        )
      )
    }
  }

  /**
   * Get security info for an IP (VPN/proxy detection)
   */
  async getSecurityInfo(ip: string): Promise<Result<IpSecurityInfo, IpServiceError>> {
    const normalizedIp = this.normalizeIp(ip)

    if (!this.isValidIp(normalizedIp)) {
      return Result.fail(new IpServiceError(`Invalid IP address: ${ip}`))
    }

    // For private IPs, return safe defaults
    if (this.isPrivateIp(normalizedIp)) {
      return Result.ok({
        ip: normalizedIp,
        isVpn: false,
        isProxy: false,
        isTor: false,
        isHosting: false,
        isMobile: false,
        threatLevel: 'none',
      })
    }

    // If no API key, return unknown status
    if (!this.apiKey) {
      return Result.ok({
        ip: normalizedIp,
        isVpn: false,
        isProxy: false,
        isTor: false,
        isHosting: false,
        isMobile: false,
        threatLevel: 'none',
      })
    }

    try {
      const response = await fetch(
        `${this.vpnApiUrl}/${this.apiKey}/${normalizedIp}?strictness=1`,
        { signal: AbortSignal.timeout(5000) }
      )

      if (!response.ok) {
        return Result.fail(new IpServiceError('Failed to fetch security info'))
      }

      const data = await response.json()

      if (!data.success) {
        return Result.fail(new IpServiceError(data.message || 'Security check failed'))
      }

      // Determine threat level based on fraud score
      let threatLevel: 'none' | 'low' | 'medium' | 'high' = 'none'
      if (data.fraud_score >= 85) {
        threatLevel = 'high'
      } else if (data.fraud_score >= 50) {
        threatLevel = 'medium'
      } else if (data.fraud_score >= 25) {
        threatLevel = 'low'
      }

      return Result.ok({
        ip: normalizedIp,
        isVpn: data.vpn || false,
        isProxy: data.proxy || false,
        isTor: data.tor || false,
        isHosting: data.is_crawler || data.host === 'true',
        isMobile: data.mobile || false,
        threatLevel,
      })
    } catch (error) {
      console.error('[IpService] getSecurityInfo error:', error)
      // Return safe defaults on error
      return Result.ok({
        ip: normalizedIp,
        isVpn: false,
        isProxy: false,
        isTor: false,
        isHosting: false,
        isMobile: false,
        threatLevel: 'none',
      })
    }
  }

  /**
   * Validate IP address format
   */
  isValidIp(ip: string): boolean {
    // IPv4
    const ipv4Regex = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/

    // IPv6 (simplified)
    const ipv6Regex = /^([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}$|^::1$|^([0-9a-fA-F]{1,4}:)*:([0-9a-fA-F]{1,4}:)*[0-9a-fA-F]{1,4}$/

    return ipv4Regex.test(ip) || ipv6Regex.test(ip)
  }

  /**
   * Normalize IP address
   */
  normalizeIp(ip: string): string {
    if (!ip) return ''

    // Handle IPv6-mapped IPv4
    if (ip.startsWith('::ffff:')) {
      return ip.substring(7)
    }

    return ip.trim().toLowerCase()
  }

  /**
   * Extract client IP from request headers
   */
  getClientIp(headers: Headers): string | null {
    // Check various headers in order of preference
    const headerNames = [
      'cf-connecting-ip', // Cloudflare
      'x-real-ip', // Nginx
      'x-forwarded-for', // Standard proxy header
      'x-client-ip',
      'x-cluster-client-ip',
    ]

    for (const header of headerNames) {
      const value = headers.get(header)
      if (value) {
        // X-Forwarded-For can contain multiple IPs
        const ip = value.split(',')[0]?.trim()
        if (ip && this.isValidIp(this.normalizeIp(ip))) {
          return this.normalizeIp(ip)
        }
      }
    }

    return null
  }

  /**
   * Check if IP is private/local
   */
  private isPrivateIp(ip: string): boolean {
    const privateRanges = [
      /^127\./,
      /^10\./,
      /^172\.(1[6-9]|2[0-9]|3[0-1])\./,
      /^192\.168\./,
      /^::1$/,
      /^fc00:/,
      /^fe80:/,
    ]

    return privateRanges.some((range) => range.test(ip))
  }
}

/**
 * Singleton IP service instance
 */
let ipService: IpService | null = null

/**
 * Get or create IP service instance
 */
export function getIpService(): IpService {
  if (!ipService) {
    ipService = new IpService()
  }
  return ipService
}

/**
 * Create a new IP service instance
 */
export function createIpService(apiKey?: string): IpService {
  return new IpService(apiKey)
}

/**
 * Calculate distance between two coordinates in kilometers
 */
export function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371 // Earth's radius in km
  const dLat = toRadians(lat2 - lat1)
  const dLon = toRadians(lon2 - lon1)

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2)

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))

  return R * c
}

function toRadians(degrees: number): number {
  return degrees * (Math.PI / 180)
}

/**
 * Check for impossible travel based on distance and time
 */
export function isImpossibleTravel(
  location1: { lat: number; lon: number; timestamp: Date },
  location2: { lat: number; lon: number; timestamp: Date }
): boolean {
  const distance = calculateDistance(
    location1.lat,
    location1.lon,
    location2.lat,
    location2.lon
  )

  const timeDiff = Math.abs(
    location2.timestamp.getTime() - location1.timestamp.getTime()
  )
  const hoursDiff = timeDiff / (1000 * 60 * 60)

  // Assume max reasonable travel speed of 900 km/h (faster than commercial flights)
  const maxPossibleDistance = hoursDiff * 900

  return distance > maxPossibleDistance
}
