/**
 * Admin Credit Package by ID API Route
 *
 * PUT /api/v2/admin/credits/packages/[id] - Update a credit package
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { UpdateCreditPackageCommand } from '@/application/payment'
import {
  requireAuth,
  requireRole,
  successResponse,
  handleError,
  validateBody,
  validateParams,
} from '../../../../_shared'
import { z } from 'zod'

// Path params schema
const packageParamsSchema = z.object({
  id: z.string().uuid('Invalid package ID'),
})

// Request body schema for updating a package
const updatePackageSchema = z.object({
  name: z.string().min(1).optional(),
  credits: z.number().int().positive().optional(),
  priceKobo: z.number().int().positive().optional(),
  features: z.array(z.string()).optional(),
  bulkDiscountPercentage: z.number().int().min(0).max(100).optional(),
  promotionalPriceKobo: z.number().int().positive().optional(),
  promotionalExpiresAt: z.string().datetime().optional().nullable(),
})

/**
 * PUT /api/v2/admin/credits/packages/[id]
 *
 * Update a credit package.
 * Requires admin role.
 */
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAuth(req)
    await requireRole(req, 'admin')
    const { id } = validateParams(packageParamsSchema, await params)
    const body = validateBody(updatePackageSchema, await req.json())

    const mediator = await getMediator()
    const result = await mediator.send(
      new UpdateCreditPackageCommand(
        id,
        body.name,
        body.credits,
        body.priceKobo,
        body.features,
        body.bulkDiscountPercentage,
        body.promotionalPriceKobo,
        body.promotionalExpiresAt ? new Date(body.promotionalExpiresAt) : undefined
      )
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse({ success: true })
  } catch (error) {
    return handleError(error)
  }
}

