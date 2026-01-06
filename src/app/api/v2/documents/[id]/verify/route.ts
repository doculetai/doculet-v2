/**
 * Document Verification API Routes
 *
 * POST /api/v2/documents/[id]/verify - Mark document as verified (admin only)
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import {
  RejectDocumentCommand,
  GetDocumentByIdQuery,
} from '@/application/document'
import {
  requireRole,
  successResponse,
  handleError,
  validateParams,
  validateBody,
  uuidSchema,
} from '../../../_shared'
import { z } from 'zod'

const paramsSchema = z.object({
  id: uuidSchema,
})

const verifySchema = z.object({
  action: z.enum(['approve', 'reject']),
  reason: z.string().max(500).optional(),
  certificateId: z.string().optional(), // For approve action
  expiresInDays: z.number().int().min(1).max(365).optional(),
})

interface RouteContext {
  params: Promise<{ id: string }>
}

/**
 * POST /api/v2/documents/[id]/verify
 *
 * Mark a document as verified or rejected.
 * Requires admin or university role.
 */
export async function POST(req: NextRequest, context: RouteContext) {
  try {
    const user = await requireRole(req, ['admin', 'university'])
    const { id } = validateParams(paramsSchema, await context.params)
    const body = await req.json()
    const data = validateBody(verifySchema, body)

    const mediator = await getMediator()

    if (data.action === 'approve') {
      // Note: This endpoint is for admin approval, not full verification.
      // The verificationId and trustScore should come from the verification system.
      // For now, we need a different approach - perhaps a simpler ApproveDocumentCommand
      // or get the verification data from an associated verification record.
      // TODO: This requires architectural review - admin approval flow differs from automated verification
      return handleError(new Error('Admin approval flow requires associated verification. Use the verification system.'))
    } else {
      const result = await mediator.send(
        new RejectDocumentCommand(id, data.reason ?? 'Document rejected', user.id)
      )

      if (Result.isErr(result)) {
        return handleError(result.error)
      }
    }

    // Return updated document
    // Note: We need the document owner's ID here - admin actions bypass ownership check
    const docResult = await mediator.query(new GetDocumentByIdQuery(id))

    if (Result.isErr(docResult)) {
      return handleError(docResult.error)
    }

    return successResponse({
      message: 'Document rejected',
      document: docResult.value,
    })
  } catch (error) {
    return handleError(error)
  }
}
