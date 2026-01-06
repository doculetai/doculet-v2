/**
 * Skip Onboarding API Route
 *
 * POST /api/v2/users/me/onboarding/skip - Skip onboarding for current user
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { SkipOnboardingCommand } from '@/application/user'
import {
  requireAuth,
  successResponse,
  handleError,
  validateBody,
  skipOnboardingSchema,
} from '../../../../_shared'
import { createConsoleLogger } from '@/infrastructure/logging'

/**
 * POST /api/v2/users/me/onboarding/skip
 *
 * Skip onboarding for the current user.
 */
export async function POST(req: NextRequest) {
  const logger = createConsoleLogger({ operation: 'SkipOnboarding' })
  const startTime = Date.now()

  try {
    logger.info('Skipping onboarding', { method: req.method, url: req.url })

    const user = await requireAuth(req)
    logger.debug('User authenticated', { userId: user.id, role: user.role })

    const body = await req.json().catch(() => ({}))
    logger.debug('Request body received', { bodyKeys: Object.keys(body) })

    const data = validateBody(skipOnboardingSchema, body)
    logger.info('Validating skip onboarding data', {
      hasReason: !!data.reason,
      remindAfterDays: data.remindAfterDays,
    })

    const mediator = await getMediator()
    const commandStartTime = Date.now()
    const result = await mediator.send(
      new SkipOnboardingCommand(user.id, data.reason, data.remindAfterDays?.toString())
    )
    const commandDuration = Date.now() - commandStartTime

    if (Result.isErr(result)) {
      const duration = Date.now() - startTime
      logger.error('Failed to skip onboarding', result.error, {
        userId: user.id,
        commandDuration,
        duration,
      })
      return handleError(result.error)
    }

    const duration = Date.now() - startTime
    const skipResult = result.value as { skippedSteps?: unknown; completedAt?: string }
    logger.info('Onboarding skipped successfully', {
      userId: user.id,
      commandDuration,
      duration,
      skippedSteps: skipResult.skippedSteps,
      completedAt: skipResult.completedAt,
    })

    return successResponse(result.value)
  } catch (error) {
    const duration = Date.now() - startTime
    logger.error('Unexpected error skipping onboarding', error as Error, {
      duration,
    })
    return handleError(error)
  }
}

