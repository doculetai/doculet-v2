/**
 * Send Notification Command
 *
 * Creates a new notification and queues it for delivery.
 * This is the primary entry point for sending notifications.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { Notification } from '@/domain/notification/aggregates/notification'
import { NotificationRecipient } from '@/domain/notification/entities/notification-recipient'
import { NotificationChannel, type NotificationChannelType } from '@/domain/notification/value-objects/notification-channel'
import { NotificationPriority, type NotificationPriorityType } from '@/domain/notification/value-objects/notification-priority'
import { TemplateId } from '@/domain/notification/value-objects/template-id'
import { TemplateVariables, type TemplateVariablesData } from '@/domain/notification/value-objects/template-variables'
import type { INotificationRepository } from '@/domain/notification/repositories/notification-repository'
import type { INotificationPreferenceChecker } from '@/domain/notification/services/notification-preference-checker'

/**
 * Command to send a new notification
 */
export class SendNotificationCommand extends BaseCommand<string> {
  readonly commandType = 'notification.send'

  constructor(
    readonly userId: string,
    readonly channel: NotificationChannelType,
    readonly priority: NotificationPriorityType,
    readonly templateId: string,
    readonly variables: TemplateVariablesData,
    readonly recipientDestination: string,
    readonly recipientName?: string,
    readonly subject?: string,
    readonly scheduledFor?: Date,
    readonly expiresAt?: Date,
    readonly sourceEventId?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for SendNotificationCommand
 */
export class SendNotificationHandler
  implements ICommandHandler<SendNotificationCommand, string>
{
  readonly handlesCommand = 'notification.send'

  constructor(
    private readonly repository: INotificationRepository,
    private readonly preferenceChecker?: INotificationPreferenceChecker
  ) {}

  async execute(
    command: SendNotificationCommand
  ): Promise<Result<string, ApplicationError>> {
    // 1. Validate user ID
    if (!command.userId || typeof command.userId !== 'string') {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'User ID is required'
        )
      )
    }

    // 2. Validate and create channel
    const channelResult = NotificationChannel.create(command.channel)
    if (!Result.isOk(channelResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Invalid channel: ${channelResult.error.message}`
        )
      )
    }

    // 3. Validate and create priority
    const priorityResult = NotificationPriority.create(command.priority)
    if (!Result.isOk(priorityResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Invalid priority: ${priorityResult.error.message}`
        )
      )
    }

    // 4. Validate and create template ID
    const templateIdResult = TemplateId.create(command.templateId)
    if (!Result.isOk(templateIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Invalid template ID: ${templateIdResult.error.message}`
        )
      )
    }

    // 5. Create template variables
    const variablesResult = TemplateVariables.create(command.variables)
    if (!Result.isOk(variablesResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Invalid variables: ${variablesResult.error.message}`
        )
      )
    }

    // 6. Create recipient
    const recipientResult = NotificationRecipient.create({
      userId: command.userId,
      destination: command.recipientDestination,
      channel: channelResult.value,
      displayName: command.recipientName,
    })
    if (!Result.isOk(recipientResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Invalid recipient: ${recipientResult.error.message}`
        )
      )
    }

    // 7. Check user preferences (if checker provided)
    if (this.preferenceChecker) {
      const prefResult = await this.preferenceChecker.canSend(
        command.userId,
        channelResult.value.value,
        priorityResult.value.value,
        templateIdResult.value.value
      )
      if (!prefResult.canSend) {
        return Result.fail(
          new ApplicationError(
            AppErrorCodes.APP_VALIDATION_ERROR,
            `Notification blocked by user preferences: ${prefResult.reason ?? 'User has disabled this notification type'}`
          )
        )
      }
    }

    // 8. Create the notification aggregate
    const notificationResult = Notification.create({
      userId: command.userId,
      recipient: recipientResult.value,
      channel: channelResult.value,
      priority: priorityResult.value,
      templateId: templateIdResult.value,
      variables: variablesResult.value,
      subject: command.subject,
      scheduledFor: command.scheduledFor,
      expiresAt: command.expiresAt,
      sourceEventId: command.sourceEventId,
      correlationId: command.correlationId,
    })

    if (!Result.isOk(notificationResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          notificationResult.error.message
        )
      )
    }

    // 9. Save the notification
    const saveResult = await this.repository.save(notificationResult.value)
    if (!Result.isOk(saveResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          saveResult.error.message
        )
      )
    }

    return Result.ok(notificationResult.value.id.value)
  }
}
