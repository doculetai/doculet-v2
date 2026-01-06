/**
 * University Data Enricher
 * 
 * Uses parsed IPEDS URLs to enrich and prepopulate university information
 */

import { parseUrl, type ParsedIPEDSDataUrl, type ParsedIPEDSCipUrl } from './index'
import { IPEDSRepository } from '@/infrastructure/persistence/ipeds-repository'
import { createClient } from '@/infrastructure/persistence/supabase/client'

// ============================================================================
// Types
// ============================================================================

export interface EnrichedUniversityData {
  ipedsId?: string
  name?: string
  city?: string
  state?: string
  website?: string
  sector?: string
  level?: string
  programs?: Array<{
    cipCode?: string
    title?: string
    level?: string
  }>
  metadata?: {
    sessionId?: string
    reportTypeId?: string
    year?: number
  }
}

export interface EnrichmentResult {
  success: boolean
  data?: EnrichedUniversityData
  error?: string
  warnings?: string[]
}

// ============================================================================
// IPEDS Data Enrichment
// ============================================================================

/**
 * Extract IPEDS ID from session ID or other parameters
 * Note: NCES session IDs don't directly map to UNITIDs
 * This would require parsing the session data or using NCES API
 * For now, we'll try to search by session metadata if available
 */
// Unused function - kept for future implementation
// eslint-disable-next-line @typescript-eslint/no-unused-vars
async function _extractIPEDSIdFromSession(
  _sessionId?: string,
  _reportTypeId?: string
): Promise<string | null> {
  // Session IDs from NCES don't directly contain UNITIDs
  // They're session identifiers for data center queries
  // We would need to:
  // 1. Query NCES API with session ID to get institution data
  // 2. Or store session-to-UNITID mappings if we've seen them before
  // For now, return null and let the search handle it
  return null
}

/**
 * Enrich university data from IPEDS Data Center URL
 * Attempts to query database for matching institutions
 */
async function enrichFromIPEDSData(
  parsed: ParsedIPEDSDataUrl
): Promise<EnrichedUniversityData | null> {
  try {
    // Create repository
    const supabase = await createClient()
    const repository = new IPEDSRepository(supabase)

    // Try to extract UNITID from session ID if it's numeric
    // Some NCES URLs may have UNITID embedded in session ID
    const possibleUnitId = parsed.sessionId?.match(/^\d+$/)?.at(0)
    
    if (possibleUnitId) {
      const institution = await repository.findByUnitId(possibleUnitId)
      
      if (institution) {
        return {
          ipedsId: institution.unitid,
          name: institution.name,
          city: institution.city,
          state: institution.state,
          website: institution.website,
          sector: institution.sector,
          level: institution.level,
          metadata: {
            sessionId: parsed.sessionId,
            reportTypeId: parsed.reportTypeId,
          },
        }
      }
    }

    // If we can't find by UNITID, return metadata for frontend search
    return {
      metadata: {
        sessionId: parsed.sessionId,
        reportTypeId: parsed.reportTypeId,
      },
    }
  } catch (error) {
    console.error('[University Enricher] Error enriching from IPEDS data:', error)
    return {
      metadata: {
        sessionId: parsed.sessionId,
        reportTypeId: parsed.reportTypeId,
      },
    }
  }
}

/**
 * Enrich university data from IPEDS CIP Code URL
 * Returns program information that can be used to find institutions
 */
async function enrichFromIPEDSCip(
  parsed: ParsedIPEDSCipUrl
): Promise<EnrichedUniversityData | null> {
  try {
    if (!parsed.cipCode) {
      return {
        metadata: {
          year: parsed.year,
        },
      }
    }

    // Create repository
    const supabase = await createClient()
    const repository = new IPEDSRepository(supabase)

    // Get programs by CIP code
    const programs = await repository.getProgramsByCipCode(
      parsed.cipCode,
      parsed.year || undefined
    )

    // Return program data - frontend can use this to show matching institutions
    return {
      metadata: {
        year: parsed.year,
      },
      programs: programs.map(p => ({
        cipCode: p.cipCode,
        title: p.cipTitle,
        level: p.awardLevel,
      })),
    }
  } catch (error) {
    console.error('[University Enricher] Error enriching from CIP code:', error)
    return {
      metadata: {
        year: parsed.year,
      },
      programs: parsed.cipCode ? [{
        cipCode: parsed.cipCode,
      }] : undefined,
    }
  }
}

// ============================================================================
// Main Enrichment Function
// ============================================================================

/**
 * Enrich university data from a URL
 * Parses the URL and attempts to prepopulate university information
 */
export async function enrichUniversityFromUrl(url: string): Promise<EnrichmentResult> {
  const parseResult = parseUrl(url)
  
  if (!parseResult.success || !parseResult.parsed) {
    return {
      success: false,
      error: parseResult.error || 'Failed to parse URL',
    }
  }

  const parsed = parseResult.parsed
  const warnings: string[] = []

  try {
    switch (parsed.type) {
      case 'ipeds_data': {
        const enriched = await enrichFromIPEDSData(parsed)
        if (enriched) {
          return {
            success: true,
            data: enriched,
            warnings,
          }
        }
        return {
          success: false,
          error: 'Could not find university data from IPEDS session. The session ID may not contain institution information.',
          warnings,
        }
      }

      case 'ipeds_cip': {
        const enriched = await enrichFromIPEDSCip(parsed)
        return {
          success: true,
          data: enriched || undefined,
          warnings: [
            ...warnings,
            'CIP code URL detected. Please select a university to associate this program code with.',
          ],
        }
      }

      case 'zoom': {
        // Zoom URLs don't contain university data
        return {
          success: false,
          error: 'Zoom meeting URLs do not contain university information. Please use an NCES IPEDS data center link instead.',
        }
      }

      default: {
        return {
          success: false,
          error: 'Unsupported URL type',
        }
      }
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to enrich university data',
    }
  }
}

/**
 * Enrich university data from multiple URLs
 * Returns the first successful enrichment
 */
export async function enrichUniversityFromUrls(urls: string[]): Promise<EnrichmentResult> {
  for (const url of urls) {
    const result = await enrichUniversityFromUrl(url)
    if (result.success) {
      return result
    }
  }

  return {
    success: false,
    error: 'None of the provided URLs could be used to enrich university data',
  }
}

