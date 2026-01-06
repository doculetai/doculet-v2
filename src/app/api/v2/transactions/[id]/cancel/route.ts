/**
 * Cancel Transaction API Route
 *
 * POST /api/v2/transactions/[id]/cancel - Cancel a pending transaction
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { CancelTransactionCommand } from '@/application/payment'
import {
  requireAuth,
  successResponse,
  handleError,
  validateParams,
  validateBody,
  uuidSchema,
} from '../../../_shared'
import { z } from 'zod'

const paramsSchema = z.object({
  id: uuidSchema,
})

const cancelTransactionSchema = z.object({
  reason: z.string().min(1, 'Reason is required').max(500),
})

interface RouteParams {
  params: Promise<{ id: string }>
}

/**
 * POST /api/v2/transactions/[id]/cancel
 *
 * Cancel a pending transaction.
 * User can cancel their own pending transactions.
 */
export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    await requireAuth(req)
    const resolvedParams = await params
    const { id } = validateParams(paramsSchema, resolvedParams)
    const body = await req.json()
    const data = validateBody(cancelTransactionSchema, body)

    const mediator = await getMediator()
    const result = await mediator.send(
      new CancelTransactionCommand(id, data.reason)
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse({ message: 'Transaction cancelled successfully' })
  } catch (error) {
    return handleError(error)
  }
}
