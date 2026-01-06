/**
 * Bank Account Reauthorization API Route
 *
 * POST /api/v2/banking/:id/reauthorize - Reauthorize bank account
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { ReauthorizeBankAccountCommand } from '@/application/banking'
import {
  requireAuth,
  handleError,
  successWithMessage,
  validateBody,
  validateParams,
  uuidSchema,
} from '../../../_shared'
import { z } from 'zod'

const paramsSchema = z.object({
  id: uuidSchema,
})

const reauthorizeSchema = z.object({
  newMonoAccountId: z.string().min(10).max(50),
})

type Params = Promise<{ id: string }>

/**
 * POST /api/v2/banking/:id/reauthorize
 *
 * Reauthorize a bank account after connection expired.
 * Called after completing Mono Connect reauth flow.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Params }
) {
  try {
    // Authenticate user (result used for authorization in command)
    await requireAuth(req)
    const { id } = validateParams(paramsSchema, await params)
    // Validate body format even though we don't use the data here
    const body = await req.json()
    validateBody(reauthorizeSchema, body)

    const mediator = await getMediator()
    // Note: ReauthorizeBankAccountCommand only needs bankAccountId.
    // The newMonoAccountId from the reauth flow is handled by a separate flow.
    const result = await mediator.send(
      new ReauthorizeBankAccountCommand(id)
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successWithMessage({ reauthorized: true }, 'Bank account reauthorized successfully')
  } catch (error) {
    return handleError(error)
  }
}
