/**
 * Create Audit Log Batch Command
 *
 * Creates multiple audit log entries in a single batch operation.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { AuditLog } from '@/domain/audit/aggregates/audit-log'
import { AuditAction } from '@/domain/audit/value-objects/audit-action'
import { AuditSeverity } from '@/domain/audit/value-objects/audit-severity'
import { ResourceType } from '@/domain/audit/value-objects/resource-type'
import { ActorInfo } from '@/domain/audit/value-objects/actor-info'
import { ResourceChange } from '@/domain/audit/value-objects/resource-change'
import type { IAuditLogRepository } from '@/domain/audit/repositories/audit-log-repository'
import type { ActorInput, ChangeInput } from './create-audit-log'

export interface AuditLogInput {
  action: string
  actor: ActorInput
  resourceType: string
  resourceId: string
  resourceName?: string
  severity?: string
  change?: ChangeInput
  sourceEventId?: string
  metadata?: Record<string, unknown>
}

/**
 * Command to create multiple audit log entries in a batch
 */
export class CreateAuditLogBatchCommand extends BaseCommand<string[]> {
  readonly commandType = 'audit.createLogBatch'

  constructor(
    readonly logs: AuditLogInput[],
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for CreateAuditLogBatchCommand
 */
export class CreateAuditLogBatchHandler
  implements ICommandHandler<CreateAuditLogBatchCommand, string[]>
{
  readonly handlesCommand = 'audit.createLogBatch'

  constructor(private readonly repository: IAuditLogRepository) {}

  async execute(
    command: CreateAuditLogBatchCommand
  ): Promise<Result<string[], ApplicationError>> {
    if (command.logs.length === 0) {
      return Result.ok([])
    }

    if (command.logs.length > 100) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Batch size cannot exceed 100 entries'
        )
      )
    }

    const auditLogs: AuditLog[] = []
    const errors: string[] = []

    // Validate and create all audit logs
    for (let i = 0; i < command.logs.length; i++) {
      const input = command.logs[i]
      if (!input) continue
      const result = await this.createAuditLog(input, command.correlationId)

      if (Result.isOk(result)) {
        auditLogs.push(result.value)
      } else {
        errors.push(`Entry ${i}: ${result.error.message}`)
      }
    }

    // If any errors, fail the entire batch
    if (errors.length > 0) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Batch validation failed: ${errors.join('; ')}`
        )
      )
    }

    // Save all audit logs in batch
    const saveResult = await this.repository.saveBatch(auditLogs)
    if (!Result.isOk(saveResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          saveResult.error.message
        )
      )
    }

    return Result.ok(auditLogs.map(log => log.id.value))
  }

  private async createAuditLog(
    input: AuditLogInput,
    correlationId?: string
  ): Promise<Result<AuditLog, ApplicationError>> {
    // 1. Validate action
    const actionResult = AuditAction.create(input.action)
    if (!Result.isOk(actionResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Invalid action: ${actionResult.error.message}`
        )
      )
    }

    // 2. Create actor info
    const actorResult = ActorInfo.create({
      userId: input.actor.userId,
      userRole: input.actor.userRole,
      ipAddress: input.actor.ipAddress,
      userAgent: input.actor.userAgent,
      sessionId: input.actor.sessionId,
      impersonatedBy: input.actor.impersonatedBy,
    })
    if (!Result.isOk(actorResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Invalid actor: ${actorResult.error.message}`
        )
      )
    }

    // 3. Validate resource type
    const resourceTypeResult = ResourceType.create(input.resourceType)
    if (!Result.isOk(resourceTypeResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Invalid resource type: ${resourceTypeResult.error.message}`
        )
      )
    }

    // 4. Create severity
    let severity: AuditSeverity | undefined
    if (input.severity) {
      const severityResult = AuditSeverity.create(input.severity)
      if (!Result.isOk(severityResult)) {
        return Result.fail(
          new ApplicationError(
            AppErrorCodes.APP_VALIDATION_ERROR,
            `Invalid severity: ${severityResult.error.message}`
          )
        )
      }
      severity = severityResult.value
    }

    // 5. Create resource change if provided
    let resourceChange: ResourceChange | undefined
    if (input.change) {
      const changeResult = ResourceChange.create({
        oldData: input.change.oldData,
        newData: input.change.newData,
        sensitiveFields: resourceTypeResult.value.sensitiveFields,
      })
      if (!Result.isOk(changeResult)) {
        return Result.fail(
          new ApplicationError(
            AppErrorCodes.APP_VALIDATION_ERROR,
            `Invalid change: ${changeResult.error.message}`
          )
        )
      }
      resourceChange = changeResult.value
    }

    // 6. Create the audit log aggregate
    const auditLogResult = AuditLog.create({
      action: actionResult.value,
      actor: actorResult.value,
      resourceType: resourceTypeResult.value,
      resourceId: input.resourceId,
      resourceName: input.resourceName,
      severity,
      change: resourceChange,
      sourceEventId: input.sourceEventId,
      correlationId,
      metadata: input.metadata,
    })

    if (!Result.isOk(auditLogResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          auditLogResult.error.message
        )
      )
    }

    return Result.ok(auditLogResult.value)
  }
}
