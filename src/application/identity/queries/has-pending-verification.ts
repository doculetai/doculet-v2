/**
 * Has Pending Verification Query
 *
 * Quick check if a user has an in-progress verification.
 * Used to prevent starting multiple concurrent verifications.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { IIdentityVerificationRepository } from '@/domain/identity/repositories'

/**
 * Query to check if user has pending verification
 */
export class HasPendingVerificationQuery extends BaseQuery<boolean> {
  readonly queryType = 'identity.hasPendingVerification'

  constructor(
    readonly userId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for HasPendingVerificationQuery
 */
export class HasPendingVerificationHandler
  implements IQueryHandler<HasPendingVerificationQuery, boolean>
{
  readonly handlesQuery = 'identity.hasPendingVerification'

  constructor(private readonly repository: IIdentityVerificationRepository) {}

  async execute(
    query: HasPendingVerificationQuery
  ): Promise<Result<boolean, ApplicationError>> {
    // 1. Validate user ID
    if (!query.userId) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'User ID is required'
        )
      )
    }

    // 2. Check for pending verification
    const hasPending = await this.repository.hasPendingVerification(query.userId)

    return Result.ok(hasPending)
  }
}
