/**
 * URL Parser Service
 * 
 * Parses external URLs (NCES IPEDS, Zoom, etc.) to extract metadata
 * and prepopulate university/program information.
 */

// ============================================================================
// Types
// ============================================================================

export interface ParsedZoomUrl {
  type: 'zoom'
  meetingId: string
  password?: string
  domain?: string
  originalUrl: string
}

export interface ParsedIPEDSDataUrl {
  type: 'ipeds_data'
  sessionId?: string
  reportTypeId?: string
  originalUrl: string
}

export interface ParsedIPEDSCipUrl {
  type: 'ipeds_cip'
  year?: number
  cipCode?: string
  originalUrl: string
}

export type ParsedUrl = ParsedZoomUrl | ParsedIPEDSDataUrl | ParsedIPEDSCipUrl

export interface ParsedUrlResult {
  success: boolean
  parsed?: ParsedUrl
  error?: string
}

// ============================================================================
// Zoom URL Parser
// ============================================================================

/**
 * Parse Zoom meeting URL
 * Supports formats:
 * - https://us06web.zoom.us/j/82038740509?pwd=XkrF9w0yn1gnI7cKpPcAiviQMQzH6t.1
 * - https://zoom.us/j/123456789?pwd=password
 * - zoom.us/j/123456789
 */
export function parseZoomUrl(url: string): ParsedZoomUrl | null {
  try {
    // Normalize URL
    let normalizedUrl = url.trim()
    if (!normalizedUrl.startsWith('http')) {
      normalizedUrl = `https://${normalizedUrl}`
    }

    const urlObj = new URL(normalizedUrl)
    
    // Check if it's a Zoom domain
    const zoomDomains = ['zoom.us', 'us02web.zoom.us', 'us03web.zoom.us', 'us04web.zoom.us', 
                         'us05web.zoom.us', 'us06web.zoom.us', 'zoom.com']
    const hostname = urlObj.hostname.toLowerCase()
    
    if (!zoomDomains.some(domain => hostname.includes(domain))) {
      return null
    }

    // Extract meeting ID from path
    // Format: /j/{meetingId}
    const pathMatch = urlObj.pathname.match(/\/j\/(\d+)/)
    if (!pathMatch) {
      return null
    }

    const meetingId = pathMatch[1]
    const password = urlObj.searchParams.get('pwd') || ''

    return {
      type: 'zoom',
      meetingId: meetingId || '',
      password: password || undefined,
      domain: hostname,
      originalUrl: url,
    }
  } catch {
    return null
  }
}

// ============================================================================
// NCES IPEDS Data Center URL Parser
// ============================================================================

/**
 * Parse NCES IPEDS Data Center URL
 * Format: https://nces.ed.gov/ipeds/datacenter/DataFiles.aspx?sid=...&rtid=...
 */
export function parseIPEDSDataUrl(url: string): ParsedIPEDSDataUrl | null {
  try {
    const urlObj = new URL(url)
    
    // Check if it's NCES IPEDS domain
    if (!urlObj.hostname.includes('nces.ed.gov')) {
      return null
    }

    // Check if it's the datacenter path
    if (!urlObj.pathname.includes('/ipeds/datacenter/')) {
      return null
    }

    const sessionId = urlObj.searchParams.get('sid') || undefined
    const reportTypeId = urlObj.searchParams.get('rtid') || undefined

    // At least one parameter should be present
    if (!sessionId && !reportTypeId) {
      return null
    }

    return {
      type: 'ipeds_data',
      sessionId,
      reportTypeId,
      originalUrl: url,
    }
  } catch {
    return null
  }
}

// ============================================================================
// NCES IPEDS CIP Code URL Parser
// ============================================================================

/**
 * Parse NCES IPEDS CIP Code Resources URL
 * Format: https://nces.ed.gov/ipeds/cipcode/resources.aspx?y=56
 */
export function parseIPEDSCipUrl(url: string): ParsedIPEDSCipUrl | null {
  try {
    const urlObj = new URL(url)
    
    // Check if it's NCES IPEDS domain
    if (!urlObj.hostname.includes('nces.ed.gov')) {
      return null
    }

    // Check if it's the CIP code resources path
    if (!urlObj.pathname.includes('/ipeds/cipcode/')) {
      return null
    }

    const yearParam = urlObj.searchParams.get('y')
    const year = yearParam ? parseInt(yearParam, 10) : undefined
    
    // Validate year (should be 2-digit year like 56 = 2056, or 4-digit)
    if (year && (year < 0 || year > 9999)) {
      return null
    }

    const cipCode = urlObj.searchParams.get('cipcode') || undefined

    return {
      type: 'ipeds_cip',
      year,
      cipCode,
      originalUrl: url,
    }
  } catch {
    return null
  }
}

// ============================================================================
// Main Parser Function
// ============================================================================

/**
 * Parse a URL and determine its type
 * Returns parsed data or null if URL doesn't match any known format
 */
export function parseUrl(url: string): ParsedUrlResult {
  if (!url || typeof url !== 'string' || url.trim().length === 0) {
    return {
      success: false,
      error: 'URL is required',
    }
  }

  // Try Zoom first
  const zoomResult = parseZoomUrl(url)
  if (zoomResult) {
    return {
      success: true,
      parsed: zoomResult,
    }
  }

  // Try IPEDS Data Center
  const ipedsDataResult = parseIPEDSDataUrl(url)
  if (ipedsDataResult) {
    return {
      success: true,
      parsed: ipedsDataResult,
    }
  }

  // Try IPEDS CIP Code
  const ipedsCipResult = parseIPEDSCipUrl(url)
  if (ipedsCipResult) {
    return {
      success: true,
      parsed: ipedsCipResult,
    }
  }

  return {
    success: false,
    error: 'URL format not recognized. Supported: Zoom meeting links, NCES IPEDS data center links, NCES IPEDS CIP code links',
  }
}

/**
 * Parse multiple URLs
 */
export function parseUrls(urls: string[]): ParsedUrlResult[] {
  return urls.map(url => parseUrl(url))
}

