/**
 * Record Extracted Data Command
 *
 * Records the results of AI document analysis.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { DocumentId } from '@/domain/document/value-objects/document-id'
import { ExtractedData, type DetectedIssue } from '@/domain/document/entities/extracted-data'
import type { IDocumentRepository } from '@/domain/document/repositories'

/**
 * Input format for extracted financial data
 */
export interface ExtractedAmountInput {
  amountInSmallestUnit: number
  currency: string
  label?: string
}

/**
 * Command to record extracted data from AI analysis
 */
export class RecordExtractedDataCommand extends BaseCommand<void> {
  readonly commandType = 'document.recordExtractedData'

  constructor(
    readonly documentId: string,
    readonly confidence: number,
    readonly rawData: Record<string, unknown>,
    readonly extractedText?: string,
    readonly amounts?: ExtractedAmountInput[],
    readonly dates?: { date: Date; label?: string }[],
    readonly entities?: { name: string; type: string; value: string }[],
    readonly detectedIssues?: DetectedIssue[],
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for RecordExtractedDataCommand
 */
export class RecordExtractedDataHandler
  implements ICommandHandler<RecordExtractedDataCommand, void>
{
  readonly handlesCommand = 'document.recordExtractedData'

  constructor(private readonly repository: IDocumentRepository) {}

  async execute(
    command: RecordExtractedDataCommand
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

    // 3. Create ExtractedData entity
    const extractedDataResult = ExtractedData.create({
      documentId: command.documentId,
      extractedAt: new Date(),
      aiModel: 'document-ai-v1',
      confidence: command.confidence,
      rawText: command.extractedText,
      detectedIssues: command.detectedIssues ?? [],
      metadata: command.rawData,
    })

    if (!Result.isOk(extractedDataResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Invalid extracted data: ${extractedDataResult.error.message}`
        )
      )
    }

    // 4. Record extracted data (domain operation)
    const recordResult = document.recordExtractedData(extractedDataResult.value)
    if (!Result.isOk(recordResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          `Cannot record extracted data: ${recordResult.error.message}`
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

    return Result.ok(undefined)
  }
}
