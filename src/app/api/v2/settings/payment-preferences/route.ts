/**
 * Payment Preferences API Route
 *
 * GET  /api/v2/settings/payment-preferences - Get user's payment preferences
 * PUT  /api/v2/settings/payment-preferences - Update user's payment preferences
 */

import { NextRequest } from 'next/server'
import { requireAuth, successResponse, handleError, validateBody } from '../../_shared'
import { z } from 'zod'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { GetPaymentPreferencesQuery, UpdatePaymentPreferencesCommand } from '@/application/settings'

// Validation schema
const paymentPreferencesSchema = z.object({
  defaultPaymentMethod: z.enum(['card', 'bank_transfer', 'ussd', 'qr', 'mobile_money', 'bank']).optional(),
  autoRenewal: z.boolean().optional(),
  emailReceipts: z.boolean().optional(),
  savePaymentMethods: z.boolean().optional(),
})

/**
 * GET /api/v2/settings/payment-preferences
 *
 * Get user's payment preferences.
 */
export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    const mediator = await getMediator()

    const query = new GetPaymentPreferencesQuery(user.id)
    const result = await mediator.query(query)

    if (!Result.isOk(result)) {
      return handleError(result.error)
    }

    return successResponse(result.value)
  } catch (error) {
    return handleError(error)
  }
}

/**
 * PUT /api/v2/settings/payment-preferences
 *
 * Update user's payment preferences.
 */
export async function PUT(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    const body = validateBody(paymentPreferencesSchema, await req.json())
    const mediator = await getMediator()

    const command = new UpdatePaymentPreferencesCommand(user.id, body)
    const result = await mediator.send(command)

    if (!Result.isOk(result)) {
      return handleError(result.error)
    }

    return successResponse(result.value)
  } catch (error) {
    return handleError(error)
  }
}

