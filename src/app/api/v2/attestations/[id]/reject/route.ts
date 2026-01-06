/**
 * Reject Attestation API Route
 *
 * POST /api/v2/attestations/:id/reject - Reject an attestation (admin only)
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { RejectAttestationCommand } from '@/application/sponsorship'
import {
  requireRole,
  successResponse,
  handleError,
  validateParams,
  validateBody,
  uuidSchema,
  rejectAttestationSchema,
} from '../../../_shared'
import { z } from 'zod'

const paramsSchema = z.object({
  id: uuidSchema,
})

/**
 * POST /api/v2/attestations/:id/reject
 *
 * Reject an attestation.
 * Only admins can reject attestations.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireRole(req, ['admin'])
    const { id } = validateParams(paramsSchema, await params)
    const body = await req.json()
    const data = validateBody(rejectAttestationSchema, body)

    const mediator = await getMediator()
    const result = await mediator.send(
      new RejectAttestationCommand(id, user.id, data.reason)
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse({ message: 'Attestation rejected' })
  } catch (error) {
    return handleError(error)
  }
}
