/**
 * Admin Credit Packages API Route
 *
 * POST /api/v2/admin/credits/packages - Create a new credit package
 * GET  /api/v2/admin/credits/packages - List all credit packages (including inactive)
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { CreateCreditPackageCommand, GetCreditPackagesQuery } from '@/application/payment'
import {
  requireAuth,
  requireRole,
  createdResponse,
  successResponse,
  handleError,
  validateBody,
} from '../../../_shared'
import { z } from 'zod'

// Request body schema for creating a package
const createPackageSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  credits: z.number().int().positive('Credits must be positive'),
  priceKobo: z.number().int().positive('Price must be positive'),
  features: z.array(z.string()).default([]),
  bulkDiscountPercentage: z.number().int().min(0).max(100).optional(),
  promotionalPriceKobo: z.number().int().positive().optional(),
  promotionalExpiresAt: z.string().datetime().optional(),
})

/**
 * POST /api/v2/admin/credits/packages
 *
 * Create a new credit package.
 * Requires admin role.
 */
export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    await requireRole(req, 'admin')
    const body = validateBody(createPackageSchema, await req.json())

    const mediator = await getMediator()
    const result = await mediator.send(
      new CreateCreditPackageCommand(
        body.name,
        body.credits,
        body.priceKobo,
        body.features,
        String(user.id), // Ensure user.id is a string
        body.bulkDiscountPercentage,
        body.promotionalPriceKobo,
        body.promotionalExpiresAt ? new Date(body.promotionalExpiresAt) : undefined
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

/**
 * GET /api/v2/admin/credits/packages
 *
 * Get all credit packages (including inactive).
 * Requires admin role.
 */
export async function GET(req: NextRequest) {
  try {
    await requireAuth(req)
    await requireRole(req, 'admin')

    const mediator = await getMediator()
    const result = await mediator.query(new GetCreditPackagesQuery(false)) // Include inactive

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse(result.value)
  } catch (error) {
    return handleError(error)
  }
}

