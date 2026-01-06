/**
 * Fail Transaction API Route
 *
 * POST /api/v2/transactions/[id]/fail - Mark a transaction as failed
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { FailTransactionCommand } from '@/application/payment'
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

const failTransactionSchema = z.object({
  reason: z.string().min(1, 'Reason is required').max(500),
  errorCode: z.string().max(50).optional(),
})

interface RouteParams {
  params: Promise<{ id: string }>
}

/**
 * POST /api/v2/transactions/[id]/fail
 *
 * Mark a transaction as failed.
 * Admin only operation (typically triggered by webhooks).
 */
export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    // Admin only operation
    await requireRole(req, 'admin')
    const resolvedParams = await params
    const { id } = validateParams(paramsSchema, resolvedParams)
    const body = await req.json()
    const data = validateBody(failTransactionSchema, body)

    const mediator = await getMediator()
    const result = await mediator.send(
      new FailTransactionCommand(id, data.reason, data.errorCode)
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse({ message: 'Transaction marked as failed' })
  } catch (error) {
    return handleError(error)
  }
}
