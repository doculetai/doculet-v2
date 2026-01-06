/**
 * Submit For Verification Command
 *
 * Submits the student profile for verification.
 * This transitions the student's status from 'profile_complete' to 'documents_pending',
 * indicating that the student is ready for document verification.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { type IStudentRepository } from '@/domain/student'
import { StudentId } from '@/domain/student/value-objects'

/**
 * Command to submit student for verification
 */
export class SubmitForVerificationCommand extends BaseCommand<void> {
  readonly commandType = 'student.submitForVerification'

  constructor(
    readonly studentId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for SubmitForVerificationCommand
 */
export class SubmitForVerificationHandler
  implements ICommandHandler<SubmitForVerificationCommand, void>
{
  readonly handlesCommand = 'student.submitForVerification'

  constructor(private readonly repository: IStudentRepository) {}

  async execute(
    command: SubmitForVerificationCommand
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

    // 2. Load the student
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

    // 3. Validate student is ready for verification submission
    // (has completed profile - the domain method will check other requirements)
    if (!student.isProfileComplete) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Student profile must be completed before submitting for verification'
        )
      )
    }

    // 4. Execute domain command - transitions status to documents_pending
    // The domain method validates all requirements internally
    const submitResult = student.submitForVerification('initial', student.documentIds.slice())
    if (!Result.isOk(submitResult)) {
      return Result.fail(
        new ApplicationError(AppErrorCodes.CONFLICT, submitResult.error.message)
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
