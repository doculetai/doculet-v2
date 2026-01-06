/**
 * Bank Account Balance Sync API Route
 *
 * POST /api/v2/banking/:id/balance - Sync bank account balance
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { SyncBankBalanceCommand } from '@/application/banking'
import {
  requireAuth,
  handleError,
  successWithMessage,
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
 * POST /api/v2/banking/:id/balance
 *
 * Sync the bank account balance from Mono.
 * This is typically called after fetching fresh balance from Mono API.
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

    return successWithMessage({ synced: true }, 'Balance synced successfully')
  } catch (error) {
    return handleError(error)
  }
}
