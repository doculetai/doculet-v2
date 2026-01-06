/**
 * Onboarding API Routes
 *
 * GET /api/v2/users/me/onboarding - Get onboarding status
 * PUT /api/v2/users/me/onboarding - Complete an onboarding step
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import {
  GetOnboardingStatusQuery,
  CompleteOnboardingStepCommand,
} from '@/application/user'
import {
  requireAuth,
  successResponse,
  handleError,
  validateBody,
  onboardingStepSchema,
} from '../../../_shared'
import { createConsoleLogger } from '@/infrastructure/logging'

/**
 * GET /api/v2/users/me/onboarding
 *
 * Get the current user's onboarding status and progress.
 */
export async function GET(req: NextRequest) {
  const logger = createConsoleLogger({ operation: 'GetOnboardingStatus' })
  const startTime = Date.now()

  try {
    logger.info('Getting onboarding status', { method: req.method, url: req.url })

    const user = await requireAuth(req)
    logger.debug('User authenticated', { userId: user.id, role: user.role })

    const mediator = await getMediator()
    const result = await mediator.query(new GetOnboardingStatusQuery(user.id))

    if (Result.isErr(result)) {
      const duration = Date.now() - startTime
      logger.error('Failed to get onboarding status', result.error, {
        userId: user.id,
        duration,
      })
      return handleError(result.error)
    }

    const duration = Date.now() - startTime
    const onboardingStatus = result.value as { completedSteps?: unknown[]; progress?: number }
    logger.info('Onboarding status retrieved successfully', {
      userId: user.id,
      duration,
      completedSteps: onboardingStatus.completedSteps?.length || 0,
      progress: onboardingStatus.progress,
    })

    return successResponse(result.value)
  } catch (error) {
    const duration = Date.now() - startTime
    logger.error('Unexpected error getting onboarding status', error as Error, {
      duration,
    })
    return handleError(error)
  }
}

/**
 * PUT /api/v2/users/me/onboarding
 *
 * Complete an onboarding step.
 */
export async function PUT(req: NextRequest) {
  const logger = createConsoleLogger({ operation: 'CompleteOnboardingStep' })
  const startTime = Date.now()

  try {
    logger.info('Completing onboarding step', { method: req.method, url: req.url })

    const user = await requireAuth(req)
    logger.debug('User authenticated', { userId: user.id, role: user.role })

    const body = await req.json()
    logger.debug('Request body received', { bodyKeys: Object.keys(body) })

    const data = validateBody(onboardingStepSchema, body)
    logger.info('Validating onboarding step data', {
      step: data.step,
      hasData: !!data.data,
      dataKeys: data.data ? Object.keys(data.data) : [],
    })

    const mediator = await getMediator()
    const commandStartTime = Date.now()
    const result = await mediator.send(
      new CompleteOnboardingStepCommand(user.id, data.step, data.data)
    )
    const commandDuration = Date.now() - commandStartTime

    if (Result.isErr(result)) {
      const duration = Date.now() - startTime
      logger.error('Failed to complete onboarding step', result.error, {
        userId: user.id,
        step: data.step,
        commandDuration,
        duration,
      })
      return handleError(result.error)
    }

    logger.info('Onboarding step completed successfully', {
      userId: user.id,
      step: data.step,
      commandDuration,
    })

    // Return updated onboarding status
    const statusStartTime = Date.now()
    const statusResult = await mediator.query(new GetOnboardingStatusQuery(user.id))
    const statusDuration = Date.now() - statusStartTime

    if (Result.isErr(statusResult)) {
      const duration = Date.now() - startTime
      logger.error('Failed to get updated onboarding status', statusResult.error, {
        userId: user.id,
        statusDuration,
        duration,
      })
      return handleError(statusResult.error)
    }

    const duration = Date.now() - startTime
    const updatedStatus = statusResult.value as { completedSteps?: unknown[]; progress?: number }
    logger.info('Onboarding step completion finished', {
      userId: user.id,
      step: data.step,
      totalDuration: duration,
      commandDuration,
      statusDuration,
      completedSteps: updatedStatus.completedSteps?.length || 0,
      progress: updatedStatus.progress,
    })

    return successResponse(statusResult.value)
  } catch (error) {
    const duration = Date.now() - startTime
    logger.error('Unexpected error completing onboarding step', error as Error, {
      duration,
    })
    return handleError(error)
  }
}
