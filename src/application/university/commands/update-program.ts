/**
 * Update Program Command
 *
 * Admin updates an existing program.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { ProgramId } from '@/domain/university/value-objects/program-id'
import { Intake, type IntakeSeason } from '@/domain/university/value-objects/intake'
import { FundingRequirement, type FundingPeriod } from '@/domain/university/value-objects/funding-requirement'
import type { IProgramRepository } from '@/domain/university/repositories/program-repository'

export interface FundingUpdateInput {
  tuitionCentsUSD?: number
  livingExpensesCentsUSD?: number
  healthInsuranceCentsUSD?: number
  booksCentsUSD?: number
  transportationCentsUSD?: number
  otherCentsUSD?: number
  period?: FundingPeriod
  programDurationMonths?: number
}

export interface IntakeUpdateInput {
  season: IntakeSeason
  year: number
}

/**
 * Command to update a program
 */
export class UpdateProgramCommand extends BaseCommand<void> {
  readonly commandType = 'university.updateProgram'

  constructor(
    readonly programId: string,
    readonly updates: {
      name?: string
      code?: string
      department?: string
      description?: string
      funding?: FundingUpdateInput
      intakes?: IntakeUpdateInput[]
      applicationDeadlines?: Record<string, Date>
    },
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for UpdateProgramCommand
 */
export class UpdateProgramHandler
  implements ICommandHandler<UpdateProgramCommand, void>
{
  readonly handlesCommand = 'university.updateProgram'

  constructor(private readonly repository: IProgramRepository) {}

  async execute(
    command: UpdateProgramCommand
  ): Promise<Result<void, ApplicationError>> {
    // 1. Find the program
    const id = ProgramId.fromTrusted(command.programId)
    const programResult = await this.repository.findById(id)

    if (!Result.isOk(programResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          `Program not found: ${command.programId}`
        )
      )
    }

    const program = programResult.value
    const updates = command.updates

    // 2. Check code uniqueness if changing
    if (updates.code && updates.code !== program.code) {
      const isUnique = await this.repository.isCodeUnique(
        program.universityId,
        updates.code,
        id
      )
      if (!isUnique) {
        return Result.fail(
          new ApplicationError(
            AppErrorCodes.CONFLICT,
            `Program code '${updates.code}' already exists in this university`
          )
        )
      }
    }

    // 3. Update funding if provided
    if (updates.funding) {
      const currentFunding = program.fundingRequirement
      const fundingResult = FundingRequirement.create({
        tuitionCentsUSD: updates.funding.tuitionCentsUSD ?? currentFunding.tuitionCents,
        livingExpensesCentsUSD: updates.funding.livingExpensesCentsUSD ?? currentFunding.livingExpensesCents,
        healthInsuranceCentsUSD: updates.funding.healthInsuranceCentsUSD ?? currentFunding.healthInsuranceCents,
        booksCentsUSD: updates.funding.booksCentsUSD ?? currentFunding.booksCents,
        transportationCentsUSD: updates.funding.transportationCentsUSD ?? currentFunding.transportationCents,
        otherCentsUSD: updates.funding.otherCentsUSD ?? currentFunding.otherCents,
        period: updates.funding.period ?? currentFunding.period,
        programDurationMonths: updates.funding.programDurationMonths ?? currentFunding.programDurationMonths,
      })

      if (!Result.isOk(fundingResult)) {
        return Result.fail(
          new ApplicationError(
            AppErrorCodes.APP_VALIDATION_ERROR,
            `Invalid funding requirement: ${fundingResult.error.message}`
          )
        )
      }

      program.updateFundingRequirement(fundingResult.value)
    }

    // 4. Update intakes if provided
    if (updates.intakes) {
      const intakes: Intake[] = []
      for (const input of updates.intakes) {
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
      program.updateIntakes(intakes)
    }

    // 5. Update deadlines if provided
    if (updates.applicationDeadlines) {
      const deadlines = new Map<string, Date>()
      for (const [key, date] of Object.entries(updates.applicationDeadlines)) {
        deadlines.set(key, date)
      }
      program.updateDeadlines(deadlines)
    }

    // 6. Update basic info
    if (updates.name) program.updateName(updates.name.trim())
    if (updates.code) program.updateCode(updates.code.trim().toUpperCase())
    if (updates.department) program.updateDepartment(updates.department.trim())
    if (updates.description !== undefined) program.updateDescription(updates.description?.trim() ?? null)

    // 7. Save the updated program
    const saveResult = await this.repository.update(program)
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
