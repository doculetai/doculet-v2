/**
 * Program Detail API Routes
 *
 * GET /api/v2/programs/:id - Get program details
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { GetProgramByIdQuery } from '@/application/university/queries'
import {
  successResponse,
  handleError,
  validateParams,
  uuidSchema,
} from '../../_shared'
import { z } from 'zod'

const paramsSchema = z.object({
  id: uuidSchema,
})

/**
 * GET /api/v2/programs/:id
 *
 * Get details of a specific program.
 * This is a public endpoint - no authentication required.
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = validateParams(paramsSchema, await params)

    const mediator = await getMediator()
    const result = await mediator.query(
      new GetProgramByIdQuery(id)
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse(result.value)
  } catch (error) {
    return handleError(error)
  }
}
