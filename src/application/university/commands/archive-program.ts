/**
 * Archive Program Command
 *
 * Admin archives (soft-deletes) a program.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { ProgramId } from '@/domain/university/value-objects/program-id'
import type { IProgramRepository } from '@/domain/university/repositories/program-repository'

/**
 * Command to archive a program
 */
export class ArchiveProgramCommand extends BaseCommand<void> {
  readonly commandType = 'university.archiveProgram'

  constructor(
    readonly programId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for ArchiveProgramCommand
 */
export class ArchiveProgramHandler
  implements ICommandHandler<ArchiveProgramCommand, void>
{
  readonly handlesCommand = 'university.archiveProgram'

  constructor(private readonly repository: IProgramRepository) {}

  async execute(
    command: ArchiveProgramCommand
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

    // 2. Check if already archived
    if (!program.isActive) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'This program is already archived'
        )
      )
    }

    // 3. Archive the program
    program.archive()

    // 4. Save the updated program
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
