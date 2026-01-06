/**
 * Create Application Command
 *
 * Student starts a new university application.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { Application } from '@/domain/university/aggregates/application'
import { UniversityId } from '@/domain/university/value-objects/university-id'
import { ProgramId } from '@/domain/university/value-objects/program-id'
import { Intake, type IntakeSeason } from '@/domain/university/value-objects/intake'
import type { IApplicationRepository } from '@/domain/university/repositories/application-repository'
import type { IProgramRepository } from '@/domain/university/repositories/program-repository'

/**
 * Command to create a new application
 */
export class CreateApplicationCommand extends BaseCommand<string> {
  readonly commandType = 'university.createApplication'

  constructor(
    readonly studentId: string,
    readonly universityId: string,
    readonly programId: string,
    readonly intakeSeason: IntakeSeason,
    readonly intakeYear: number,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for CreateApplicationCommand
 */
export class CreateApplicationHandler
  implements ICommandHandler<CreateApplicationCommand, string>
{
  readonly handlesCommand = 'university.createApplication'

  constructor(
    private readonly applicationRepository: IApplicationRepository,
    private readonly programRepository: IProgramRepository
  ) {}

  async execute(
    command: CreateApplicationCommand
  ): Promise<Result<string, ApplicationError>> {
    // 1. Validate inputs
    if (!command.studentId || !command.programId) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Student ID and Program ID are required'
        )
      )
    }

    // 2. Verify program exists and is active
    const programId = ProgramId.fromTrusted(command.programId)
    const programResult = await this.programRepository.findById(programId)

    if (!Result.isOk(programResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          `Program not found: ${command.programId}`
        )
      )
    }

    const program = programResult.value

    if (!program.isActive) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'This program is not currently accepting applications'
        )
      )
    }

    // 3. Create intake value object
    const intakeResult = Intake.create({
      season: command.intakeSeason,
      year: command.intakeYear,
    })

    if (!Result.isOk(intakeResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Invalid intake: ${intakeResult.error.message}`
        )
      )
    }

    // 4. Check for existing application
    const exists = await this.applicationRepository.existsByStudentAndProgram(
      command.studentId,
      programId,
      `${command.intakeSeason}-${command.intakeYear}`
    )

    if (exists) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          'You already have an application for this program and intake'
        )
      )
    }

    // 5. Create the application aggregate
    const universityId = UniversityId.fromTrusted(command.universityId)
    const studentId = UserId.fromTrusted(command.studentId)
    const applicationResult = Application.create({
      studentId,
      universityId,
      programId,
      intake: intakeResult.value,
      fundingRequirement: program.fundingRequirement,
    })

    if (!Result.isOk(applicationResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          applicationResult.error.message
        )
      )
    }

    // 6. Save the application
    const saveResult = await this.applicationRepository.save(applicationResult.value)
    if (!Result.isOk(saveResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          saveResult.error.message
        )
      )
    }

    return Result.ok(applicationResult.value.id.value)
  }
}
