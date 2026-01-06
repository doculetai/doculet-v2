/**
 * Create Program Command
 *
 * Admin creates a new program.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { Program } from '@/domain/university/entities/program'
import { UniversityId } from '@/domain/university/value-objects/university-id'
import { ProgramType, type ProgramTypeValue } from '@/domain/university/value-objects/program-type'
import { Intake, type IntakeSeason } from '@/domain/university/value-objects/intake'
import { FundingRequirement, type FundingPeriod } from '@/domain/university/value-objects/funding-requirement'
import type { IProgramRepository } from '@/domain/university/repositories/program-repository'

export interface FundingInput {
  tuitionCentsUSD: number
  livingExpensesCentsUSD: number
  healthInsuranceCentsUSD?: number
  booksCentsUSD?: number
  transportationCentsUSD?: number
  otherCentsUSD?: number
  period: FundingPeriod
  programDurationMonths: number
}

export interface IntakeInput {
  season: IntakeSeason
  year: number
}

/**
 * Command to create a new program
 */
export class CreateProgramCommand extends BaseCommand<string> {
  readonly commandType = 'university.createProgram'

  constructor(
    readonly universityId: string,
    readonly name: string,
    readonly code: string,
    readonly type: ProgramTypeValue,
    readonly department: string,
    readonly funding: FundingInput,
    readonly intakes: IntakeInput[],
    readonly description?: string,
    readonly applicationDeadlines?: Record<string, Date>,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for CreateProgramCommand
 */
export class CreateProgramHandler
  implements ICommandHandler<CreateProgramCommand, string>
{
  readonly handlesCommand = 'university.createProgram'

  constructor(private readonly repository: IProgramRepository) {}

  async execute(
    command: CreateProgramCommand
  ): Promise<Result<string, ApplicationError>> {
    // 1. Validate inputs
    if (!command.name || command.name.trim().length < 3) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Program name is required (minimum 3 characters)'
        )
      )
    }

    if (!command.code || command.code.trim().length < 2) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Program code is required (minimum 2 characters)'
        )
      )
    }

    // 2. Check code uniqueness
    const universityId = UniversityId.fromTrusted(command.universityId)
    const isUnique = await this.repository.isCodeUnique(universityId, command.code)
    if (!isUnique) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          `Program code '${command.code}' already exists in this university`
        )
      )
    }

    // 3. Create program type
    const typeResult = ProgramType.create(command.type)
    if (!Result.isOk(typeResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Invalid program type: ${typeResult.error.message}`
        )
      )
    }

    // 4. Create funding requirement
    const fundingResult = FundingRequirement.create(command.funding)
    if (!Result.isOk(fundingResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Invalid funding requirement: ${fundingResult.error.message}`
        )
      )
    }

    // 5. Create intakes
    const intakes: Intake[] = []
    for (const input of command.intakes) {
      const intakeResult = Intake.create(input)
      if (!Result.isOk(intakeResult)) {
        return Result.fail(
          new ApplicationError(
            AppErrorCodes.APP_VALIDATION_ERROR,
            `Invalid intake: ${intakeResult.error.message}`
          )
        )
      }
      intakes.push(intakeResult.value)
    }

    // 6. Build deadlines map
    const deadlines = new Map<string, Date>()
    if (command.applicationDeadlines) {
      for (const [key, date] of Object.entries(command.applicationDeadlines)) {
        deadlines.set(key, date)
      }
    }

    // 7. Create the program entity
    const programResult = Program.create({
      universityId,
      name: command.name.trim(),
      code: command.code.trim().toUpperCase(),
      type: typeResult.value,
      department: command.department.trim(),
      description: command.description?.trim(),
      fundingRequirement: fundingResult.value,
      availableIntakes: intakes,
      applicationDeadlines: deadlines,
    })

    if (!Result.isOk(programResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          programResult.error.message
        )
      )
    }

    // 8. Save the program
    const saveResult = await this.repository.save(programResult.value)
    if (!Result.isOk(saveResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          saveResult.error.message
        )
      )
    }

    return Result.ok(programResult.value.id.value)
  }
}
