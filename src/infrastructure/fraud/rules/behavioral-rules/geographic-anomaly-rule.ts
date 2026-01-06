/**
 * Geographic Anomaly Rule
 *
 * Detects location-based anomalies:
 * - Flags unusual geographic patterns
 * - Checks IP consistency
 * - Validates timezone alignment
 * - Detects VPN/proxy usage
 * - Impossible travel detection
 */

import {
  BaseFraudRule,
  type FraudRuleContext,
  type FraudRuleResult,
  type FraudRuleCategory,
  type GeographicContext,
} from '../rule-interface'

/**
 * Known high-risk countries for document fraud
 */
const HIGH_RISK_COUNTRIES = [
  // This is a placeholder - actual list would be based on fraud data
  // and should be regularly updated
] as const

/**
 * Country-timezone mapping for validation
 */
const COUNTRY_TIMEZONES: Record<string, string[]> = {
  NG: ['Africa/Lagos'],
  GB: ['Europe/London'],
  US: [
    'America/New_York',
    'America/Chicago',
    'America/Denver',
    'America/Los_Angeles',
    'America/Anchorage',
    'Pacific/Honolulu',
  ],
  // Add more as needed
}

/**
 * Configuration for geographic anomaly detection
 */
interface GeographicAnomalyConfig {
  /** Check for VPN/proxy usage */
  checkVpnProxy: boolean
  /** Confidence for VPN/proxy detection */
  vpnProxyConfidence: number
  /** Check for country mismatch */
  checkCountryMismatch: boolean
  /** Confidence for country mismatch */
  countryMismatchConfidence: number
  /** Check for timezone mismatch */
  checkTimezoneMismatch: boolean
  /** Confidence for timezone mismatch */
  timezoneMismatchConfidence: number
  /** Check for impossible travel */
  checkImpossibleTravel: boolean
  /** Maximum travel speed (km/h) before flagging */
  maxTravelSpeedKmh: number
  /** Confidence for impossible travel */
  impossibleTravelConfidence: number
  /** Check for location consistency */
  checkLocationConsistency: boolean
  /** Minimum submissions to check consistency */
  minSubmissionsForConsistency: number
}

const DEFAULT_CONFIG: GeographicAnomalyConfig = {
  checkVpnProxy: true,
  vpnProxyConfidence: 50,
  checkCountryMismatch: true,
  countryMismatchConfidence: 60,
  checkTimezoneMismatch: true,
  timezoneMismatchConfidence: 45,
  checkImpossibleTravel: true,
  maxTravelSpeedKmh: 1000, // Roughly max commercial flight speed
  impossibleTravelConfidence: 85,
  checkLocationConsistency: true,
  minSubmissionsForConsistency: 3,
}

/**
 * Geographic anomaly detection rule
 */
export class GeographicAnomalyRule extends BaseFraudRule {
  readonly name = 'geographic_anomaly'
  readonly description =
    'Detects geographic anomalies including VPN usage, location mismatches, and impossible travel'
  readonly weight = 0.4
  readonly category: FraudRuleCategory = 'behavioral'
  readonly requiredContext: (keyof FraudRuleContext)[] = ['documentId', 'userId']

  private config: GeographicAnomalyConfig

  constructor(config: Partial<GeographicAnomalyConfig> = {}) {
    super()
    this.config = { ...DEFAULT_CONFIG, ...config }
  }

  override canExecute(context: FraudRuleContext): boolean {
    // This rule can run with minimal context but needs geographic data to be useful
    return (
      context.documentId !== undefined &&
      context.userId !== undefined &&
      context.geoContext !== undefined
    )
  }

  async execute(context: FraudRuleContext): Promise<FraudRuleResult> {
    const { geoContext, documentType, userId } = context

    if (!geoContext) {
      return this.createNonTriggeredResult('ip_anomaly')
    }

    const findings: string[] = []
    let maxConfidence = 0
    const evidence: Record<string, unknown> = {
      userId,
      currentLocation: {
        country: geoContext.country,
        region: geoContext.region,
        city: geoContext.city,
      },
    }

    // Check for VPN/proxy usage
    if (this.config.checkVpnProxy && geoContext.isVpnOrProxy) {
      const vpnResult = this.analyzeVpnUsage(geoContext, documentType)
      if (vpnResult.suspicious) {
        findings.push(vpnResult.description)
        maxConfidence = Math.max(maxConfidence, vpnResult.confidence)
        evidence.vpnProxy = true
      }
    }

    // Check for country mismatch with expected country
    if (this.config.checkCountryMismatch && geoContext.expectedCountry) {
      const countryResult = this.checkCountryMismatch(geoContext)
      if (countryResult.suspicious) {
        findings.push(countryResult.description)
        maxConfidence = Math.max(maxConfidence, countryResult.confidence)
        evidence.countryMismatch = {
          expected: geoContext.expectedCountry,
          actual: geoContext.country,
        }
      }
    }

    // Check for timezone mismatch
    if (this.config.checkTimezoneMismatch && geoContext.timezone && geoContext.country) {
      const timezoneResult = this.checkTimezoneMismatch(geoContext)
      if (timezoneResult.suspicious) {
        findings.push(timezoneResult.description)
        maxConfidence = Math.max(maxConfidence, timezoneResult.confidence)
        evidence.timezoneMismatch = {
          clientTimezone: geoContext.timezone,
          expectedTimezones: geoContext.expectedTimezone,
          country: geoContext.country,
        }
      }
    }

    // Check location consistency with previous submissions
    if (this.config.checkLocationConsistency && geoContext.previousCountries) {
      const consistencyResult = this.checkLocationConsistency(geoContext)
      if (consistencyResult.suspicious) {
        findings.push(consistencyResult.description)
        maxConfidence = Math.max(maxConfidence, consistencyResult.confidence)
        evidence.locationInconsistency = {
          previousCountries: geoContext.previousCountries,
          currentCountry: geoContext.country,
        }
      }
    }

    // Check for rapid location changes (impossible travel)
    if (this.config.checkImpossibleTravel && geoContext.previousCountries) {
      const travelResult = this.checkImpossibleTravel(geoContext)
      if (travelResult.suspicious) {
        findings.push(travelResult.description)
        maxConfidence = Math.max(maxConfidence, travelResult.confidence)
        evidence.impossibleTravel = true
      }
    }

    // Check for high-risk country
    if (geoContext.country && HIGH_RISK_COUNTRIES.includes(geoContext.country as typeof HIGH_RISK_COUNTRIES[number])) {
      findings.push(`Submission from high-risk region: ${geoContext.country}`)
      maxConfidence = Math.max(maxConfidence, 35)
      evidence.highRiskCountry = geoContext.country
    }

    // Check IP consistency
    if (geoContext.previousIpAddresses && geoContext.ipAddress) {
      const ipResult = this.checkIpConsistency(geoContext)
      if (ipResult.suspicious) {
        findings.push(ipResult.description)
        maxConfidence = Math.max(maxConfidence, ipResult.confidence)
        evidence.ipInconsistency = {
          currentIp: this.maskIp(geoContext.ipAddress),
          uniquePreviousCount: ipResult.uniqueCount,
        }
      }
    }

    if (findings.length === 0) {
      return this.createNonTriggeredResult('ip_anomaly')
    }

    let severity: 'low' | 'medium' | 'high' | 'critical' = 'low'
    if (maxConfidence >= 80) severity = 'critical'
    else if (maxConfidence >= 60) severity = 'high'
    else if (maxConfidence >= 40) severity = 'medium'

    return this.createTriggeredResult('ip_anomaly', maxConfidence, {
      description: `Geographic anomalies detected: ${findings.join('; ')}`,
      detected: findings.join('; '),
      expected: 'Consistent geographic location patterns',
      evidence,
      severityRecommendation: severity,
      recommendManualReview: maxConfidence >= 60,
    })
  }

  /**
   * Analyze VPN/proxy usage
   */
  private analyzeVpnUsage(
    _geoContext: GeographicContext,
    documentType?: string
  ): {
    suspicious: boolean
    confidence: number
    description: string
  } {
    // VPN usage is more suspicious for certain document types
    const sensitiveDocTypes = ['id_document', 'bank_statement', 'payslip']
    const isSensitive = documentType && sensitiveDocTypes.includes(documentType)

    const confidence = isSensitive
      ? this.config.vpnProxyConfidence + 15
      : this.config.vpnProxyConfidence

    return {
      suspicious: true,
      confidence,
      description: isSensitive
        ? `VPN/Proxy detected for sensitive document type (${documentType})`
        : 'VPN/Proxy detected',
    }
  }

  /**
   * Check for country mismatch
   */
  private checkCountryMismatch(geoContext: GeographicContext): {
    suspicious: boolean
    confidence: number
    description: string
  } {
    if (!geoContext.expectedCountry || !geoContext.country) {
      return { suspicious: false, confidence: 0, description: '' }
    }

    if (geoContext.country !== geoContext.expectedCountry) {
      return {
        suspicious: true,
        confidence: this.config.countryMismatchConfidence,
        description: `Country mismatch: expected ${geoContext.expectedCountry}, got ${geoContext.country}`,
      }
    }

    return { suspicious: false, confidence: 0, description: '' }
  }

  /**
   * Check for timezone mismatch
   */
  private checkTimezoneMismatch(geoContext: GeographicContext): {
    suspicious: boolean
    confidence: number
    description: string
  } {
    if (!geoContext.timezone || !geoContext.country) {
      return { suspicious: false, confidence: 0, description: '' }
    }

    const expectedTimezones = COUNTRY_TIMEZONES[geoContext.country]
    if (!expectedTimezones) {
      return { suspicious: false, confidence: 0, description: '' }
    }

    if (!expectedTimezones.includes(geoContext.timezone)) {
      return {
        suspicious: true,
        confidence: this.config.timezoneMismatchConfidence,
        description: `Timezone ${geoContext.timezone} doesn't match country ${geoContext.country}`,
      }
    }

    return { suspicious: false, confidence: 0, description: '' }
  }

  /**
   * Check location consistency with previous submissions
   */
  private checkLocationConsistency(geoContext: GeographicContext): {
    suspicious: boolean
    confidence: number
    description: string
  } {
    if (
      !geoContext.previousCountries ||
      geoContext.previousCountries.length < this.config.minSubmissionsForConsistency
    ) {
      return { suspicious: false, confidence: 0, description: '' }
    }

    // Count occurrences of each country
    const countryCounts = new Map<string, number>()
    for (const country of geoContext.previousCountries) {
      countryCounts.set(country, (countryCounts.get(country) || 0) + 1)
    }

    // Find dominant country
    let dominantCountry = ''
    let maxCount = 0
    countryCounts.forEach((count, country) => {
      if (count > maxCount) {
        dominantCountry = country
        maxCount = count
      }
    })

    const dominanceRatio = maxCount / geoContext.previousCountries.length

    // If current country differs from dominant and dominant is >80%
    if (
      geoContext.country !== dominantCountry &&
      dominanceRatio > 0.8
    ) {
      return {
        suspicious: true,
        confidence: 55,
        description: `Unusual location: ${geoContext.country} (usually ${dominantCountry}, ${(dominanceRatio * 100).toFixed(0)}%)`,
      }
    }

    return { suspicious: false, confidence: 0, description: '' }
  }

  /**
   * Check for impossible travel patterns
   * This is a simplified check - in production, you'd use actual timestamps and coordinates
   */
  private checkImpossibleTravel(geoContext: GeographicContext): {
    suspicious: boolean
    confidence: number
    description: string
  } {
    // This is a simplified check
    // In production, you would:
    // 1. Store submission timestamps with locations
    // 2. Calculate actual distances between locations
    // 3. Check if travel speed exceeds max possible

    if (
      !geoContext.previousCountries ||
      geoContext.previousCountries.length === 0 ||
      !geoContext.country
    ) {
      return { suspicious: false, confidence: 0, description: '' }
    }

    // For now, just flag if submitting from different continent in same session
    // (would need more data for proper impossible travel detection)
    const previousCountry = geoContext.previousCountries[geoContext.previousCountries.length - 1]

    if (previousCountry && this.isDifferentContinent(previousCountry, geoContext.country)) {
      return {
        suspicious: true,
        confidence: this.config.impossibleTravelConfidence,
        description: `Rapid location change detected: ${previousCountry} to ${geoContext.country}`,
      }
    }

    return { suspicious: false, confidence: 0, description: '' }
  }

  /**
   * Simple continent check
   */
  private isDifferentContinent(country1: string, country2: string): boolean {
    const continentMap: Record<string, string> = {
      // Africa
      NG: 'AF', ZA: 'AF', EG: 'AF', KE: 'AF', GH: 'AF',
      // Europe
      GB: 'EU', DE: 'EU', FR: 'EU', IT: 'EU', ES: 'EU', NL: 'EU',
      // North America
      US: 'NA', CA: 'NA', MX: 'NA',
      // Asia
      CN: 'AS', JP: 'AS', IN: 'AS', SG: 'AS', AE: 'AS',
      // South America
      BR: 'SA', AR: 'SA', CO: 'SA',
      // Oceania
      AU: 'OC', NZ: 'OC',
    }

    const continent1 = continentMap[country1]
    const continent2 = continentMap[country2]

    // If we don't know either continent, don't flag
    if (!continent1 || !continent2) {
      return false
    }

    return continent1 !== continent2
  }

  /**
   * Check IP address consistency
   */
  private checkIpConsistency(geoContext: GeographicContext): {
    suspicious: boolean
    confidence: number
    description: string
    uniqueCount: number
  } {
    if (!geoContext.previousIpAddresses || !geoContext.ipAddress) {
      return { suspicious: false, confidence: 0, description: '', uniqueCount: 0 }
    }

    // Count unique IPs
    const uniqueIps = new Set(geoContext.previousIpAddresses)
    const uniqueCount = uniqueIps.size

    // Many different IPs might indicate suspicious behavior
    if (uniqueCount > 10) {
      return {
        suspicious: true,
        confidence: 50,
        description: `High IP diversity: ${uniqueCount} different IPs used`,
        uniqueCount,
      }
    }

    // New IP that hasn't been seen before
    if (!uniqueIps.has(geoContext.ipAddress) && uniqueCount >= 5) {
      return {
        suspicious: true,
        confidence: 35,
        description: 'Submission from previously unused IP address',
        uniqueCount: uniqueCount + 1,
      }
    }

    return { suspicious: false, confidence: 0, description: '', uniqueCount }
  }

  /**
   * Mask IP address for logging (privacy)
   */
  private maskIp(ip: string): string {
    const parts = ip.split('.')
    if (parts.length === 4) {
      return `${parts[0]}.${parts[1]}.xxx.xxx`
    }
    // IPv6 or other format
    return ip.substring(0, 8) + '...'
  }
}
