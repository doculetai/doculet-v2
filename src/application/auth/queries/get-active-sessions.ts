/**
 * Get Active Sessions Query
 *
 * Retrieves all active sessions for a given user.
 * Used for session management and security monitoring.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { ISessionRepository } from '@/domain/auth/repositories'
import type { SessionDTO } from '../dto/auth-dto'

/**
 * Query to get all active sessions for a user
 */
export class GetActiveSessionsQuery extends BaseQuery<SessionDTO[]> {
  readonly queryType = 'auth.getActiveSessions'

  constructor(
    readonly userId: string,
    readonly currentSessionId?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetActiveSessionsQuery
 *
 * Retrieves all active sessions for a user, marking which one is the current session.
 */
export class GetActiveSessionsHandler
  implements IQueryHandler<GetActiveSessionsQuery, SessionDTO[]>
{
  readonly handlesQuery = 'auth.getActiveSessions'

  constructor(private readonly sessionRepository: ISessionRepository) {}

  /**
   * Execute the query to get all active sessions for a user
   *
   * @param query - The query containing the user ID and optional current session ID
   * @returns Array of session DTOs, or an error
   */
  async execute(query: GetActiveSessionsQuery): Promise<Result<SessionDTO[], ApplicationError>> {
    // 1. Validate user ID is provided
    if (!query.userId || query.userId.trim().length === 0) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'User ID is required'
        )
      )
    }

    // 2. Find all active sessions for the user
    const sessionsResult = await this.sessionRepository.findActiveByUserId(query.userId)
    if (!Result.isOk(sessionsResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          'Failed to retrieve sessions'
        )
      )
    }

    const sessions = sessionsResult.value

    // 3. Map to DTOs, marking the current session
    const sessionDTOs: SessionDTO[] = sessions.map(session => ({
      id: session.id.value,
      userId: session.userId,
      status: session.status,
      ipAddress: session.ipAddress,
      userAgent: session.userAgent,
      deviceFingerprint: session.deviceFingerprint?.hash,
      createdAt: session.createdAt,
      expiresAt: session.expiresAt,
      lastActivityAt: session.lastActivityAt,
      isCurrentSession: query.currentSessionId === session.id.value,
    }))

    // 4. Sort by last activity (most recent first)
    sessionDTOs.sort((a, b) => b.lastActivityAt.getTime() - a.lastActivityAt.getTime())

    return Result.ok(sessionDTOs)
  }
}
