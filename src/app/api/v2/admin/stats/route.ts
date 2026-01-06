/**
 * Admin System Statistics API Route
 *
 * GET /api/v2/admin/stats - Get system statistics (admin only)
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { GetUserStatisticsQuery } from '@/application/user'
import { GetSystemDocumentStatisticsQuery } from '@/application/document/queries/get-system-document-statistics'
import { GetSystemVerificationStatisticsQuery } from '@/application/verification/queries/get-system-verification-statistics'
import {
  requireRole,
  successResponse,
  handleError,
} from '../../_shared'

/**
 * System statistics response interface
 */
interface SystemStatsDTO {
  users: {
    total: number
    byRole: {
      student: number
      sponsor: number
      university: number
      admin: number
    }
    byStatus: {
      pending: number
      onboarding: number
      active: number
      suspended: number
      deactivated: number
      deleted: number
    }
    activeToday: number
    newThisWeek: number
    onboardingCompletionRate: number
    twoFactorAdoptionRate: number
  }
  documents: {
    total: number
    pendingVerification: number
    verified: number
    flagged: number
  }
  verifications: {
    total: number
    pending: number
    completed: number
    failed: number
  }
}

/**
 * GET /api/v2/admin/stats
 *
 * Get aggregated system statistics including:
 * - User counts by role and status
 * - Document counts and verification states
 * - Verification statistics
 *
 * Requires admin role.
 */
export async function GET(req: NextRequest) {
  try {
    await requireRole(req, 'admin')

    // Get all statistics via mediator
    const mediator = await getMediator()

    const [userStatsResult, documentStatsResult, verificationStatsResult] = await Promise.all([
      mediator.query(new GetUserStatisticsQuery()),
      mediator.query(new GetSystemDocumentStatisticsQuery()),
      mediator.query(new GetSystemVerificationStatisticsQuery()),
    ])

    if (Result.isErr(userStatsResult)) {
      return handleError(userStatsResult.error)
    }

    if (Result.isErr(documentStatsResult)) {
      return handleError(documentStatsResult.error)
    }

    if (Result.isErr(verificationStatsResult)) {
      return handleError(verificationStatsResult.error)
    }

    const documentStats = documentStatsResult.value as { total: number; pendingVerification: number; verified: number; flagged: number }
    const verificationStats = verificationStatsResult.value as { total: number; pending: number; completed: number; failed: number }
    const stats: SystemStatsDTO = {
      users: userStatsResult.value as SystemStatsDTO['users'],
      documents: {
        total: documentStats.total,
        pendingVerification: documentStats.pendingVerification,
        verified: documentStats.verified,
        flagged: documentStats.flagged,
      },
      verifications: {
        total: verificationStats.total,
        pending: verificationStats.pending,
        completed: verificationStats.completed,
        failed: verificationStats.failed,
      },
    }

    return successResponse(stats)
  } catch (error) {
    return handleError(error)
  }
}
