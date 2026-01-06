/**
 * Public Share Link API Routes
 *
 * GET  /api/v2/public/share/[token] - Get shared document details
 * POST /api/v2/public/share/[token]/access - Validate password and get access
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { GetShareLinkQuery, RecordShareLinkAccessCommand } from '@/application/document'
import type { ShareLinkDTO } from '@/application/document/dto'
import {
  successResponse,
  handleError,
  notFoundResponse,
  badRequestResponse,
  validateParams,
  validateBody,
} from '../../../_shared'
import { z } from 'zod'

const paramsSchema = z.object({
  token: z.string().min(1),
})

const accessSchema = z.object({
  password: z.string().optional(),
  viewerEmail: z.string().email().optional(),
})

interface RouteContext {
  params: Promise<{ token: string }>
}

/**
 * Response type for public share link access
 */
interface PublicShareLinkResponse {
  documentId: string
  documentName: string | null
  documentType: string
  sharedBy: string
  expiresAt: string | null
  passwordProtected: boolean
  accessCount: number
  maxAccess: number | null
  showVerificationBadge: boolean
  showTrustScore: boolean
  showDocumentDetails: boolean
  isAuthenticated?: boolean
}

/**
 * GET /api/v2/public/share/[token]
 *
 * Get public share link details (metadata only, no document content without auth)
 */
export async function GET(_req: NextRequest, context: RouteContext) {
  try {
    const { token } = validateParams(paramsSchema, await context.params)

    const mediator = await getMediator()
    const result = await mediator.query(new GetShareLinkQuery(token))

    if (Result.isErr(result)) {
      if (result.error.code === 'HANDLER_NOT_FOUND') {
        return notFoundResponse('Share link')
      }
      if (result.error.code === 'CONFLICT') {
        // Link revoked or expired
        return badRequestResponse(result.error.message)
      }
      return handleError(result.error)
    }

    const shareLink = result.value as ShareLinkDTO

    // Return public-safe data
    const response: PublicShareLinkResponse = {
      documentId: shareLink.documentId,
      documentName: null, // Don't expose until authenticated
      documentType: 'Document', // Generic type until authenticated
      sharedBy: shareLink.createdBy,
      expiresAt: shareLink.expiresAt,
      passwordProtected: shareLink.requiresPassword,
      accessCount: shareLink.viewCount,
      maxAccess: shareLink.maxViews,
      showVerificationBadge: shareLink.showVerificationBadge,
      showTrustScore: shareLink.showTrustScore,
      showDocumentDetails: shareLink.showDocumentDetails,
    }

    return successResponse(response)
  } catch (error) {
    return handleError(error)
  }
}

/**
 * POST /api/v2/public/share/[token]
 *
 * Validate password and record access to get full document details
 */
export async function POST(req: NextRequest, context: RouteContext) {
  try {
    const { token } = validateParams(paramsSchema, await context.params)
    const body = await req.json()
    const data = validateBody(accessSchema, body)

    const mediator = await getMediator()

    // First check the share link with access credentials
    const shareLinkResult = await mediator.query(
      new GetShareLinkQuery(token, {
        viewerEmail: data.viewerEmail,
        password: data.password,
      })
    )

    if (Result.isErr(shareLinkResult)) {
      if (shareLinkResult.error.code === 'HANDLER_NOT_FOUND') {
        return notFoundResponse('Share link')
      }
      if (shareLinkResult.error.code === 'APP_VALIDATION_ERROR') {
        return badRequestResponse(shareLinkResult.error.message)
      }
      if (shareLinkResult.error.code === 'APP_UNAUTHORIZED') {
        return badRequestResponse(shareLinkResult.error.message)
      }
      return handleError(shareLinkResult.error)
    }

    // Record the access
    const viewerIp = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || undefined
    const userAgent = req.headers.get('user-agent') || undefined

    const accessResult = await mediator.send(
      new RecordShareLinkAccessCommand(token, data.viewerEmail, viewerIp, userAgent)
    )

    if (Result.isErr(accessResult)) {
      // Don't fail the request if recording access fails, just log it
      console.error('Failed to record share link access:', accessResult.error.message)
    }

    const shareLink = shareLinkResult.value as ShareLinkDTO

    // Return authenticated response with more details
    const response: PublicShareLinkResponse = {
      documentId: shareLink.documentId,
      documentName: shareLink.name,
      documentType: 'Document', // Would need document lookup for actual type
      sharedBy: shareLink.createdBy,
      expiresAt: shareLink.expiresAt,
      passwordProtected: shareLink.requiresPassword,
      accessCount: shareLink.viewCount + 1, // Include this access
      maxAccess: shareLink.maxViews,
      showVerificationBadge: shareLink.showVerificationBadge,
      showTrustScore: shareLink.showTrustScore,
      showDocumentDetails: shareLink.showDocumentDetails,
      isAuthenticated: true,
    }

    return successResponse(response)
  } catch (error) {
    return handleError(error)
  }
}
