/**
 * Check Liveness Command
 *
 * Performs a liveness check on a selfie image.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes, ExternalServiceError } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { IIdentityVerificationService } from '@/domain/identity/services'

/**
 * Liveness check result
 */
export interface LivenessCheckResult {
  isLive: boolean
  confidence?: number
  error?: string
}

/**
 * Command to check liveness
 */
export class CheckLivenessCommand extends BaseCommand<LivenessCheckResult> {
  readonly commandType = 'identity.checkLiveness'

  constructor(
    readonly userId: string,
    readonly selfieBase64: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for CheckLivenessCommand
 */
export class CheckLivenessHandler
  implements ICommandHandler<CheckLivenessCommand, LivenessCheckResult>
{
  readonly handlesCommand = 'identity.checkLiveness'

  constructor(private readonly identityService: IIdentityVerificationService) {}

  async execute(
    command: CheckLivenessCommand
  ): Promise<Result<LivenessCheckResult, ApplicationError>> {
    // 1. Check if service is configured
    if (!this.identityService.isConfigured()) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.SERVICE_UNAVAILABLE,
          'Identity verification service is not configured'
        )
      )
    }

    // 2. Validate base64 image
    if (!command.selfieBase64 || command.selfieBase64.length < 100) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid selfie image'
        )
      )
    }

    // 3. Call Dojah service for liveness check
    const result = await this.identityService.verifyFace({
      selfieBase64: command.selfieBase64,
    })

    if (!Result.isOk(result)) {
      return Result.fail(
        new ExternalServiceError(
          'Dojah',
          `Liveness check failed: ${result.error.message}`
        )
      )
    }

    return Result.ok({
      isLive: result.value.verified,
      confidence: result.value.livenessScore,
    })
  }
}

