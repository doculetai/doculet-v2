/**
 * Wallet Debit API Route
 *
 * POST /api/v2/wallet/debit - Debit credits from wallet
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { DebitWalletCommand } from '@/application/payment'
import {
  requireRole,
  successResponse,
  handleError,
  validateBody,
  debitCreditsSchema,
} from '../../_shared'
import { z } from 'zod'

// Extended schema for debit with transaction details
const debitWalletSchema = debitCreditsSchema.extend({
  userId: z.string().uuid('Invalid user ID format'),
  transactionType: z.enum(['credit', 'debit', 'reserve', 'release']).default('debit'),
  transactionId: z.string().uuid('Invalid transaction ID format'),
})

/**
 * POST /api/v2/wallet/debit
 *
 * Debit credits from a user's wallet.
 * Admin only operation.
 */
export async function POST(req: NextRequest) {
  try {
    // Admin only operation
    await requireRole(req, 'admin')
    const body = await req.json()
    const data = validateBody(debitWalletSchema, body)

    const mediator = await getMediator()
    const result = await mediator.send(
      new DebitWalletCommand(
        data.userId,
        data.amountKobo,
        data.reason,
        data.transactionType,
        data.transactionId
      )
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse({ message: 'Wallet debited successfully' })
  } catch (error) {
    return handleError(error)
  }
}
