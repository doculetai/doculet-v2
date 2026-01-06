/**
 * Bank Statement Detail API Route
 *
 * GET /api/v2/banking/statements/:id - Get a specific bank statement
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { GetBankStatementByIdQuery } from '@/application/banking'
import {
  requireAuth,
  handleError,
  successResponse,
  badRequestResponse,
  validateParams,
  validateQuery,
  uuidSchema,
} from '../../../_shared'
import { z } from 'zod'

const paramsSchema = z.object({
  id: uuidSchema,
})

const querySchema = z.object({
  bankAccountId: uuidSchema,
})

type Params = Promise<{ id: string }>

/**
 * GET /api/v2/banking/statements/:id
 *
 * Get detailed information about a specific bank statement.
 * Requires bankAccountId query parameter for authorization.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Params }
) {
  try {
    const user = await requireAuth(req)
    const { id: statementId } = validateParams(paramsSchema, await params)

    // bankAccountId is required for authorization
    let bankAccountId: string
    try {
      const query = validateQuery(querySchema, req.nextUrl.searchParams)
      bankAccountId = query.bankAccountId
    } catch {
      return badRequestResponse('bankAccountId query parameter is required')
    }

    const mediator = await getMediator()
    const result = await mediator.query(
      new GetBankStatementByIdQuery(
        bankAccountId,
        statementId,
        user.id
      )
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse(result.value)
  } catch (error) {
    return handleError(error)
  }
}
