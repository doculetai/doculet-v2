/**
 * Universities Search API
 * 
 * GET /api/v2/universities/search - Search universities using IPEDS data
 */

import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { IPEDSRepository } from '@/infrastructure/persistence/ipeds-repository'
import { createClient } from '@/infrastructure/persistence/supabase/client'

// ============================================================================
// Validation Schemas
// ============================================================================

const searchQuerySchema = z.object({
  q: z.string().min(1).optional(),
  state: z.string().length(2).optional(),
  sector: z.enum(['public', 'private-nonprofit', 'private-forprofit']).optional(),
  level: z.enum(['4-year', '2-year', 'less-than-2-year']).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  page: z.coerce.number().int().min(1).default(1),
})

// ============================================================================
// API Handler
// ============================================================================

export async function GET(req: NextRequest) {
  try {
    const searchParams = req.nextUrl.searchParams
    const validation = searchQuerySchema.safeParse({
      q: searchParams.get('q'),
      state: searchParams.get('state'),
      sector: searchParams.get('sector'),
      level: searchParams.get('level'),
      limit: searchParams.get('limit'),
      page: searchParams.get('page'),
    })

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          error: 'Invalid query parameters',
          details: validation.error.issues,
        },
        { status: 400 }
      )
    }

    const { q, state, sector, level, limit, page } = validation.data

    // Create repository
    const supabase = await createClient()
    const repository = new IPEDSRepository(supabase)

    // Perform search
    if (q) {
      const results = await repository.search(
        q,
        {
          state,
          sector,
          level,
        },
        limit
      )

      // Calculate pagination
      const start = (page - 1) * limit
      const end = start + limit
      const paginatedResults = results.slice(start, end)

      return NextResponse.json({
        success: true,
        data: {
          items: paginatedResults,
          total: results.length,
          page,
          limit,
          hasMore: end < results.length,
        },
      })
    } else {
      // No query - return empty results
      return NextResponse.json({
        success: true,
        data: {
          items: [],
          total: 0,
          page,
          limit,
          hasMore: false,
        },
      })
    }
  } catch (error) {
    console.error('[Universities Search API] Error:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Internal server error',
      },
      { status: 500 }
    )
  }
}

