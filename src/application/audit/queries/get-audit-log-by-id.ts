/**
 * Get Audit Log By ID Query
 *
 * Retrieves a single audit log entry by its ID.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { AuditLogId } from '@/domain/audit/value-objects/audit-log-id'
import type { IAuditLogRepository } from '@/domain/audit/repositories/audit-log-repository'
import type { AuditLogDTO } from '../dto/audit-log-dto'
import { mapAuditLogToDTO } from './mappers'

/**
 * Query to get an audit log by ID
 */
export class GetAuditLogByIdQuery extends BaseQuery<AuditLogDTO> {
  readonly queryType = 'audit.getById'

  constructor(
    readonly auditLogId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetAuditLogByIdQuery
 */
export class GetAuditLogByIdHandler
  implements IQueryHandler<GetAuditLogByIdQuery, AuditLogDTO>
{
  readonly handlesQuery = 'audit.getById'

  constructor(private readonly repository: IAuditLogRepository) {}

  async execute(
    query: GetAuditLogByIdQuery
  ): Promise<Result<AuditLogDTO, ApplicationError>> {
    // 1. Validate audit log ID
    if (!AuditLogId.isValid(query.auditLogId)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid audit log ID format'
        )
      )
    }

    const auditLogId = AuditLogId.fromString(query.auditLogId)

    // 2. Fetch audit log
    const auditLog = await this.repository.findById(auditLogId)
    if (!auditLog) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          `Audit log not found: ${query.auditLogId}`
        )
      )
    }

    // 3. Map to DTO
    const dto = mapAuditLogToDTO(auditLog)

    return Result.ok(dto)
  }
}
