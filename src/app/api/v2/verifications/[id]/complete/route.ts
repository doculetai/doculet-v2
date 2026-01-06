/**
 * Verification Complete API Route
 *
 * POST /api/v2/verifications/[id]/complete - Mark verification as complete
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import {
  CompleteVerificationCommand,
  GetVerificationByIdQuery,
} from '@/application/verification'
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

const completeSchema = z.object({
  certificateId: z.string().optional(),
  expiresInDays: z.number().int().min(1).max(365).default(90),
  notes: z.string().max(1000).optional(),
})

interface RouteContext {
  params: Promise<{ id: string }>
}

/**
 * POST /api/v2/verifications/[id]/complete
 *
 * Mark a verification as complete with a passing result.
 * Requires admin role.
 */
export async function POST(req: NextRequest, context: RouteContext) {
  try {
    await requireRole(req, 'admin')
    const { id } = validateParams(paramsSchema, await context.params)
    const body = await req.json()
    const data = validateBody(completeSchema, body)

    const mediator = await getMediator()
    const result = await mediator.send(
      new CompleteVerificationCommand(
        id,
        data.certificateId
      )
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    // Return updated verification
    const verificationResult = await mediator.query(new GetVerificationByIdQuery(id))
    if (Result.isErr(verificationResult)) {
      return handleError(verificationResult.error)
    }

    return successResponse({
      message: 'Verification completed',
      verification: verificationResult.value,
    })
  } catch (error) {
    return handleError(error)
  }
}
