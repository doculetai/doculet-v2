/**
 * Sync Bank Balance API Route
 *
 * POST /api/v2/banking/:id/sync-balance - Sync bank account balance
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { SyncBankBalanceCommand } from '@/application/banking'
import {
  requireAuth,
  handleError,
  successResponse,
  validateBody,
  validateParams,
  uuidSchema,
  syncBankBalanceSchema,
} from '../../../_shared'
import { z } from 'zod'

const paramsSchema = z.object({
  id: uuidSchema,
})

type Params = Promise<{ id: string }>

/**
 * POST /api/v2/banking/:id/sync-balance
 *
 * Updates the balance for a specific bank account.
 * Called after fetching balance from Mono API.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Params }
) {
  try {
    await requireAuth(req)
    const { id } = validateParams(paramsSchema, await params)
    const body = await req.json()
    const data = validateBody(syncBankBalanceSchema, body)

    const mediator = await getMediator()
    const result = await mediator.send(
      new SyncBankBalanceCommand(
        id,
        data.amount,
        data.currency,
        data.availableBalance,
        data.ledgerBalance
      )
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse({ synced: true })
  } catch (error) {
    return handleError(error)
  }
}
