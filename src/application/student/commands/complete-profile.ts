/**
 * Complete Student Profile Command
 *
 * Completes the student profile with all required academic information.
 * This is typically called during the onboarding process when the student
 * provides their target university, program, and other academic details.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { IStudentRepository } from '@/domain/student'
import { StudentId, AcademicLevel, StudyMode } from '@/domain/student/value-objects'
import type { AcademicLevelType } from '@/domain/student/value-objects/academic-level'
import type { StudyModeType } from '@/domain/student/value-objects/study-mode'

/**
 * Command to complete student profile
 */
export class CompleteProfileCommand extends BaseCommand<void> {
  readonly commandType = 'student.completeProfile'

  constructor(
    readonly studentId: string,
    readonly targetUniversity: string,
    readonly targetProgram: string,
    readonly intakeYear: number,
    readonly academicLevel: AcademicLevelType,
    readonly studyMode: StudyModeType,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for CompleteProfileCommand
 */
export class CompleteProfileHandler
  implements ICommandHandler<CompleteProfileCommand, void>
{
  readonly handlesCommand = 'student.completeProfile'

  constructor(private readonly repository: IStudentRepository) {}

  async execute(
    command: CompleteProfileCommand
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

    // 3. Validate required fields
    if (!command.targetUniversity || command.targetUniversity.trim() === '') {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Target university is required'
        )
      )
    }

    if (!command.targetProgram || command.targetProgram.trim() === '') {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Target program is required'
        )
      )
    }

    if (!command.intakeYear || command.intakeYear < new Date().getFullYear()) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Intake year must be current year or later'
        )
      )
    }

    // 4. Parse value objects
    const academicLevelResult = AcademicLevel.create(command.academicLevel)
    if (!Result.isOk(academicLevelResult)) {
      return Result.fail(
        new ApplicationError(AppErrorCodes.APP_VALIDATION_ERROR, academicLevelResult.error.message)
      )
    }

    const studyModeResult = StudyMode.create(command.studyMode)
    if (!Result.isOk(studyModeResult)) {
      return Result.fail(
        new ApplicationError(AppErrorCodes.APP_VALIDATION_ERROR, studyModeResult.error.message)
      )
    }

    // 5. Execute domain command
    const completeResult = student.completeProfile({
      targetUniversity: command.targetUniversity,
      targetProgram: command.targetProgram,
      intakeYear: command.intakeYear,
      academicLevel: academicLevelResult.value,
      studyMode: studyModeResult.value,
    })

    if (!Result.isOk(completeResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          completeResult.error.message
        )
      )
    }

    // 6. Save changes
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
