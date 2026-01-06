/**
 * Auto-Suggest API
 * 
 * GET /api/v2/auto-suggest/universities - Suggest universities
 * GET /api/v2/auto-suggest/amount - Suggest amount from IPEDS
 * POST /api/v2/auto-suggest/url - Extract data from URL
 */

import { NextRequest } from 'next/server'
import { requireAuth, handleError, successResponse, validateQuery, validateBody, errorResponse } from '../_shared'
import { z } from 'zod'
import { AutoSuggestService } from '@/infrastructure/services/auto-suggest-service'

const suggestUniversitiesSchema = z.object({
  q: z.string().min(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
})

const suggestAmountSchema = z.object({
  ipedsId: z.string().min(1),
})

const extractUrlSchema = z.object({
  url: z.string().url(),
})

/**
 * GET /api/v2/auto-suggest/universities
 * 
 * Get university suggestions based on search query
 */
export async function GET(req: NextRequest) {
  try {
    await requireAuth(req)
    const searchParams = req.nextUrl.searchParams
    const endpoint = searchParams.get('endpoint')

    if (endpoint === 'universities') {
      const params = validateQuery(suggestUniversitiesSchema, searchParams)
      const service = new AutoSuggestService()
      const suggestions = await service.suggestUniversities(params.q)
      return successResponse({
        suggestions: suggestions.slice(0, params.limit),
      })
    }

    if (endpoint === 'amount') {
      const params = validateQuery(suggestAmountSchema, searchParams)
      const service = new AutoSuggestService()
      const suggestion = await service.suggestAmount(params.ipedsId)
      return successResponse({
        suggestion,
      })
    }

    return errorResponse('Invalid endpoint', 'BAD_REQUEST', 400)
  } catch (error) {
    return handleError(error)
  }
}

/**
 * POST /api/v2/auto-suggest/url
 * 
 * Extract data from a pasted URL
 */
export async function POST(req: NextRequest) {
  try {
    await requireAuth(req)
    const body = await req.json()
    const data = validateBody(extractUrlSchema, body)

    const service = new AutoSuggestService()
    const result = await service.detectAndExtractFromUrl(data.url)

    return successResponse({
      extracted: result,
    })
  } catch (error) {
    return handleError(error)
  }
}

