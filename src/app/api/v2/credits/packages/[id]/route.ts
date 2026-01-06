/**
 * Credit Package by ID API Route
 *
 * GET /api/v2/credits/packages/[id] - Get a specific credit package
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { GetCreditPackageQuery } from '@/application/payment'
import {
  successResponse,
  handleError,
  validateParams,
  withCacheHeaders,
} from '../../../_shared'
import { z } from 'zod'

// Path params schema
const packageParamsSchema = z.object({
  id: z.string().uuid('Invalid package ID'),
})

/**
 * GET /api/v2/credits/packages/[id]
 *
 * Get a specific credit package by ID.
 * This is a public endpoint - no authentication required.
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = validateParams(packageParamsSchema, await params)

    const mediator = await getMediator()
    const result = await mediator.query(new GetCreditPackageQuery(id))

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    if (!result.value) {
      return handleError(new Error('Credit package not found'))
    }

    const response = successResponse(result.value)
    return withCacheHeaders(response, {
      maxAge: 3600, // 1 hour
      staleWhileRevalidate: 1800,
    })
  } catch (error) {
    return handleError(error)
  }
}

