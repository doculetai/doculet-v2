/**
 * Document Share Link API Routes
 *
 * POST   /api/v2/documents/[id]/share - Create share link
 * GET    /api/v2/documents/[id]/share - Get share link details
 * DELETE /api/v2/documents/[id]/share - Revoke share link
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import {
  CreateShareLinkCommand,
  RevokeShareLinkCommand,
  GetShareLinkQuery,
} from '@/application/document'
import {
  requireAuth,
  successResponse,
  createdResponse,
  noContentResponse,
  handleError,
  notFoundResponse,
  validateParams,
  validateBody,
  uuidSchema,
} from '../../../_shared'
import { z } from 'zod'

const paramsSchema = z.object({
  id: uuidSchema,
})

const createShareLinkSchema = z.object({
  expiresInHours: z.number().int().min(1).max(720).optional(), // Max 30 days
  maxAccessCount: z.number().int().min(1).max(100).optional(),
  requiresPassword: z.boolean().optional(),
  password: z.string().min(6).max(50).optional(),
  allowedEmails: z.array(z.string().email()).max(10).optional(),
})

const revokeShareLinkSchema = z.object({
  token: z.string().min(1),
})

interface RouteContext {
  params: Promise<{ id: string }>
}

/**
 * POST /api/v2/documents/[id]/share
 *
 * Create a new share link for a document.
 */
export async function POST(req: NextRequest, context: RouteContext) {
  try {
    const user = await requireAuth(req)
    const { id } = validateParams(paramsSchema, await context.params)
    const body = await req.json()
    const data = validateBody(createShareLinkSchema, body)

    // Convert expiresInHours to expiresAt Date
    const expiresAt = data.expiresInHours
      ? new Date(Date.now() + data.expiresInHours * 60 * 60 * 1000)
      : undefined

    const mediator = await getMediator()
    const result = await mediator.send(
      new CreateShareLinkCommand(
        id,
        user.id,
        undefined, // name
        {
          expiresAt,
          maxViews: data.maxAccessCount,
          requiresPassword: data.requiresPassword,
          password: data.password,
          allowedDomains: data.allowedEmails?.map((email) => email.split('@')[1]).filter((d): d is string => Boolean(d)),
        }
      )
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    // Result is CreateShareLinkResult with shareLinkId and token
    const value = result.value as { shareLinkId: string; token: string }
    return createdResponse({
      shareLinkId: value.shareLinkId,
      token: value.token,
    })
  } catch (error) {
    return handleError(error)
  }
}

/**
 * GET /api/v2/documents/[id]/share
 *
 * Get share link details for a document.
 */
export async function GET(req: NextRequest, context: RouteContext) {
  try {
    await requireAuth(req)
    await context.params // validate params exist
    const token = req.nextUrl.searchParams.get('token')

    if (!token) {
      return notFoundResponse('Share link')
    }

    const mediator = await getMediator()
    const result = await mediator.query(new GetShareLinkQuery(token))

    if (Result.isErr(result)) {
      if (result.error.code === 'HANDLER_NOT_FOUND') {
        return notFoundResponse('Share link')
      }
      return handleError(result.error)
    }

    return successResponse(result.value)
  } catch (error) {
    return handleError(error)
  }
}

/**
 * DELETE /api/v2/documents/[id]/share
 *
 * Revoke a share link.
 */
export async function DELETE(req: NextRequest, context: RouteContext) {
  try {
    const user = await requireAuth(req)
    const { id } = validateParams(paramsSchema, await context.params)
    const body = await req.json()
    const { token } = validateBody(revokeShareLinkSchema, body)

    const mediator = await getMediator()
    const result = await mediator.send(new RevokeShareLinkCommand(id, token, user.id))

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return noContentResponse()
  } catch (error) {
    return handleError(error)
  }
}
