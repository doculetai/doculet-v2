/**
 * Email Signature API Routes
 *
 * POST /api/v2/branding/signature - Generate email signature
 */

import { NextRequest, NextResponse } from 'next/server'
import { getMediator } from '@/application/mediator-instance'
import { GetEmailSignatureQuery } from '@/application/branding'
import { Result } from '@/domain/shared/types'
import { handleError, successResponse } from '../../_shared'

/**
 * POST /api/v2/branding/signature
 * Generate email signature
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { userName, userTitle, userEmail, userPhone } = body

    if (!userName) {
      return NextResponse.json({ error: 'userName is required' }, { status: 400 })
    }

    const mediator = await getMediator()
    const query = new GetEmailSignatureQuery(
      userName,
      userTitle,
      userEmail,
      userPhone,
      req.headers.get('x-correlation-id') ?? undefined
    )

    const result = await mediator.query(query)

    if (!Result.isOk(result)) {
      return handleError(result.error)
    }

    return successResponse(result.value)
  } catch (error) {
    return handleError(error)
  }
}

