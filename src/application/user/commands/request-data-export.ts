/**
 * Request Data Export Command
 *
 * GDPR/NDPR compliance command for requesting a full export of user data.
 * Creates a data export request that will be processed asynchronously.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { IUserRepository } from '@/domain/user/repositories'
import { UserId } from '@/domain/shared/value-objects/user-id'

/**
 * Supported export formats for user data
 */
export type DataExportFormat = 'json' | 'csv' | 'pdf'

/**
 * Categories of data that can be exported
 */
export type DataExportCategory =
  | 'profile'
  | 'documents'
  | 'transactions'
  | 'activity_logs'
  | 'communications'
  | 'all'

/**
 * DTO returned when data export is requested
 */
export interface DataExportRequestDTO {
  /** Unique identifier for the export request */
  requestId: string
  /** User ID for whom the export was requested */
  userId: string
  /** Format of the export */
  format: DataExportFormat
  /** Categories included in the export */
  categories: DataExportCategory[]
  /** Timestamp when the request was created */
  requestedAt: Date
  /** Estimated time until export is ready (in seconds) */
  estimatedCompletionSeconds: number
  /** Status of the export request */
  status: 'pending' | 'processing' | 'completed' | 'failed'
}

/**
 * Command to request a data export for a user
 */
export class RequestDataExportCommand extends BaseCommand<DataExportRequestDTO> {
  readonly commandType = 'user.requestDataExport'

  /**
   * Creates a new RequestDataExportCommand
   * @param userId - The ID of the user requesting data export
   * @param format - The desired export format (default: 'json')
   * @param categories - Categories of data to export (default: ['all'])
   * @param correlationId - Optional correlation ID for tracing
   */
  constructor(
    readonly userId: string,
    readonly format: DataExportFormat = 'json',
    readonly categories: DataExportCategory[] = ['all'],
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for RequestDataExportCommand
 */
export class RequestDataExportHandler
  implements ICommandHandler<RequestDataExportCommand, DataExportRequestDTO>
{
  readonly handlesCommand = 'user.requestDataExport'

  constructor(private readonly repository: IUserRepository) {}

  /**
   * Executes the data export request command
   * @param command - The data export request command to execute
   * @returns Result containing the export request DTO or an error
   */
  async execute(
    command: RequestDataExportCommand
  ): Promise<Result<DataExportRequestDTO, ApplicationError>> {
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

    // 2. Validate export format
    const validFormats: DataExportFormat[] = ['json', 'csv', 'pdf']
    if (!validFormats.includes(command.format)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Invalid export format: ${command.format}. Valid formats are: ${validFormats.join(', ')}`
        )
      )
    }

    // 3. Validate categories
    const validCategories: DataExportCategory[] = [
      'profile',
      'documents',
      'transactions',
      'activity_logs',
      'communications',
      'all',
    ]
    const invalidCategories = command.categories.filter(
      (cat) => !validCategories.includes(cat)
    )
    if (invalidCategories.length > 0) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Invalid export categories: ${invalidCategories.join(', ')}`
        )
      )
    }

    // 4. Load the user to verify they exist and can request export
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

    // 5. Check if user is in a valid state to request data export
    // Deleted users cannot request exports, but suspended users can (GDPR rights)
    if (user.status.isDeleted()) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          'Cannot request data export for a deleted account'
        )
      )
    }

    // 6. Generate export request ID and calculate estimated completion time
    const requestId = crypto.randomUUID()
    const requestedAt = new Date()

    // Estimate completion time based on categories
    // 'all' takes longer, individual categories are faster
    const categoriesForExport = command.categories.includes('all')
      ? validCategories.filter((c) => c !== 'all')
      : command.categories

    const baseTimeSeconds = 60 // 1 minute base
    const perCategorySeconds = 30 // 30 seconds per category
    const estimatedCompletionSeconds =
      baseTimeSeconds + categoriesForExport.length * perCategorySeconds

    // 7. Create the export request record
    // In a real implementation, this would:
    // - Store the request in a data_export_requests table
    // - Trigger an async job to compile the data
    // - Send notification when ready
    // For now, we return the request details

    const exportRequest: DataExportRequestDTO = {
      requestId,
      userId: command.userId,
      format: command.format,
      categories: categoriesForExport,
      requestedAt,
      estimatedCompletionSeconds,
      status: 'pending',
    }

    // Note: In a full implementation, we would:
    // 1. Persist the export request to a separate repository
    // 2. Publish an event to trigger async processing
    // 3. The async processor would:
    //    - Collect data from all relevant sources
    //    - Format according to specified format
    //    - Store in secure temporary storage
    //    - Notify user via email with download link
    //    - Set expiration (e.g., 7 days)

    return Result.ok(exportRequest)
  }
}
