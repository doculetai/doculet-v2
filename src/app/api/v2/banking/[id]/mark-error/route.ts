/**
 * Mark Bank Account Error API Route
 *
 * POST /api/v2/banking/:id/mark-error - Mark bank account as having an error
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { MarkBankAccountErrorCommand } from '@/application/banking'
import {
  requireAuth,
  handleError,
  successResponse,
  validateBody,
  validateParams,
  uuidSchema,
} from '../../../_shared'
import { z } from 'zod'

const paramsSchema = z.object({
  id: uuidSchema,
})

/**
 * Request body schema for mark error
 */
const markErrorBodySchema = z.object({
  reason: z.string().max(500).optional(),
})

type Params = Promise<{ id: string }>

/**
 * POST /api/v2/banking/:id/mark-error
 *
 * Marks a bank account as having an error state.
 * This is typically called when Mono reports connection issues.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Params }
) {
  try {
    await requireAuth(req)
    const { id } = validateParams(paramsSchema, await params)

    // Parse optional body
    let reason: string | undefined
    try {
      const body = await req.json()
      const data = validateBody(markErrorBodySchema, body)
      reason = data.reason
    } catch {
      // Body is optional
    }

    const mediator = await getMediator()
    const result = await mediator.send(
      new MarkBankAccountErrorCommand(id, reason)
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse({ marked: true })
  } catch (error) {
    return handleError(error)
  }
}
