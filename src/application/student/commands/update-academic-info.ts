/**
 * Update Academic Info Command
 *
 * Partially updates the student's academic information.
 * This allows students to modify their target university, program,
 * intake year, academic level, or study mode individually or in combination.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { type IStudentRepository } from '@/domain/student'
import { StudentId, AcademicLevel, StudyMode } from '@/domain/student/value-objects'
import type { AcademicLevelType } from '@/domain/student/value-objects/academic-level'
import type { StudyModeType } from '@/domain/student/value-objects/study-mode'

/**
 * Academic info update data
 */
export interface AcademicInfoUpdates {
  targetUniversity?: string
  targetProgram?: string
  intakeYear?: number
  academicLevel?: AcademicLevelType
  studyMode?: StudyModeType
}

/**
 * Command to update student academic information
 */
export class UpdateAcademicInfoCommand extends BaseCommand<void> {
  readonly commandType = 'student.updateAcademicInfo'

  constructor(
    readonly studentId: string,
    readonly updates: AcademicInfoUpdates,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for UpdateAcademicInfoCommand
 */
export class UpdateAcademicInfoHandler
  implements ICommandHandler<UpdateAcademicInfoCommand, void>
{
  readonly handlesCommand = 'student.updateAcademicInfo'

  constructor(private readonly repository: IStudentRepository) {}

  async execute(
    command: UpdateAcademicInfoCommand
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

    // 3. Validate update data
    if (Object.keys(command.updates).length === 0) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'No updates provided'
        )
      )
    }

    // 4. Validate individual fields if provided
    if (
      command.updates.targetUniversity !== undefined &&
      command.updates.targetUniversity.trim() === ''
    ) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Target university cannot be empty'
        )
      )
    }

    if (
      command.updates.targetProgram !== undefined &&
      command.updates.targetProgram.trim() === ''
    ) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Target program cannot be empty'
        )
      )
    }

    if (command.updates.intakeYear !== undefined) {
      const currentYear = new Date().getFullYear()
      if (command.updates.intakeYear < currentYear) {
        return Result.fail(
          new ApplicationError(
            AppErrorCodes.APP_VALIDATION_ERROR,
            'Intake year must be current year or later'
          )
        )
      }
    }

    // 5. Parse value objects for update
    let academicLevel: AcademicLevel | undefined
    if (command.updates.academicLevel) {
      const levelResult = AcademicLevel.create(command.updates.academicLevel)
      if (!Result.isOk(levelResult)) {
        return Result.fail(
          new ApplicationError(AppErrorCodes.APP_VALIDATION_ERROR, levelResult.error.message)
        )
      }
      academicLevel = levelResult.value
    }

    let studyMode: StudyMode | undefined
    if (command.updates.studyMode) {
      const modeResult = StudyMode.create(command.updates.studyMode)
      if (!Result.isOk(modeResult)) {
        return Result.fail(
          new ApplicationError(AppErrorCodes.APP_VALIDATION_ERROR, modeResult.error.message)
        )
      }
      studyMode = modeResult.value
    }

    // 6. Execute domain command
    const updateResult = student.updateAcademicInfo({
      targetUniversity: command.updates.targetUniversity,
      targetProgram: command.updates.targetProgram,
      intakeYear: command.updates.intakeYear,
      academicLevel,
      studyMode,
    })
    if (!Result.isOk(updateResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          updateResult.error.message
        )
      )
    }

    // 7. Save changes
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
