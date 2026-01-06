/**
 * Transaction By Reference API Route
 *
 * GET /api/v2/transactions/by-reference/[reference] - Get transaction by reference
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { GetTransactionByReferenceQuery } from '@/application/payment'
import {
  requireAuth,
  successResponse,
  handleError,
  validateParams,
} from '../../../_shared'
import { z } from 'zod'

const paramsSchema = z.object({
  reference: z.string().min(1, 'Reference is required').max(200),
})

interface RouteParams {
  params: Promise<{ reference: string }>
}

/**
 * GET /api/v2/transactions/by-reference/[reference]
 *
 * Get transaction details by payment reference.
 */
export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    await requireAuth(req)
    const resolvedParams = await params
    const { reference } = validateParams(paramsSchema, resolvedParams)

    const mediator = await getMediator()
    const result = await mediator.query(
      new GetTransactionByReferenceQuery(reference)
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse(result.value)
  } catch (error) {
    return handleError(error)
  }
}
