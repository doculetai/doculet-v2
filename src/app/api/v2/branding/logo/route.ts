/**
 * Logo API Routes
 *
 * GET /api/v2/branding/logo - Get logo for context
 * POST /api/v2/branding/logo - Upload logo (admin only)
 * DELETE /api/v2/branding/logo - Delete logo (admin only)
 */

import { NextRequest, NextResponse } from 'next/server'
import { getMediator } from '@/application/mediator-instance'
import { GetLogoForContextQuery, UploadLogoCommand } from '@/application/branding'
import { LogoVariant } from '@/domain/shared/branding/value-objects/logo-spec'
import type { BrandingContextType } from '@/domain/shared/branding/value-objects/branding-context'
import { Result } from '@/domain/shared/types'
import { handleError, successResponse, requireRole } from '../../_shared'

/**
 * GET /api/v2/branding/logo
 * Get logo for a specific context and location
 */
export async function GET(req: NextRequest) {
  try {
    const searchParams = req.nextUrl.searchParams
    const context = searchParams.get('context') ?? 'marketing'
    const location = (searchParams.get('location') ?? 'header') as 'header' | 'footer' | 'sidebar'
    const route = searchParams.get('route') ?? undefined

    // Try to get logo from branding system, fall back to defaults
    try {
      const mediator = await getMediator()
      const query = new GetLogoForContextQuery(context, location, route)
      const result = await mediator.query(query)

      if (Result.isOk(result)) {
        return successResponse(result.value)
      }
    } catch {
      // Fall through to default
    }

    // Return default logo configuration if branding system fails
    return successResponse({
      src: '/logo.svg',
      alt: 'Doculet',
      width: 120,
      height: 32,
      context,
      location,
    })
  } catch (error) {
    return handleError(error)
  }
}

/**
 * POST /api/v2/branding/logo
 * Upload logo (admin only)
 */
export async function POST(req: NextRequest) {
  try {
    await requireRole(req, 'admin')

    const formData = await req.formData()
    const file = formData.get('file') as File | null
    const variant = (formData.get('variant') as string) ?? LogoVariant.DEFAULT
    const context = formData.get('context') as string | null

    if (!file) {
      return NextResponse.json({ error: 'File is required' }, { status: 400 })
    }

    const buffer = Buffer.from(await file.arrayBuffer())

    const mediator = await getMediator()
    const command = new UploadLogoCommand(
      {
        buffer,
        mimeType: file.type,
        originalName: file.name,
      },
      variant as LogoVariant,
      context ? (context as BrandingContextType) : undefined,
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

