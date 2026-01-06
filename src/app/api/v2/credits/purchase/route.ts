/**
 * Purchase Credits API Route
 *
 * POST /api/v2/credits/purchase - Purchase credits from a package
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { PurchaseCreditsCommand } from '@/application/payment'
import {
  requireVerifiedEmail,
  createdResponse,
  handleError,
  validateBody,
} from '@/app/api/v2/_shared'
import { z } from 'zod'

// Request body schema
const purchaseCreditsSchema = z.object({
  packageId: z.string().uuid('Invalid package ID'),
  paymentMethod: z.enum(['card', 'bank_transfer', 'ussd', 'qr', 'mobile_money', 'bank']).default('card'),
  email: z.string().email('Invalid email address'),
})

/**
 * POST /api/v2/credits/purchase
 *
 * Purchase credits from a credit package.
 * Returns payment authorization URL for PayStack.
 */
export async function POST(req: NextRequest) {
  try {
    const user = await requireVerifiedEmail(req)
    const body = validateBody(purchaseCreditsSchema, await req.json())

    const mediator = await getMediator()
    const result = await mediator.send(
      new PurchaseCreditsCommand(
        user.id,
        body.packageId,
        body.paymentMethod,
        body.email
      )
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return createdResponse(result.value)
  } catch (error) {
    return handleError(error)
  }
}

