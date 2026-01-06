/**
 * Document Analysis API Route
 *
 * POST /api/v2/documents/[id]/analyze - Start AI analysis
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { StartAnalysisCommand, GetDocumentStatusQuery } from '@/application/document'
import {
  requireAuth,
  successResponse,
  handleError,
  validateParams,
  uuidSchema,
} from '../../../_shared'
import { z } from 'zod'

const paramsSchema = z.object({
  id: uuidSchema,
})

interface RouteContext {
  params: Promise<{ id: string }>
}

/**
 * POST /api/v2/documents/[id]/analyze
 *
 * Start AI analysis on a document.
 * Returns the updated document status.
 */
export async function POST(req: NextRequest, context: RouteContext) {
  try {
    const user = await requireAuth(req)
    const { id } = validateParams(paramsSchema, await context.params)

    const mediator = await getMediator()

    // Start the analysis
    const result = await mediator.send(new StartAnalysisCommand(id, user.id))

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    // Return current status
    const statusResult = await mediator.query(new GetDocumentStatusQuery(id, user.id))
    if (Result.isErr(statusResult)) {
      return handleError(statusResult.error)
    }

    return successResponse({
      message: 'Analysis started',
      status: statusResult.value,
    })
  } catch (error) {
    return handleError(error)
  }
}
