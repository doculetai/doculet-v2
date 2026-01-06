/**
 * Branding Configuration API Routes
 *
 * GET /api/v2/branding - Get branding configuration
 * PUT /api/v2/branding - Update branding configuration (admin only)
 */

import { NextRequest } from 'next/server'
import { getMediator } from '@/application/mediator-instance'
import { GetBrandingConfigQuery, UpdateBrandingConfigCommand } from '@/application/branding'
import { Result } from '@/domain/shared/types'
import { handleError, successResponse, requireRole } from '../_shared'

/**
 * GET /api/v2/branding
 * Get branding configuration
 */
export async function GET(_req: NextRequest) {
  try {
    // No auth required for public branding config
    const mediator = await getMediator()
    const result = await mediator.query(new GetBrandingConfigQuery())

    if (!Result.isOk(result)) {
      return handleError(result.error)
    }

    return successResponse(result.value)
  } catch (error) {
    return handleError(error)
  }
}

/**
 * PUT /api/v2/branding
 * Update branding configuration (admin only)
 */
export async function PUT(req: NextRequest) {
  try {
    await requireRole(req, 'admin')

    const body = await req.json()

    const mediator = await getMediator()
    const command = new UpdateBrandingConfigCommand(
      body.colors,
      body.fonts,
      body.logoBasePath,
      req.headers.get('x-correlation-id') ?? undefined
    )

    const result = await mediator.send(command)

    if (!Result.isOk(result)) {
      return handleError(result.error)
    }

    return successResponse(result.value)
  } catch (error) {
    return handleError(error)
  }
}

