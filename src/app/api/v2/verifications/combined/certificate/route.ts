/**
 * Combined Certificate API
 * 
 * POST /api/v2/verifications/combined/certificate - Generate combined certificate
 * GET /api/v2/verifications/combined/certificate/[id] - Get certificate details
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { requireAuth, handleError, successResponse, createdResponse, validateBody, errorResponse } from '../../../_shared'
import { GenerateCombinedCertificateCommand } from '@/application/verification/commands'
import { z } from 'zod'

const generateCertificateSchema = z.object({
  studentId: z.string().uuid().optional(),
  includeMono: z.boolean().default(true),
  verificationMode: z.enum(['requirement_based', 'quality_based']).default('quality_based'),
  ipedsId: z.string().optional(),
})

/**
 * POST /api/v2/verifications/combined/certificate
 * 
 * Generate a combined verification certificate
 */
export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    const body = await req.json()
    const data = validateBody(generateCertificateSchema, body)

    // Use provided studentId or default to authenticated user
    const studentId = data.studentId || user.id

    // Verify user has access
    if (studentId !== user.id && user.role !== 'admin') {
      return errorResponse('Unauthorized', 'FORBIDDEN', 403)
    }

    // Use Mediator to execute command
    const mediator = await getMediator()
    const result = await mediator.send(
      new GenerateCombinedCertificateCommand(
        studentId,
        data.verificationMode,
        data.includeMono,
        data.ipedsId
      )
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return createdResponse(result.value)
  } catch (error) {
    return handleError(error)
  }
}

