/**
 * Submit Attestation API Route
 *
 * POST /api/v2/attestations/:id/submit - Submit (sign) an attestation
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { SubmitAttestationCommand } from '@/application/sponsorship'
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

const bodySchema = z.object({
  ipAddress: z.string().optional(),
})

/**
 * POST /api/v2/attestations/:id/submit
 *
 * Submit (sign) an attestation.
 * Only the sponsor can sign an attestation.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(req)
    const { id } = validateParams(paramsSchema, await params)
    const body = await req.json()
    const data = validateBody(bodySchema, body)

    // Get IP address from headers
    const ipAddress = data.ipAddress ?? req.headers.get('x-forwarded-for')?.split(',')[0] ?? undefined

    const mediator = await getMediator()
    const result = await mediator.send(
      new SubmitAttestationCommand(
        id,
        user.id,
        ipAddress
      )
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse({ message: 'Attestation submitted' })
  } catch (error) {
    return handleError(error)
  }
}
