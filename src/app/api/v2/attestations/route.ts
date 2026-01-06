/**
 * Attestation API Routes
 *
 * POST /api/v2/attestations - Create a new attestation request
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { CreateAttestationCommand } from '@/application/sponsorship'
import {
  requireAuth,
  createdResponse,
  handleError,
  validateBody,
  uuidSchema,
} from '../_shared'
import { z } from 'zod'

const createSchema = z.object({
  sponsorshipId: uuidSchema,
  documentId: uuidSchema,
  expiresInDays: z.number().int().min(1).max(30).default(7),
})

/**
 * POST /api/v2/attestations
 *
 * Create a new attestation request for a sponsor to sign a document.
 * Only students can create attestation requests.
 */
export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    const body = await req.json()
    const data = validateBody(createSchema, body)

    const mediator = await getMediator()
    const result = await mediator.send(
      new CreateAttestationCommand(
        data.sponsorshipId,
        data.documentId,
        user.id, // requestedBy
        data.expiresInDays
      )
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return createdResponse({ id: result.value })
  } catch (error) {
    return handleError(error)
  }
}
