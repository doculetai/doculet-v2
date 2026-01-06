/**
 * Wallet Funding API Routes
 *
 * POST /api/v2/wallet/fund - Initialize wallet funding via Paystack
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { InitializeWalletFundingCommand } from '@/application/payment'
import {
  requireVerifiedEmail,
  successResponse,
  handleError,
  validateBody,
  initializeWalletFundingSchema,
} from '../../_shared'

/**
 * POST /api/v2/wallet/fund
 *
 * Initialize a wallet funding transaction via Paystack.
 * Returns payment URL for redirect to complete payment.
 */
export async function POST(req: NextRequest) {
  try {
    // Require verified email for financial operations
    const user = await requireVerifiedEmail(req)
    const body = await req.json()
    const data = validateBody(initializeWalletFundingSchema, body)

    const mediator = await getMediator()
    const result = await mediator.send(
      new InitializeWalletFundingCommand(
        user.id,
        user.email,
        data.amountKobo,
        data.callbackUrl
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
