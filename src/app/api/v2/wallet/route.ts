/**
 * Wallet API Routes
 *
 * GET  /api/v2/wallet - Get current user's wallet
 * POST /api/v2/wallet - Create wallet for current user (if not exists)
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import {
  GetWalletByUserIdQuery,
  CreateWalletCommand,
} from '@/application/payment'
import {
  requireAuth,
  successResponse,
  createdResponse,
  handleError,
} from '../_shared'

/**
 * GET /api/v2/wallet
 *
 * Get the current user's wallet details including balance,
 * free verification quota, and active reservations count.
 */
export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req)

    const mediator = await getMediator()
    const result = await mediator.query(
      new GetWalletByUserIdQuery(user.id)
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
 * POST /api/v2/wallet
 *
 * Create a wallet for the current user if one doesn't exist.
 * Returns the wallet ID on success.
 */
export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req)

    const mediator = await getMediator()
    const result = await mediator.send(
      new CreateWalletCommand(user.id)
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return createdResponse({ walletId: result.value })
  } catch (error) {
    return handleError(error)
  }
}
