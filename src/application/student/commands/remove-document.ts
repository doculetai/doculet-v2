/**
 * Remove Document Command
 *
 * Removes a document reference from a student's profile.
 * This does not delete the actual document, only the association
 * between the student profile and the document.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { type IStudentRepository } from '@/domain/student'
import { StudentId } from '@/domain/student/value-objects'
import { DocumentId } from '@/domain/document/value-objects/document-id'

/**
 * Command to remove a document from student profile
 */
export class RemoveDocumentCommand extends BaseCommand<void> {
  readonly commandType = 'student.removeDocument'

  constructor(
    readonly studentId: string,
    readonly documentId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for RemoveDocumentCommand
 */
export class RemoveDocumentHandler
  implements ICommandHandler<RemoveDocumentCommand, void>
{
  readonly handlesCommand = 'student.removeDocument'

  constructor(private readonly repository: IStudentRepository) {}

  async execute(
    command: RemoveDocumentCommand
  ): Promise<Result<void, ApplicationError>> {
    // 1. Validate student ID
    const studentIdResult = StudentId.create(command.studentId)
    if (!Result.isOk(studentIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid student ID format'
        )
      )
    }

    // 2. Validate document ID
    const documentIdResult = DocumentId.create(command.documentId)
    if (!Result.isOk(documentIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid document ID format'
        )
      )
    }

    // 3. Load the student
    const studentResult = await this.repository.findById(studentIdResult.value)
    if (!Result.isOk(studentResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          `Student not found: ${command.studentId}`
        )
      )
    }

    const student = studentResult.value

    // 4. Execute domain command (removeDocument takes documentId as string)
    const removeResult = student.removeDocument(command.documentId)
    if (!Result.isOk(removeResult)) {
      return Result.fail(
        new ApplicationError(AppErrorCodes.NOT_FOUND, removeResult.error.message)
      )
    }

    // 5. Save changes
    const saveResult = await this.repository.update(student)
    if (!Result.isOk(saveResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          saveResult.error.message
        )
      )
    }

    return Result.ok(undefined)
  }
}
