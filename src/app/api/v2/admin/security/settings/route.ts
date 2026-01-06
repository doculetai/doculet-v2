/**
 * Admin Security Settings API Route
 *
 * GET /api/v2/admin/security/settings - Get security settings (admin only)
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import {
  requireRole,
  successResponse,
  handleError,
} from '../../../_shared'
import { getMediator } from '@/application/mediator-instance'
import { GetPlatformSettingsQuery } from '@/application/platform'

interface PlatformSettings {
  security?: {
    require2FAForAdmins?: boolean
    sessionTimeoutHours?: number
  }
}

/**
 * GET /api/v2/admin/security/settings
 *
 * Get security settings from platform settings.
 */
export async function GET(req: NextRequest) {
  try {
    await requireRole(req, 'admin')

    const mediator = await getMediator()
    const query = new GetPlatformSettingsQuery()
    const result = await mediator.query(query)

    if (Result.isErr(result)) {
      throw new Error('Failed to fetch platform settings')
    }

    const settings = result.value as PlatformSettings
    const securitySettings = settings.security || {}

    const response = {
      require2FAForAdmins: securitySettings.require2FAForAdmins ?? false,
      sessionTimeoutHours: securitySettings.sessionTimeoutHours ?? 24,
      apiKey: 'sk_live_1234567890abcdef', // TODO: Get from secure storage
    }

    return successResponse(response)
  } catch (error) {
    return handleError(error)
  }
}

