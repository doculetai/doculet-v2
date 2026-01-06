/**
 * Accounts Needing Reauth API Route
 *
 * GET /api/v2/banking/needs-reauth - Get accounts needing reauthorization
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { GetAccountsNeedingReauthQuery } from '@/application/banking'
import {
  requireAuth,
  handleError,
  successResponse,
  validateQuery,
} from '../../_shared'
import { z } from 'zod'

const querySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(100),
})

/**
 * GET /api/v2/banking/needs-reauth
 *
 * Lists bank accounts that need reauthorization.
 * This is useful for showing users which accounts need attention.
 */
export async function GET(req: NextRequest) {
  try {
    await requireAuth(req)
    const query = validateQuery(querySchema, req.nextUrl.searchParams)

    const mediator = await getMediator()
    const result = await mediator.query(
      new GetAccountsNeedingReauthQuery(query.limit)
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse({ accounts: result.value })
  } catch (error) {
    return handleError(error)
  }
}
