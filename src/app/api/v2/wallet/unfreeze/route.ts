/**
 * Wallet Unfreeze API Route
 *
 * POST /api/v2/wallet/unfreeze - Unfreeze a user's wallet
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { UnfreezeWalletCommand } from '@/application/payment'
import {
  requireRole,
  successResponse,
  handleError,
  validateBody,
  uuidSchema,
} from '../../_shared'
import { z } from 'zod'

const unfreezeWalletSchema = z.object({
  userId: uuidSchema,
})

/**
 * POST /api/v2/wallet/unfreeze
 *
 * Unfreeze a frozen wallet (resumes operations).
 * Admin only operation.
 */
export async function POST(req: NextRequest) {
  try {
    // Admin only operation
    const admin = await requireRole(req, 'admin')
    const body = await req.json()
    const data = validateBody(unfreezeWalletSchema, body)

    const mediator = await getMediator()
    const result = await mediator.send(
      new UnfreezeWalletCommand(
        data.userId,
        admin.id
      )
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse({ message: 'Wallet unfrozen successfully' })
  } catch (error) {
    return handleError(error)
  }
}
