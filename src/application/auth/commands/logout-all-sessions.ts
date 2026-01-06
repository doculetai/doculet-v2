/**
 * Logout All Sessions Command
 *
 * Terminates all active sessions for a user.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { AllSessionsTerminatedEvent as _AllSessionsTerminatedEvent } from '@/domain/auth/events/auth-events'
import type { ISessionRepository } from '@/domain/auth/repositories'
import type { LogoutAllResultDTO } from '../dto/auth-dto'

/**
 * Logout all sessions command input
 */
export class LogoutAllSessionsCommand extends BaseCommand<LogoutAllResultDTO> {
  readonly commandType = 'auth.logout_all_sessions'

  constructor(
    readonly userId: string,
    readonly currentSessionId?: string,
    readonly excludeCurrentSession: boolean = false,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for LogoutAllSessionsCommand
 */
export class LogoutAllSessionsHandler
  implements ICommandHandler<LogoutAllSessionsCommand, LogoutAllResultDTO>
{
  readonly handlesCommand = 'auth.logout_all_sessions'

  constructor(private readonly sessionRepository: ISessionRepository) {}

  async execute(
    command: LogoutAllSessionsCommand
  ): Promise<Result<LogoutAllResultDTO, ApplicationError>> {
    // 1. Get all active sessions for the user
    const sessionsResult = await this.sessionRepository.findActiveByUserId(
      command.userId
    )
    if (!Result.isOk(sessionsResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          'Failed to fetch sessions'
        )
      )
    }

    const sessions = sessionsResult.value
    let revokedCount = 0

    // 2. Revoke each session
    for (const session of sessions) {
      // Skip current session if requested
      if (
        command.excludeCurrentSession &&
        command.currentSessionId &&
        session.id.value === command.currentSessionId
      ) {
        continue
      }

      // Revoke the session
      const revokeResult = session.revoke('security')
      if (Result.isOk(revokeResult)) {
        // Save the updated session
        const saveResult = await this.sessionRepository.save(session)
        if (Result.isOk(saveResult)) {
          revokedCount++
        }
      }
    }

    // 3. Alternative: Use bulk delete if available
    if (revokedCount === 0 && !command.excludeCurrentSession) {
      const deleteResult = await this.sessionRepository.deleteAllByUserId(
        command.userId
      )
      if (Result.isOk(deleteResult)) {
        revokedCount = deleteResult.value
      }
    }

    return Result.ok({
      success: true,
      sessionsRevoked: revokedCount,
      message:
        revokedCount > 0
          ? `Successfully revoked ${revokedCount} session(s)`
          : 'No active sessions to revoke',
    })
  }
}
