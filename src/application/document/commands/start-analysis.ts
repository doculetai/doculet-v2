/**
 * Start Analysis Command
 *
 * Initiates AI-powered document analysis.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { DocumentId } from '@/domain/document/value-objects/document-id'
import type { IDocumentRepository } from '@/domain/document/repositories'

/**
 * Command to start document analysis
 */
export class StartAnalysisCommand extends BaseCommand<void> {
  readonly commandType = 'document.startAnalysis'

  constructor(
    readonly documentId: string,
    readonly requestingUserId: string,
    readonly aiModel: string = 'claude-3-sonnet',
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for StartAnalysisCommand
 */
export class StartAnalysisHandler
  implements ICommandHandler<StartAnalysisCommand, void>
{
  readonly handlesCommand = 'document.startAnalysis'

  constructor(private readonly repository: IDocumentRepository) {}

  async execute(
    command: StartAnalysisCommand
  ): Promise<Result<void, ApplicationError>> {
    // 1. Validate document ID
    const docIdResult = DocumentId.create(command.documentId)
    if (!Result.isOk(docIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid document ID format'
        )
      )
    }

    // 2. Load document
    const documentResult = await this.repository.findById(docIdResult.value)
    if (!Result.isOk(documentResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.HANDLER_NOT_FOUND,
          `Document not found: ${command.documentId}`
        )
      )
    }
    const document = documentResult.value

    // 3. Authorization check
    if (document.userId.value !== command.requestingUserId) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_UNAUTHORIZED,
          'Not authorized to analyze this document'
        )
      )
    }

    // 4. Start analysis (domain operation)
    const analysisResult = document.startAnalysis(command.aiModel)
    if (!Result.isOk(analysisResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          `Cannot start analysis: ${analysisResult.error.message}`
        )
      )
    }

    // 5. Save changes
    const updateResult = await this.repository.update(document)
    if (!Result.isOk(updateResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          `Failed to update document: ${updateResult.error.message}`
        )
      )
    }

    // Note: Actual AI analysis dispatch would be handled by a domain event handler
    // or an external service triggered by the DocumentAnalysisStartedEvent

    return Result.ok(undefined)
  }
}
