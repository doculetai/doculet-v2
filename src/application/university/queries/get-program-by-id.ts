/**
 * Get Program By ID Query
 *
 * Retrieves full program details by ID.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { ProgramId } from '@/domain/university/value-objects/program-id'
import type { IProgramRepository } from '@/domain/university/repositories/program-repository'
import type { ProgramDTO } from '../dto'
import { mapProgramToDTO } from './mappers'

/**
 * Query to get a program by ID
 */
export class GetProgramByIdQuery extends BaseQuery<ProgramDTO> {
  readonly queryType = 'university.getProgramById'

  constructor(
    readonly programId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetProgramByIdQuery
 */
export class GetProgramByIdHandler
  implements IQueryHandler<GetProgramByIdQuery, ProgramDTO>
{
  readonly handlesQuery = 'university.getProgramById'

  constructor(private readonly repository: IProgramRepository) {}

  async execute(
    query: GetProgramByIdQuery
  ): Promise<Result<ProgramDTO, ApplicationError>> {
    // 1. Validate program ID
    if (!query.programId) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Program ID is required'
        )
      )
    }

    // 2. Find the program
    const id = ProgramId.fromTrusted(query.programId)
    const programResult = await this.repository.findById(id)

    if (!Result.isOk(programResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          `Program not found: ${query.programId}`
        )
      )
    }

    // 3. Map to DTO and return
    return Result.ok(mapProgramToDTO(programResult.value))
  }
}
