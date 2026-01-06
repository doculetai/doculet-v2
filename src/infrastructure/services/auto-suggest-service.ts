/**
 * Auto-Suggest Service
 * 
 * Provides intelligent auto-suggestions to minimize typing:
 * - University search with IPEDS data
 * - Amount prefill from IPEDS requirements
 * - Document metadata extraction from OCR
 * - URL paste detection and extraction
 */

import { IPEDSRepository } from '@/infrastructure/persistence/ipeds-repository'
import { createClient } from '@/infrastructure/persistence/supabase/client'
import { parseUrl } from '@/lib/url-parser'
import { enrichUniversityFromUrl } from '@/lib/url-parser/university-enricher'
import type { IPEDSInstitution } from '../ipeds/types'

// ============================================================================
// Types
// ============================================================================

export interface UniversitySuggestion {
  value: string // UNITID
  label: string // Display name
  confidence: number
  source: 'ipeds' | 'recent' | 'popular'
  metadata?: {
    tuition?: number
    sector?: string
    level?: string
    city?: string
    state?: string
  }
}

export interface AmountSuggestion {
  suggestedAmount: number // in cents
  breakdown?: {
    tuition: number
    fees: number
    roomBoard: number
    total: number
  }
  source: 'ipeds' | 'previous' | 'calculated'
  dataYear?: number
  confidence: number
}

export interface DocumentMetadataSuggestion {
  suggestedAmount?: number
  suggestedDate?: string
  suggestedIssuer?: string
  suggestedType?: string
  confidence: number
}

export interface UrlExtractionResult {
  type: 'university' | 'program' | 'unknown'
  data?: {
    name?: string
    ipedsId?: string
    city?: string
    state?: string
    programs?: Array<{
      cipCode?: string
      title?: string
    }>
  }
  suggestions?: {
    university?: string
    ipedsId?: string
    autoFillAmount?: boolean
  }
}

export interface AutoSuggestContext {
  field: 'university' | 'amount' | 'document_metadata' | 'sponsor_amount'
  trigger: 'focus' | 'type' | 'paste'
  currentValue: string
  studentContext?: {
    hasUniversity: boolean
    universityIpedsId?: string
  }
}

export interface AutoSuggestResult {
  suggestions: Array<{
    type: 'university' | 'amount' | 'metadata' | 'sponsor_suggestion'
    value: string
    label: string
    confidence: number
    source: 'ipeds' | 'ocr' | 'previous' | 'calculated'
  }>
  autoFill?: {
    field: string
    value: string
    reason: string
  }
}

// ============================================================================
// Service
// ============================================================================

export class AutoSuggestService {
  private ipedsRepository: IPEDSRepository | null = null

  private async getRepository(): Promise<IPEDSRepository> {
    if (!this.ipedsRepository) {
      const client = await createClient()
      this.ipedsRepository = new IPEDSRepository(client)
    }
    return this.ipedsRepository
  }

  /**
   * Suggest universities based on search query
   */
  async suggestUniversities(query: string): Promise<UniversitySuggestion[]> {
    if (query.length < 2) {
      // On focus: show recent/popular (placeholder - would come from user history)
      return this.getRecentUniversities()
    }

    try {
      const repository = await this.getRepository()
      const results = await repository.search(query, {}, 10)

      return results.map((r) => ({
        value: r.unitid,
        label: `${r.name}, ${r.city}, ${r.state}`,
        confidence: 1.0,
        source: 'ipeds' as const,
        metadata: {
          tuition: r.tuitionOutStateCents,
          sector: r.sector,
          level: r.level,
          city: r.city,
          state: r.state,
        },
      }))
    } catch (error) {
      console.error('[AutoSuggest] Error suggesting universities:', error)
      return []
    }
  }

  /**
   * Get recent/popular universities (placeholder)
   */
  private getRecentUniversities(): UniversitySuggestion[] {
    // TODO: Implement from user history or popular universities cache
    return []
  }

  /**
   * Suggest amount from IPEDS data
   */
  async suggestAmount(ipedsId: string): Promise<AmountSuggestion | null> {
    try {
      const repository = await this.getRepository()
      const institution = await repository.findByUnitId(ipedsId)

      if (!institution) {
        return null
      }

      // Calculate total COA
      const tuition = institution.tuitionOutStateCents ?? 0
      const fees = institution.feesOutStateCents ?? 0
      const roomBoard = institution.roomBoardCents ?? 0
      const total = tuition + fees + roomBoard

      return {
        suggestedAmount: total || tuition, // Use total if available, fallback to tuition
        breakdown: {
          tuition,
          fees,
          roomBoard,
          total,
        },
        source: 'ipeds',
        dataYear: institution.dataYear,
        confidence: 1.0,
      }
    } catch (error) {
      console.error('[AutoSuggest] Error suggesting amount:', error)
      return null
    }
  }

  /**
   * Suggest document metadata from OCR (placeholder)
   * TODO: Integrate with actual OCR service
   */
  async suggestDocumentMetadata(
    _documentFile: File
  ): Promise<DocumentMetadataSuggestion> {
    // Placeholder - would integrate with OCR service
    // For now, return empty suggestion
    return {
      confidence: 0,
    }
  }

  /**
   * Detect and extract data from pasted URL
   */
  async detectAndExtractFromUrl(url: string): Promise<UrlExtractionResult | null> {
    try {
      const parseResult = parseUrl(url)

      if (!parseResult.success || !parseResult.parsed) {
        return null
      }

      const parsed = parseResult.parsed

      if (parsed.type === 'ipeds_data' || parsed.type === 'ipeds_cip') {
        // Enrich university data
        const enriched = await enrichUniversityFromUrl(url)

        if (enriched.success && enriched.data) {
          return {
            type: 'university',
            data: {
              name: enriched.data.name,
              ipedsId: enriched.data.ipedsId,
              city: enriched.data.city,
              state: enriched.data.state,
              programs: enriched.data.programs,
            },
            suggestions: {
              university: enriched.data.name,
              ipedsId: enriched.data.ipedsId,
              autoFillAmount: !!enriched.data.ipedsId, // Suggest amount if we have IPEDS ID
            },
          }
        }
      }

      return null
    } catch (error) {
      console.error('[AutoSuggest] Error detecting URL:', error)
      return null
    }
  }

  /**
   * Calculate total COA from IPEDS institution
   */
  calculateTotalCOA(institution: IPEDSInstitution): number {
    const tuition = institution.tuitionOutStateCents ?? 0
    const fees = institution.feesOutStateCents ?? 0
    const roomBoard = institution.roomBoardCents ?? 0
    return tuition + fees + roomBoard
  }
}

