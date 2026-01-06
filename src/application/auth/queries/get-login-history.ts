/**
 * Get Login History Query
 *
 * Retrieves recent login attempts for a user.
 * Used for security monitoring and account activity review.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { LoginHistoryDTO } from '../dto/auth-dto'

/**
 * Login attempt entity from repository
 */
export interface LoginAttemptEntity {
  readonly id: string
  readonly userId: string | null
  readonly email: string
  readonly ipAddress: string
  readonly userAgent: string | null
  readonly success: boolean
  readonly failureReason: string | null
  readonly deviceFingerprint: string | null
  readonly city: string | null
  readonly country: string | null
  readonly createdAt: Date
}

/**
 * Repository interface for login history queries
 */
export interface ILoginHistoryRepository {
  /**
   * Get login attempts by user ID
   *
   * @param userId - The user ID to query
   * @param limit - Maximum number of records to return
   * @returns Array of login attempt entities
   */
  getByUserId(userId: string, limit?: number): Promise<LoginAttemptEntity[]>
}

/**
 * Query to get login history for a user
 */
export class GetLoginHistoryQuery extends BaseQuery<LoginHistoryDTO[]> {
  readonly queryType = 'auth.getLoginHistory'

  /**
   * Default limit for login history results
   */
  static readonly DEFAULT_LIMIT = 50

  /**
   * Maximum allowed limit for login history results
   */
  static readonly MAX_LIMIT = 100

  constructor(
    readonly userId: string,
    readonly limit: number = GetLoginHistoryQuery.DEFAULT_LIMIT,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetLoginHistoryQuery
 *
 * Retrieves login history for a user with optional limit.
 */
export class GetLoginHistoryHandler
  implements IQueryHandler<GetLoginHistoryQuery, LoginHistoryDTO[]>
{
  readonly handlesQuery = 'auth.getLoginHistory'

  constructor(private readonly loginHistoryRepository: ILoginHistoryRepository) {}

  /**
   * Execute the query to get login history
   *
   * @param query - The query containing the user ID and optional limit
   * @returns Array of login history DTOs, or an error
   */
  async execute(query: GetLoginHistoryQuery): Promise<Result<LoginHistoryDTO[], ApplicationError>> {
    // 1. Validate user ID is provided
    if (!query.userId || query.userId.trim().length === 0) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'User ID is required'
        )
      )
    }

    // 2. Normalize limit
    const limit = Math.min(
      Math.max(1, query.limit),
      GetLoginHistoryQuery.MAX_LIMIT
    )

    // 3. Retrieve login history from repository
    let loginAttempts: LoginAttemptEntity[]
    try {
      loginAttempts = await this.loginHistoryRepository.getByUserId(query.userId, limit)
    } catch (_error) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          'Failed to retrieve login history'
        )
      )
    }

    // 4. Map to DTOs
    const historyDTOs: LoginHistoryDTO[] = loginAttempts.map(attempt => ({
      id: attempt.id,
      email: attempt.email,
      status: attempt.success ? 'success' : 'failed',
      ipAddress: attempt.ipAddress,
      userAgent: attempt.userAgent ?? undefined,
      failureReason: attempt.failureReason ?? undefined,
      attemptedAt: attempt.createdAt,
      location: attempt.city || attempt.country
        ? {
            city: attempt.city ?? undefined,
            country: attempt.country ?? undefined,
          }
        : undefined,
    }))

    return Result.ok(historyDTOs)
  }
}
