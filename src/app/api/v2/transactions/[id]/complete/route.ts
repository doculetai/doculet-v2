/**
 * Complete Transaction API Route
 *
 * POST /api/v2/transactions/[id]/complete - Complete a pending transaction
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { CompleteTransactionCommand } from '@/application/payment'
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

const completeTransactionSchema = z.object({
  providerReference: z.string().max(200).optional(),
})

interface RouteParams {
  params: Promise<{ id: string }>
}

/**
 * POST /api/v2/transactions/[id]/complete
 *
 * Complete a pending transaction.
 * Admin only operation (typically triggered by webhooks).
 */
export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    // Admin only operation
    await requireRole(req, 'admin')
    const resolvedParams = await params
    const { id } = validateParams(paramsSchema, resolvedParams)

    let providerReference: string | undefined

    try {
      const body = await req.json()
      const data = validateBody(completeTransactionSchema, body)
      providerReference = data.providerReference
    } catch {
      // No body provided, use defaults
    }

    const mediator = await getMediator()
    const result = await mediator.send(
      new CompleteTransactionCommand(id, providerReference)
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse({ message: 'Transaction completed successfully' })
  } catch (error) {
    return handleError(error)
  }
}
