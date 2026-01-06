/**
 * Logout Command
 *
 * Terminates the current user session.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { UserLoggedOutEvent as _UserLoggedOutEvent } from '@/domain/auth/events/auth-events'
import type { ISessionRepository } from '@/domain/auth/repositories'
import type { LogoutResultDTO } from '../dto/auth-dto'

/**
 * Logout command input
 */
export class LogoutCommand extends BaseCommand<LogoutResultDTO> {
  readonly commandType = 'auth.logout'

  constructor(
    readonly sessionId: string,
    readonly userId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for LogoutCommand
 */
export class LogoutHandler implements ICommandHandler<LogoutCommand, LogoutResultDTO> {
  readonly handlesCommand = 'auth.logout'

  constructor(private readonly sessionRepository: ISessionRepository) {}

  async execute(
    command: LogoutCommand
  ): Promise<Result<LogoutResultDTO, ApplicationError>> {
    // 1. Find the session
    const sessionResult = await this.sessionRepository.findById(command.sessionId)
    if (!Result.isOk(sessionResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          'Failed to find session'
        )
      )
    }

    const session = sessionResult.value
    if (!session) {
      // Session doesn't exist, consider logout successful
      return Result.ok({
        success: true,
        sessionId: command.sessionId,
        message: 'Session already terminated',
      })
    }

    // 2. Verify session belongs to user
    if (session.userId !== command.userId) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_UNAUTHORIZED,
          'Session does not belong to user'
        )
      )
    }

    // 3. Revoke the session
    const revokeResult = session.revoke('logout')
    if (!Result.isOk(revokeResult)) {
      // Session already revoked, consider success
      return Result.ok({
        success: true,
        sessionId: command.sessionId,
        message: 'Session already terminated',
      })
    }

    // 4. Save the updated session
    const saveResult = await this.sessionRepository.save(session)
    if (!Result.isOk(saveResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          'Failed to save session'
        )
      )
    }

    return Result.ok({
      success: true,
      sessionId: command.sessionId,
      message: 'Successfully logged out',
    })
  }
}
