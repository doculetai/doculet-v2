/**
 * Combined Verification API
 * 
 * GET /api/v2/verifications/combined - Get combined verification status
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { requireAuth, handleError, successResponse, validateQuery, errorResponse } from '../../_shared'
import { z } from 'zod'
import { GetCombinedVerificationQuery } from '@/application/verification/queries/get-combined-verification'

const getCombinedVerificationSchema = z.object({
  studentId: z.string().uuid().optional(),
  includeMono: z.coerce.boolean().default(true),
  compareWithIPEDS: z.coerce.boolean().default(false),
  ipedsId: z.string().optional(),
  verificationMode: z.enum(['requirement_based', 'quality_based']).optional(),
})

/**
 * GET /api/v2/verifications/combined
 * 
 * Get combined verification status for a student
 */
export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    const params = validateQuery(getCombinedVerificationSchema, req.nextUrl.searchParams)

    // Use provided studentId or default to authenticated user
    const studentId = params.studentId || user.id

    // Verify user has access (student can only see their own, or admin can see any)
    if (studentId !== user.id && user.role !== 'admin') {
      return errorResponse('Unauthorized', 'FORBIDDEN', 403)
    }

    // Use Mediator to execute query
    const mediator = await getMediator()
    const result = await mediator.query(
      new GetCombinedVerificationQuery(studentId, {
        includeMono: params.includeMono,
        compareWithIPEDS: params.compareWithIPEDS,
        ipedsId: params.ipedsId,
        verificationMode: params.verificationMode,
      })
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse(result.value)
  } catch (error) {
    return handleError(error)
  }
}

