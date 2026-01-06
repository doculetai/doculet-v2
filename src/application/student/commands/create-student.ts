/**
 * Create Student Command
 *
 * Creates a new Student aggregate for a user with the student role.
 * This command is typically invoked after user registration when
 * the user role is 'student'.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { UserId as UserDomainUserId } from '@/domain/shared/value-objects/user-id'
import { UserId as SharedUserId } from '@/domain/shared/value-objects/user-id'
import type { IUserRepository } from '@/domain/user/repositories'
import { Student, type IStudentRepository } from '@/domain/student'
import { AcademicLevel, StudyMode } from '@/domain/student/value-objects'
import type { AcademicLevelType } from '@/domain/student/value-objects/academic-level'
import type { StudyModeType } from '@/domain/student/value-objects/study-mode'

// Re-export types for consumers of this command
export type { AcademicLevelType, StudyModeType }

/**
 * Command to create a new student profile
 */
export class CreateStudentCommand extends BaseCommand<string> {
  readonly commandType = 'student.createStudent'

  constructor(
    readonly userId: string,
    readonly targetUniversity?: string,
    readonly targetProgram?: string,
    readonly intakeYear?: number,
    readonly academicLevel?: AcademicLevelType,
    readonly studyMode?: StudyModeType,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for CreateStudentCommand
 */
export class CreateStudentHandler
  implements ICommandHandler<CreateStudentCommand, string>
{
  readonly handlesCommand = 'student.createStudent'

  constructor(
    private readonly studentRepository: IStudentRepository,
    private readonly userRepository: IUserRepository
  ) {}

  async execute(
    command: CreateStudentCommand
  ): Promise<Result<string, ApplicationError>> {
    // 1. Validate user ID for user domain
    const userDomainIdResult = UserDomainUserId.create(command.userId)
    if (!Result.isOk(userDomainIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid user ID format'
        )
      )
    }

    // 2. Load and validate the user exists with student role
    const userResult = await this.userRepository.findById(userDomainIdResult.value)
    if (!Result.isOk(userResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          `User not found: ${command.userId}`
        )
      )
    }

    const user = userResult.value

    // 3. Verify user has student role
    if (!user.role.isStudent()) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'User must have student role to create student profile'
        )
      )
    }

    // 4. Create shared UserId for student domain operations
    const sharedUserIdResult = SharedUserId.create(command.userId)
    if (!Result.isOk(sharedUserIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid user ID format'
        )
      )
    }

    // 5. Check if student profile already exists
    const existingStudent = await this.studentRepository.findByUserId(
      sharedUserIdResult.value
    )
    if (Result.isOk(existingStudent)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          'Student profile already exists for this user'
        )
      )
    }

    // 6. Parse optional value objects
    let academicLevel: AcademicLevel | undefined
    if (command.academicLevel) {
      const levelResult = AcademicLevel.create(command.academicLevel)
      if (!Result.isOk(levelResult)) {
        return Result.fail(
          new ApplicationError(AppErrorCodes.APP_VALIDATION_ERROR, levelResult.error.message)
        )
      }
      academicLevel = levelResult.value
    }

    let studyMode: StudyMode | undefined
    if (command.studyMode) {
      const modeResult = StudyMode.create(command.studyMode)
      if (!Result.isOk(modeResult)) {
        return Result.fail(
          new ApplicationError(AppErrorCodes.APP_VALIDATION_ERROR, modeResult.error.message)
        )
      }
      studyMode = modeResult.value
    }

    // 7. Create the student aggregate
    const studentResult = Student.create({
      userId: sharedUserIdResult.value,
      targetUniversity: command.targetUniversity,
      targetProgram: command.targetProgram,
      intakeYear: command.intakeYear,
      academicLevel,
      studyMode,
    })

    if (!Result.isOk(studentResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          studentResult.error.message
        )
      )
    }

    // 8. Save the student
    const saveResult = await this.studentRepository.save(studentResult.value)
    if (!Result.isOk(saveResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          saveResult.error.message
        )
      )
    }

    return Result.ok(studentResult.value.id.value)
  }
}
