/**
 * Individual Document API Routes
 *
 * GET    /api/v2/documents/[id] - Get document details
 * PUT    /api/v2/documents/[id] - Update document metadata
 * DELETE /api/v2/documents/[id] - Archive document
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import {
  GetDocumentByIdQuery,
  UpdateDocumentMetadataCommand,
  ArchiveDocumentCommand,
} from '@/application/document'
import {
  requireAuth,
  successResponse,
  noContentResponse,
  handleError,
  notFoundResponse,
  validateBody,
  validateParams,
  uuidSchema,
  updateDocumentMetadataSchema,
} from '../../_shared'
import { z } from 'zod'

// Path params schema
const paramsSchema = z.object({
  id: uuidSchema,
})

interface RouteContext {
  params: Promise<{ id: string }>
}

/**
 * GET /api/v2/documents/[id]
 *
 * Get full details for a specific document.
 */
export async function GET(req: NextRequest, context: RouteContext) {
  try {
    const user = await requireAuth(req)
    const { id } = validateParams(paramsSchema, await context.params)

    const mediator = await getMediator()
    const result = await mediator.query(new GetDocumentByIdQuery(id, user.id))

    if (Result.isErr(result)) {
      if (result.error.code === 'HANDLER_NOT_FOUND') {
        return notFoundResponse('Document')
      }
      return handleError(result.error)
    }

    return successResponse(result.value)
  } catch (error) {
    return handleError(error)
  }
}

/**
 * PUT /api/v2/documents/[id]
 *
 * Update document metadata (description, tags).
 */
export async function PUT(req: NextRequest, context: RouteContext) {
  try {
    const user = await requireAuth(req)
    const { id } = validateParams(paramsSchema, await context.params)
    const body = await req.json()
    const data = validateBody(updateDocumentMetadataSchema, body)

    const mediator = await getMediator()
    const result = await mediator.send(
      new UpdateDocumentMetadataCommand(
        id,
        user.id,
        undefined, // name - not in validation schema
        data.description
      )
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    // Fetch and return updated document
    const docResult = await mediator.query(new GetDocumentByIdQuery(id, user.id))
    if (Result.isErr(docResult)) {
      return handleError(docResult.error)
    }

    return successResponse(docResult.value)
  } catch (error) {
    return handleError(error)
  }
}

/**
 * DELETE /api/v2/documents/[id]
 *
 * Archive a document (soft delete).
 */
export async function DELETE(req: NextRequest, context: RouteContext) {
  try {
    const user = await requireAuth(req)
    const { id } = validateParams(paramsSchema, await context.params)

    const mediator = await getMediator()
    const result = await mediator.send(new ArchiveDocumentCommand(id, user.id))

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return noContentResponse()
  } catch (error) {
    return handleError(error)
  }
}
