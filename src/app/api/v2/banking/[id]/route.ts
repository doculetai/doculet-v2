/**
 * Bank Account Detail API Routes
 *
 * GET    /api/v2/banking/:id - Get bank account details
 * DELETE /api/v2/banking/:id - Disconnect bank account
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import {
  GetBankAccountByIdQuery,
  DisconnectBankAccountCommand,
} from '@/application/banking'
import {
  requireAuth,
  handleError,
  successResponse,
  noContentResponse,
  validateBody,
  validateParams,
  uuidSchema,
  disconnectBankAccountSchema,
} from '../../_shared'
import { z } from 'zod'

const paramsSchema = z.object({
  id: uuidSchema,
})

type Params = Promise<{ id: string }>

/**
 * GET /api/v2/banking/:id
 *
 * Get detailed information about a specific bank account.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Params }
) {
  try {
    const user = await requireAuth(req)
    const { id } = validateParams(paramsSchema, await params)

    const mediator = await getMediator()
    const result = await mediator.query(
      new GetBankAccountByIdQuery(id, user.id)
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse(result.value)
  } catch (error) {
    return handleError(error)
  }
}

/**
 * DELETE /api/v2/banking/:id
 *
 * Disconnect a bank account. This is a soft delete - the account
 * remains in the system but is marked as disconnected.
 */
export async function DELETE(
  req: NextRequest,
  { params }: { params: Params }
) {
  try {
    const user = await requireAuth(req)
    const { id } = validateParams(paramsSchema, await params)

    // Optional reason for disconnection
    let reason: string | undefined
    try {
      const body = await req.json()
      const data = validateBody(disconnectBankAccountSchema, body)
      reason = data.reason
    } catch {
      // Body is optional
    }

    const mediator = await getMediator()
    const result = await mediator.send(
      new DisconnectBankAccountCommand(id, user.id, reason)
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return noContentResponse()
  } catch (error) {
    return handleError(error)
  }
}
