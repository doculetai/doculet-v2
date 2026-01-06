/**
 * Verification Result API Route
 *
 * POST /api/v2/verifications/[id]/result - Record a verification step result
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import {
  RecordVerificationResultCommand,
  GetVerificationStatusQuery,
} from '@/application/verification'
import {
  requireRole,
  successResponse,
  handleError,
  validateParams,
  validateBody,
  uuidSchema,
  recordVerificationResultSchema,
} from '../../../_shared'
import { z } from 'zod'

const paramsSchema = z.object({
  id: uuidSchema,
})

interface RouteContext {
  params: Promise<{ id: string }>
}

/**
 * POST /api/v2/verifications/[id]/result
 *
 * Record a verification step result.
 * Typically called by internal services or admin users.
 */
export async function POST(req: NextRequest, context: RouteContext) {
  try {
    // Only admins or system can record verification results
    await requireRole(req, 'admin')
    const { id } = validateParams(paramsSchema, await context.params)
    const body = await req.json()
    const data = validateBody(recordVerificationResultSchema, body)

    const mediator = await getMediator()
    const result = await mediator.send(
      new RecordVerificationResultCommand(
        id,
        data.stepType,
        data.passed,
        data.confidence ?? 0,
        data.details // rawData
      )
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    // Return updated status
    const statusResult = await mediator.query(new GetVerificationStatusQuery(id))
    if (Result.isErr(statusResult)) {
      return handleError(statusResult.error)
    }

    return successResponse({
      message: 'Result recorded',
      status: statusResult.value,
    })
  } catch (error) {
    return handleError(error)
  }
}
