/**
 * Active Bank Account Check API Route
 *
 * GET /api/v2/banking/active - Check if user has any active bank accounts
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { HasActiveAccountQuery } from '@/application/banking'
import {
  requireAuth,
  handleError,
  successResponse,
} from '../../_shared'

/**
 * GET /api/v2/banking/active
 *
 * Quick check if the user has at least one active bank account.
 * Useful for UI to determine if bank linking is required.
 */
export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req)

    const mediator = await getMediator()
    const result = await mediator.query(new HasActiveAccountQuery(user.id))

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse(result.value)
  } catch (error) {
    return handleError(error)
  }
}
