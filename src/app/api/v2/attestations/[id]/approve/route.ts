/**
 * Approve Attestation API Route
 *
 * POST /api/v2/attestations/:id/approve - Approve an attestation (admin only)
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { ApproveAttestationCommand } from '@/application/sponsorship'
import {
  requireRole,
  successResponse,
  handleError,
  validateParams,
  uuidSchema,
} from '../../../_shared'
import { z } from 'zod'

const paramsSchema = z.object({
  id: uuidSchema,
})

/**
 * POST /api/v2/attestations/:id/approve
 *
 * Approve a signed attestation.
 * Only admins can approve attestations.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireRole(req, ['admin'])
    const { id } = validateParams(paramsSchema, await params)

    const mediator = await getMediator()
    const result = await mediator.send(
      new ApproveAttestationCommand(id, user.id)
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse({ message: 'Attestation approved' })
  } catch (error) {
    return handleError(error)
  }
}
