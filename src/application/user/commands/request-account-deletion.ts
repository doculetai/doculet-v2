/**
 * Request Account Deletion Command
 *
 * Initiates a soft delete request for a user account.
 * Implements GDPR/NDPR right to erasure with a grace period for data recovery.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { IUserRepository } from '@/domain/user/repositories'
import { UserId } from '@/domain/shared/value-objects/user-id'

/**
 * Reasons for account deletion
 */
export type AccountDeletionReason =
  | 'no_longer_needed'
  | 'privacy_concerns'
  | 'switching_service'
  | 'too_expensive'
  | 'poor_experience'
  | 'other'

/**
 * DTO returned when account deletion is requested
 */
export interface AccountDeletionRequestDTO {
  /** User ID for whom deletion was requested */
  userId: string
  /** Timestamp when the deletion request was created */
  requestedAt: Date
  /** Date when the account will be permanently deleted */
  scheduledDeletionDate: Date
  /** Number of days until permanent deletion */
  gracePeriodDays: number
  /** Indicates if the request can be cancelled */
  canCancel: boolean
  /** Reason provided for deletion */
  reason: AccountDeletionReason
  /** Additional feedback provided */
  feedback?: string
}

/**
 * Command to request account deletion for a user
 */
export class RequestAccountDeletionCommand extends BaseCommand<AccountDeletionRequestDTO> {
  readonly commandType = 'user.requestAccountDeletion'

  /**
   * Creates a new RequestAccountDeletionCommand
   * @param userId - The ID of the user requesting account deletion
   * @param reason - The reason for account deletion
   * @param feedback - Optional additional feedback
   * @param confirmationPhrase - Required confirmation phrase (e.g., "DELETE MY ACCOUNT")
   * @param correlationId - Optional correlation ID for tracing
   */
  constructor(
    readonly userId: string,
    readonly reason: AccountDeletionReason,
    readonly confirmationPhrase: string,
    readonly feedback?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for RequestAccountDeletionCommand
 */
export class RequestAccountDeletionHandler
  implements ICommandHandler<RequestAccountDeletionCommand, AccountDeletionRequestDTO>
{
  readonly handlesCommand = 'user.requestAccountDeletion'

  /** Required confirmation phrase for deletion */
  private static readonly CONFIRMATION_PHRASE = 'DELETE MY ACCOUNT'

  /** Default grace period before permanent deletion (in days) */
  private static readonly DEFAULT_GRACE_PERIOD_DAYS = 30

  constructor(private readonly repository: IUserRepository) {}

  /**
   * Executes the account deletion request command
   * @param command - The account deletion request command to execute
   * @returns Result containing the deletion request DTO or an error
   */
  async execute(
    command: RequestAccountDeletionCommand
  ): Promise<Result<AccountDeletionRequestDTO, ApplicationError>> {
    // 1. Validate user ID
    const userIdResult = UserId.create(command.userId)
    if (!Result.isOk(userIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid user ID format'
        )
      )
    }

    // 2. Validate confirmation phrase
    if (
      command.confirmationPhrase.toUpperCase() !==
      RequestAccountDeletionHandler.CONFIRMATION_PHRASE
    ) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Invalid confirmation phrase. Please type "${RequestAccountDeletionHandler.CONFIRMATION_PHRASE}" to confirm deletion.`
        )
      )
    }

    // 3. Validate deletion reason
    const validReasons: AccountDeletionReason[] = [
      'no_longer_needed',
      'privacy_concerns',
      'switching_service',
      'too_expensive',
      'poor_experience',
      'other',
    ]
    if (!validReasons.includes(command.reason)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Invalid deletion reason: ${command.reason}`
        )
      )
    }

    // 4. Load the user
    const userResult = await this.repository.findById(userIdResult.value)
    if (!Result.isOk(userResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          `User not found: ${command.userId}`
        )
      )
    }

    const user = userResult.value

    // 5. Check if user is in a valid state for deletion
    if (user.status.isDeleted()) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          'Account deletion has already been requested'
        )
      )
    }

    // 6. Check for any blocking conditions
    // In a real implementation, we might check for:
    // - Active subscriptions that need cancellation
    // - Pending transactions
    // - Active sponsorship relationships
    // - Documents awaiting processing

    // 7. Calculate deletion timeline
    const requestedAt = new Date()
    const gracePeriodDays = RequestAccountDeletionHandler.DEFAULT_GRACE_PERIOD_DAYS
    const scheduledDeletionDate = new Date(requestedAt)
    scheduledDeletionDate.setDate(scheduledDeletionDate.getDate() + gracePeriodDays)

    // 8. Perform soft delete through domain
    const deleteResult = user.delete(
      command.userId, // deletedBy is the user themselves
      this.buildDeletionReason(command.reason, command.feedback),
      gracePeriodDays
    )

    if (!Result.isOk(deleteResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          deleteResult.error.message
        )
      )
    }

    // 9. Save changes
    const saveResult = await this.repository.update(user)
    if (!Result.isOk(saveResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          saveResult.error.message
        )
      )
    }

    // 10. Return deletion request details
    // In a real implementation, we would also:
    // - Send confirmation email to user
    // - Schedule cleanup jobs for associated data
    // - Notify relevant systems (billing, analytics, etc.)
    // - Create audit log entry

    return Result.ok({
      userId: command.userId,
      requestedAt,
      scheduledDeletionDate,
      gracePeriodDays,
      canCancel: true, // User can cancel within grace period
      reason: command.reason,
      feedback: command.feedback,
    })
  }

  /**
   * Builds a human-readable deletion reason string
   * @param reason - The deletion reason category
   * @param feedback - Optional additional feedback
   * @returns Formatted deletion reason string
   */
  private buildDeletionReason(
    reason: AccountDeletionReason,
    feedback?: string
  ): string {
    const reasonMap: Record<AccountDeletionReason, string> = {
      no_longer_needed: 'No longer needs the service',
      privacy_concerns: 'Privacy concerns',
      switching_service: 'Switching to another service',
      too_expensive: 'Service is too expensive',
      poor_experience: 'Poor user experience',
      other: 'Other reason',
    }

    const baseReason = reasonMap[reason]
    return feedback ? `${baseReason}: ${feedback}` : baseReason
  }
}
