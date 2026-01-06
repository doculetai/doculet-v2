/**
 * Match Face Command
 *
 * Matches a selfie against BVN or NIN photo.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes, ExternalServiceError } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { BVN, NIN } from '@/domain/shared/value-objects'
import type { IIdentityVerificationService } from '@/domain/identity/services'

/**
 * Face match result
 */
export interface FaceMatchResult {
  matched: boolean
  livenessScore?: number
  faceMatchScore?: number
  matchedAgainst?: 'bvn' | 'nin'
  error?: string
}

/**
 * Command to match face
 */
export class MatchFaceCommand extends BaseCommand<FaceMatchResult> {
  readonly commandType = 'identity.matchFace'

  constructor(
    readonly userId: string,
    readonly selfieBase64: string,
    readonly bvn?: string,
    readonly nin?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for MatchFaceCommand
 */
export class MatchFaceHandler
  implements ICommandHandler<MatchFaceCommand, FaceMatchResult>
{
  readonly handlesCommand = 'identity.matchFace'

  constructor(private readonly identityService: IIdentityVerificationService) {}

  async execute(
    command: MatchFaceCommand
  ): Promise<Result<FaceMatchResult, ApplicationError>> {
    // 1. Check if service is configured
    if (!this.identityService.isConfigured()) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.SERVICE_UNAVAILABLE,
          'Identity verification service is not configured'
        )
      )
    }

    // 2. Validate that either BVN or NIN is provided
    if (!command.bvn && !command.nin) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Either BVN or NIN must be provided'
        )
      )
    }

    // 3. Validate base64 image
    if (!command.selfieBase64 || command.selfieBase64.length < 100) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid selfie image'
        )
      )
    }

    // 4. Create BVN or NIN value object if provided
    let bvn: BVN | undefined
    let nin: NIN | undefined

    if (command.bvn) {
      const bvnResult = BVN.create(command.bvn)
      if (!Result.isOk(bvnResult)) {
        return Result.fail(
          new ApplicationError(
            AppErrorCodes.APP_VALIDATION_ERROR,
            `Invalid BVN: ${bvnResult.error.message}`
          )
        )
      }
      bvn = bvnResult.value
    }

    if (command.nin) {
      const ninResult = NIN.create(command.nin)
      if (!Result.isOk(ninResult)) {
        return Result.fail(
          new ApplicationError(
            AppErrorCodes.APP_VALIDATION_ERROR,
            `Invalid NIN: ${ninResult.error.message}`
          )
        )
      }
      nin = ninResult.value
    }

    // 5. Call Dojah service for face matching
    const result = await this.identityService.verifyFace({
      selfieBase64: command.selfieBase64,
      bvn,
      nin,
    })

    if (!Result.isOk(result)) {
      return Result.fail(
        new ExternalServiceError(
          'Dojah',
          `Face matching failed: ${result.error.message}`
        )
      )
    }

    return Result.ok({
      matched: result.value.verified,
      livenessScore: result.value.livenessScore,
      faceMatchScore: result.value.faceMatchScore,
      matchedAgainst: result.value.matchedAgainst,
    })
  }
}

