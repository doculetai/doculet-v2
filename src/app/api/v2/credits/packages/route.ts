/**
 * Credit Packages API Route
 *
 * GET /api/v2/credits/packages - Get available credit packages
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { GetCreditPackagesQuery } from '@/application/payment'
import { successResponse, handleError, withCacheHeaders, validateQuery } from '../../_shared'
import { z } from 'zod'

// Query schema
const creditPackagesSchema = z.object({
  activeOnly: z
    .string()
    .optional()
    .transform((val) => val === 'true' || val === undefined)
    .pipe(z.boolean()),
})

/**
 * GET /api/v2/credits/packages
 *
 * Get all available credit packages.
 * This is a public endpoint - no authentication required.
 */
export async function GET(req: NextRequest) {
  try {
    const params = validateQuery(creditPackagesSchema, req.nextUrl.searchParams)
    const activeOnly = params.activeOnly !== false

    const mediator = await getMediator()
    const result = await mediator.query(new GetCreditPackagesQuery(activeOnly))

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    const response = successResponse(result.value)

    // Cache packages for 1 hour (they rarely change)
    return withCacheHeaders(response, {
      maxAge: 3600, // 1 hour
      staleWhileRevalidate: 1800, // 30 minutes
    })
  } catch (error) {
    return handleError(error)
  }
}

