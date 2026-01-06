/**
 * Get Enrollment By ID Query
 *
 * Retrieves full enrollment details by ID.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { EnrollmentId } from '@/domain/university/value-objects/enrollment-id'
import type { IEnrollmentRepository } from '@/domain/university/repositories/enrollment-repository'
import type { EnrollmentDTO } from '../dto'
import { mapEnrollmentToDTO } from './mappers'

/**
 * Query to get an enrollment by ID
 */
export class GetEnrollmentByIdQuery extends BaseQuery<EnrollmentDTO> {
  readonly queryType = 'university.getEnrollmentById'

  constructor(
    readonly enrollmentId: string,
    readonly requesterId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetEnrollmentByIdQuery
 */
export class GetEnrollmentByIdHandler
  implements IQueryHandler<GetEnrollmentByIdQuery, EnrollmentDTO>
{
  readonly handlesQuery = 'university.getEnrollmentById'

  constructor(private readonly repository: IEnrollmentRepository) {}

  async execute(
    query: GetEnrollmentByIdQuery
  ): Promise<Result<EnrollmentDTO, ApplicationError>> {
    // 1. Validate enrollment ID
    if (!query.enrollmentId) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Enrollment ID is required'
        )
      )
    }

    // 2. Find the enrollment
    const id = EnrollmentId.fromTrusted(query.enrollmentId)
    const enrollmentResult = await this.repository.findById(id)

    if (!Result.isOk(enrollmentResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          `Enrollment not found: ${query.enrollmentId}`
        )
      )
    }

    const enrollment = enrollmentResult.value

    // 3. Verify requester has access (student who owns the enrollment)
    if (enrollment.studentId.value !== query.requesterId) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_UNAUTHORIZED,
          'You do not have access to this enrollment'
        )
      )
    }

    // 4. Map to DTO and return
    return Result.ok(mapEnrollmentToDTO(enrollment))
  }
}
