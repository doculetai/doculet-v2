/**
 * Pending Transactions API Route
 *
 * GET /api/v2/transactions/pending - Get pending transactions
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { GetPendingTransactionsQuery } from '@/application/payment'
import {
  requireAuth,
  successResponse,
  handleError,
} from '../../_shared'

/**
 * GET /api/v2/transactions/pending
 *
 * Get pending transactions for the current user.
 */
export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req)

    const mediator = await getMediator()
    const result = await mediator.query(
      new GetPendingTransactionsQuery(user.id)
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse({ transactions: result.value })
  } catch (error) {
    return handleError(error)
  }
}
