/**
 * Verification API Routes
 *
 * GET  /api/v2/verifications - List verifications
 * POST /api/v2/verifications - Start a new verification
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import {
  GetDocumentVerificationsQuery,
  GetUserVerificationsQuery,
  StartVerificationCommand,
} from '@/application/verification'
import {
  requireAuth,
  successResponse,
  createdResponse,
  handleError,
  validateBody,
  validateQuery,
  paginationSchema,
  startVerificationSchema,
} from '../_shared'
import { z } from 'zod'

// Query schema for listing verifications
const listVerificationsSchema = paginationSchema.extend({
  documentId: z.string().uuid().optional(),
  status: z.enum(['pending', 'in_progress', 'passed', 'failed', 'expired', 'manual_review']).optional(),
  tier: z.enum(['ai_only', 'bank_confirmed', 'full']).optional(),
})

/**
 * GET /api/v2/verifications
 *
 * List verifications. Users see their own verifications, optionally filtered by document.
 */
export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    const params = validateQuery(listVerificationsSchema, req.nextUrl.searchParams)

    const mediator = await getMediator()

    // If documentId provided, get verifications for that document
    if (params.documentId) {
      const result = await mediator.query(
        new GetDocumentVerificationsQuery(params.documentId, user.id)
      )

      if (Result.isErr(result)) {
        return handleError(result.error)
      }

      const verifications = result.value as unknown[]
      return successResponse({
        items: verifications,
        total: verifications.length,
        page: 1,
        limit: verifications.length,
        hasMore: false,
      })
    }

    // Get all verifications for the current user
    const result = await mediator.query(
      new GetUserVerificationsQuery(
        user.id,
        params.page,
        params.limit,
        params.status
      )
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse(result.value)
  } catch (error) {
    return handleError(error)
  }
}

/**
 * POST /api/v2/verifications
 *
 * Start a new verification process for a document.
 */
export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    const body = await req.json()
    const data = validateBody(startVerificationSchema, body)

    const mediator = await getMediator()
    const result = await mediator.send(
      new StartVerificationCommand(
        data.documentId,
        user.id,
        data.tier
      )
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return createdResponse({ id: result.value })
  } catch (error) {
    return handleError(error)
  }
}
