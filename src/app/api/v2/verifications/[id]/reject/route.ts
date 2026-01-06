/**
 * Verification Reject API Route
 *
 * POST /api/v2/verifications/[id]/reject - Reject a verification
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import {
  RejectVerificationCommand,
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

const rejectSchema = z.object({
  reason: z.string().min(1).max(1000),
  rejectionCode: z.enum([
    'fraudulent_document',
    'expired_document',
    'illegible',
    'wrong_document_type',
    'missing_information',
    'verification_failed',
    'other',
  ]).default('other'),
})

interface RouteContext {
  params: Promise<{ id: string }>
}

/**
 * POST /api/v2/verifications/[id]/reject
 *
 * Reject a verification with a reason.
 * Requires admin role.
 */
export async function POST(req: NextRequest, context: RouteContext) {
  try {
    const user = await requireRole(req, 'admin')
    const { id } = validateParams(paramsSchema, await context.params)
    const body = await req.json()
    const data = validateBody(rejectSchema, body)

    const mediator = await getMediator()
    const result = await mediator.send(
      new RejectVerificationCommand(
        id,
        user.id,
        data.reason,
        data.rejectionCode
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
      message: 'Verification rejected',
      verification: verificationResult.value,
    })
  } catch (error) {
    return handleError(error)
  }
}
