/**
 * Activate Credit Package API Route
 *
 * POST /api/v2/admin/credits/packages/[id]/activate - Activate a credit package
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { ActivateCreditPackageCommand } from '@/application/payment'
import {
  requireAuth,
  requireRole,
  successResponse,
  handleError,
  validateParams,
} from '../../../../../_shared'
import { z } from 'zod'

// Path params schema
const packageParamsSchema = z.object({
  id: z.string().uuid('Invalid package ID'),
})

/**
 * POST /api/v2/admin/credits/packages/[id]/activate
 *
 * Activate a credit package, making it available for purchase.
 * Requires admin role.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAuth(req)
    await requireRole(req, 'admin')
    const { id } = validateParams(packageParamsSchema, await params)

    const mediator = await getMediator()
    const result = await mediator.send(new ActivateCreditPackageCommand(id))

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse({ success: true })
  } catch (error) {
    return handleError(error)
  }
}

