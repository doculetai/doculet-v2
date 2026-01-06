/**
 * Get Current Session Query
 *
 * Retrieves the current session by its token.
 * Used for session validation and user authentication state.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { ISessionRepository } from '@/domain/auth/repositories'
import type { SessionDTO } from '../dto/auth-dto'

/**
 * Query to get the current session by token
 */
export class GetCurrentSessionQuery extends BaseQuery<SessionDTO> {
  readonly queryType = 'auth.getCurrentSession'

  constructor(
    readonly token: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetCurrentSessionQuery
 *
 * Retrieves session information by token and validates it is still active.
 */
export class GetCurrentSessionHandler
  implements IQueryHandler<GetCurrentSessionQuery, SessionDTO>
{
  readonly handlesQuery = 'auth.getCurrentSession'

  constructor(private readonly sessionRepository: ISessionRepository) {}

  /**
   * Execute the query to get the current session
   *
   * @param query - The query containing the session token
   * @returns The session DTO if found and valid, or an error
   */
  async execute(query: GetCurrentSessionQuery): Promise<Result<SessionDTO, ApplicationError>> {
    // 1. Validate token is provided
    if (!query.token || query.token.trim().length === 0) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Session token is required'
        )
      )
    }

    // 2. Find session by token
    const sessionResult = await this.sessionRepository.findByToken(query.token)
    if (!Result.isOk(sessionResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          'Failed to retrieve session'
        )
      )
    }

    const session = sessionResult.value
    if (!session) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.HANDLER_NOT_FOUND,
          'Session not found'
        )
      )
    }

    // 3. Check if session is still active
    if (!session.isActive) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_UNAUTHORIZED,
          session.isExpired ? 'Session has expired' : 'Session has been revoked'
        )
      )
    }

    // 4. Map to DTO and return
    const sessionDTO: SessionDTO = {
      id: session.id.value,
      userId: session.userId,
      status: session.status,
      ipAddress: session.ipAddress,
      userAgent: session.userAgent,
      deviceFingerprint: session.deviceFingerprint?.hash,
      createdAt: session.createdAt,
      expiresAt: session.expiresAt,
      lastActivityAt: session.lastActivityAt,
      isCurrentSession: true,
    }

    return Result.ok(sessionDTO)
  }
}
