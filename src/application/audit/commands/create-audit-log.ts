/**
 * Create Audit Log Command
 *
 * Creates a new immutable audit log entry.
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

export interface ActorInput {
  userId: string
  userRole: string
  ipAddress?: string
  userAgent?: string
  sessionId?: string
  impersonatedBy?: string
}

export interface ChangeInput {
  oldData?: Record<string, unknown>
  newData?: Record<string, unknown>
}

/**
 * Command to create a new audit log entry
 */
export class CreateAuditLogCommand extends BaseCommand<string> {
  readonly commandType = 'audit.createLog'

  constructor(
    readonly action: string,
    readonly actor: ActorInput,
    readonly resourceType: string,
    readonly resourceId: string,
    readonly resourceName?: string,
    readonly severity?: string,
    readonly change?: ChangeInput,
    readonly sourceEventId?: string,
    readonly metadata?: Record<string, unknown>,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for CreateAuditLogCommand
 */
export class CreateAuditLogHandler
  implements ICommandHandler<CreateAuditLogCommand, string>
{
  readonly handlesCommand = 'audit.createLog'

  constructor(private readonly repository: IAuditLogRepository) {}

  async execute(
    command: CreateAuditLogCommand
  ): Promise<Result<string, ApplicationError>> {
    // 1. Validate and create action
    const actionResult = AuditAction.create(command.action)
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
      userId: command.actor.userId,
      userRole: command.actor.userRole,
      ipAddress: command.actor.ipAddress,
      userAgent: command.actor.userAgent,
      sessionId: command.actor.sessionId,
      impersonatedBy: command.actor.impersonatedBy,
    })
    if (!Result.isOk(actorResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Invalid actor: ${actorResult.error.message}`
        )
      )
    }

    // 3. Validate and create resource type
    const resourceTypeResult = ResourceType.create(command.resourceType)
    if (!Result.isOk(resourceTypeResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Invalid resource type: ${resourceTypeResult.error.message}`
        )
      )
    }

    // 4. Create severity (use action's default if not provided)
    let severity: AuditSeverity | undefined
    if (command.severity) {
      const severityResult = AuditSeverity.create(command.severity)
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
    if (command.change) {
      const changeResult = ResourceChange.create({
        oldData: command.change.oldData,
        newData: command.change.newData,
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
      resourceId: command.resourceId,
      resourceName: command.resourceName,
      severity,
      change: resourceChange,
      sourceEventId: command.sourceEventId,
      correlationId: command.correlationId,
      metadata: command.metadata,
    })

    if (!Result.isOk(auditLogResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          auditLogResult.error.message
        )
      )
    }

    // 7. Save the audit log
    const saveResult = await this.repository.save(auditLogResult.value)
    if (!Result.isOk(saveResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          saveResult.error.message
        )
      )
    }

    return Result.ok(auditLogResult.value.id.value)
  }
}
