/**
 * Add Document Command
 *
 * Adds a document reference to a student's profile.
 * This creates a link between a student and their uploaded documents,
 * allowing the student to track and manage their document submissions.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { type IStudentRepository } from '@/domain/student'
import { StudentId } from '@/domain/student/value-objects'
import { DocumentId } from '@/domain/document/value-objects/document-id'
import type { IDocumentRepository } from '@/domain/document/repositories'

/**
 * Document type for student documents
 */
export type StudentDocumentType =
  | 'passport'
  | 'transcript'
  | 'degree_certificate'
  | 'english_proficiency'
  | 'financial_statement'
  | 'recommendation_letter'
  | 'personal_statement'
  | 'cv'
  | 'birth_certificate'
  | 'medical_report'
  | 'other'

/**
 * Command to add a document to student profile
 */
export class AddDocumentCommand extends BaseCommand<void> {
  readonly commandType = 'student.addDocument'

  constructor(
    readonly studentId: string,
    readonly documentId: string,
    readonly documentType: StudentDocumentType,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for AddDocumentCommand
 */
export class AddDocumentHandler
  implements ICommandHandler<AddDocumentCommand, void>
{
  readonly handlesCommand = 'student.addDocument'

  constructor(
    private readonly studentRepository: IStudentRepository,
    private readonly documentRepository: IDocumentRepository
  ) {}

  async execute(
    command: AddDocumentCommand
  ): Promise<Result<void, ApplicationError>> {
    // 1. Validate student ID
    const studentIdResult = StudentId.create(command.studentId)
    if (!Result.isOk(studentIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid student ID'
        )
      )
    }
    const studentId = studentIdResult.value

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
    const studentResult = await this.studentRepository.findById(
      studentId
    )
    if (!Result.isOk(studentResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          `Student not found: ${command.studentId}`
        )
      )
    }

    const student = studentResult.value

    // 4. Verify the document exists
    const documentResult = await this.documentRepository.findById(
      documentIdResult.value
    )
    if (!Result.isOk(documentResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          `Document not found: ${command.documentId}`
        )
      )
    }

    const document = documentResult.value

    // 5. Verify document belongs to the student (StudentId = UserId)
    if (document.userId.value !== student.id.toString()) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_UNAUTHORIZED,
          'Document does not belong to this student'
        )
      )
    }

    // 6. Execute domain command (addDocument takes documentId as string)
    const addResult = student.addDocument(command.documentId, command.documentType)
    if (!Result.isOk(addResult)) {
      return Result.fail(
        new ApplicationError(AppErrorCodes.CONFLICT, addResult.error.message)
      )
    }

    // 7. Save changes
    const saveResult = await this.studentRepository.update(student)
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
