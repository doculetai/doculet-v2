/**
 * Favicon API Routes
 *
 * GET /api/v2/branding/favicon - Get favicon metadata
 * POST /api/v2/branding/favicon - Upload favicon (admin only)
 */

import { NextRequest, NextResponse } from 'next/server'
import { getMediator } from '@/application/mediator-instance'
import { GetFaviconMetadataQuery, UploadFaviconCommand } from '@/application/branding'
import { Result } from '@/domain/shared/types'
import { handleError, successResponse, requireRole } from '../../_shared'

/**
 * GET /api/v2/branding/favicon
 * Get favicon metadata
 */
export async function GET(_req: NextRequest) {
  try {
    const mediator = await getMediator()
    const query = new GetFaviconMetadataQuery()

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
 * POST /api/v2/branding/favicon
 * Upload favicon (admin only)
 */
export async function POST(req: NextRequest) {
  try {
    await requireRole(req, 'admin')

    const formData = await req.formData()
    const file = formData.get('file') as File | null

    if (!file) {
      return NextResponse.json({ error: 'File is required' }, { status: 400 })
    }

    const buffer = Buffer.from(await file.arrayBuffer())

    // Parse sizes from form data or use defaults
    const sizesParam = formData.get('sizes') as string | null
    const sizes = sizesParam
      ? JSON.parse(sizesParam)
      : [
          { width: 16, height: 16 },
          { width: 32, height: 32 },
          { width: 192, height: 192 },
          { width: 512, height: 512 },
        ]

    const mediator = await getMediator()
    const command = new UploadFaviconCommand(
      {
        buffer,
        mimeType: file.type,
        originalName: file.name,
      },
      sizes,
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

