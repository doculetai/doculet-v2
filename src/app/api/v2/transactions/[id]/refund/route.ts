/**
 * Refund Transaction API Route
 *
 * POST /api/v2/transactions/[id]/refund - Refund a completed transaction
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { RefundTransactionCommand } from '@/application/payment'
import {
  requireRole,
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

const refundTransactionSchema = z.object({
  reason: z.string().min(1, 'Reason is required').max(500),
})

interface RouteParams {
  params: Promise<{ id: string }>
}

/**
 * POST /api/v2/transactions/[id]/refund
 *
 * Refund a completed transaction.
 * Admin only operation.
 */
export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    // Admin only operation
    const admin = await requireRole(req, 'admin')
    const resolvedParams = await params
    const { id } = validateParams(paramsSchema, resolvedParams)
    const body = await req.json()
    const data = validateBody(refundTransactionSchema, body)

    const mediator = await getMediator()
    const result = await mediator.send(
      new RefundTransactionCommand(id, data.reason, admin.id)
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse({ message: 'Transaction refunded successfully' })
  } catch (error) {
    return handleError(error)
  }
}
