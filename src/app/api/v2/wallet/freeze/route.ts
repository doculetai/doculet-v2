/**
 * Wallet Freeze API Route
 *
 * POST /api/v2/wallet/freeze - Freeze a user's wallet
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { FreezeWalletCommand } from '@/application/payment'
import {
  requireRole,
  successResponse,
  handleError,
  validateBody,
  uuidSchema,
} from '../../_shared'
import { z } from 'zod'

const freezeWalletSchema = z.object({
  userId: uuidSchema,
  reason: z.string().min(1, 'Reason is required').max(500),
})

/**
 * POST /api/v2/wallet/freeze
 *
 * Freeze a user's wallet (suspends all operations).
 * Admin only operation.
 */
export async function POST(req: NextRequest) {
  try {
    // Admin only operation
    const admin = await requireRole(req, 'admin')
    const body = await req.json()
    const data = validateBody(freezeWalletSchema, body)

    const mediator = await getMediator()
    const result = await mediator.send(
      new FreezeWalletCommand(
        data.userId,
        data.reason,
        admin.id
      )
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse({ message: 'Wallet frozen successfully' })
  } catch (error) {
    return handleError(error)
  }
}
