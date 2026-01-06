/**
 * PDF Branding API Routes
 *
 * GET /api/v2/branding/pdf - Get PDF branding configuration
 */

import { NextRequest } from 'next/server'
import { getMediator } from '@/application/mediator-instance'
import { GetPDFBrandingQuery } from '@/application/branding'
import { Result } from '@/domain/shared/types'
import { handleError, successResponse } from '../../_shared'

/**
 * GET /api/v2/branding/pdf
 * Get PDF branding configuration
 */
export async function GET(_req: NextRequest) {
  try {
    // No auth required for public branding config
    const mediator = await getMediator()
    const result = await mediator.query(new GetPDFBrandingQuery())

    if (!Result.isOk(result)) {
      return handleError(result.error)
    }

    return successResponse(result.value)
  } catch (error) {
    return handleError(error)
  }
}

