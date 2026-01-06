/**
 * URL Parser API
 * 
 * POST /api/v2/url-parser
 * Parses URLs and returns enriched university/program data
 */

import { NextRequest, NextResponse } from 'next/server'
import { parseUrl } from '@/lib/url-parser'
import { enrichUniversityFromUrl } from '@/lib/url-parser/university-enricher'
import { z } from 'zod'

// ============================================================================
// Validation Schema
// ============================================================================

const parseUrlSchema = z.object({
  url: z.string().url('Invalid URL format'),
  enrich: z.boolean().optional().default(false),
})

// ============================================================================
// API Handler
// ============================================================================

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const validation = parseUrlSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid request body',
            details: validation.error.issues,
          },
        },
        { status: 400 }
      )
    }

    const { url, enrich } = validation.data

    // Parse the URL
    const parseResult = parseUrl(url)

    if (!parseResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'PARSE_ERROR',
            message: parseResult.error || 'Failed to parse URL',
          },
        },
        { status: 400 }
      )
    }

    // If enrichment requested, try to enrich university data
    if (enrich && parseResult.parsed) {
      const enrichmentResult = await enrichUniversityFromUrl(url)

      return NextResponse.json({
        success: true,
        parsed: parseResult.parsed,
        enriched: enrichmentResult.success ? enrichmentResult.data : null,
        enrichmentError: enrichmentResult.success ? null : enrichmentResult.error,
        warnings: enrichmentResult.warnings || [],
      })
    }

    // Return just the parsed data
    return NextResponse.json({
      success: true,
      parsed: parseResult.parsed,
    })
  } catch (error) {
    console.error('[URL Parser API] Error:', error)
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: error instanceof Error ? error.message : 'Internal server error',
        },
      },
      { status: 500 }
    )
  }
}

