/**
 * Update Platform Settings Command
 *
 * Updates platform settings for a specific category.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { IPlatformSettingsRepository } from '@/domain/platform/repositories'
import {
  GeneralConfig,
  SecurityConfig,
  EmailConfig,
  PaymentConfig,
  NotificationConfig,
} from '@/domain/platform/value-objects'
import type { PlatformSettingsDTO } from '../dto/platform-settings-dto'
import type { SettingsCategory } from '@/domain/platform/aggregates/platform-settings'

/**
 * Command to update platform settings
 */
export class UpdatePlatformSettingsCommand extends BaseCommand<PlatformSettingsDTO> {
  readonly commandType = 'platform.updateSettings'

  constructor(
    readonly category: SettingsCategory,
    readonly settings: Partial<
      | GeneralConfig
      | SecurityConfig
      | EmailConfig
      | PaymentConfig
      | NotificationConfig
    >,
    readonly updatedBy: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for UpdatePlatformSettingsCommand
 */
export class UpdatePlatformSettingsHandler
  implements ICommandHandler<UpdatePlatformSettingsCommand, PlatformSettingsDTO>
{
  readonly handlesCommand = 'platform.updateSettings'

  constructor(
    private readonly settingsRepository: IPlatformSettingsRepository
  ) {}

  async execute(
    command: UpdatePlatformSettingsCommand
  ): Promise<Result<PlatformSettingsDTO, ApplicationError>> {
    // 1. Load existing settings
    const loadResult = await this.settingsRepository.load()
    if (!Result.isOk(loadResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          `Failed to load settings: ${loadResult.error.message}`
        )
      )
    }

    const settings = loadResult.value

    // 2. Update the appropriate category
    switch (command.category) {
      case 'general': {
        const configResult = GeneralConfig.fromJSON(command.settings)
        if (Result.isErr(configResult)) {
          return Result.fail(
            new ApplicationError(
              AppErrorCodes.APP_VALIDATION_ERROR,
              `Invalid general settings: ${configResult.error.message}`
            )
          )
        }
        const updateDomainResult = settings.updateGeneral(
          configResult.value,
          command.updatedBy
        )
        if (Result.isErr(updateDomainResult)) {
          return Result.fail(
            new ApplicationError(
              AppErrorCodes.APP_VALIDATION_ERROR,
              `Failed to update general settings: ${updateDomainResult.error.message}`
            )
          )
        }
        break
      }

      case 'security': {
        const configResult = SecurityConfig.fromJSON(command.settings)
        if (Result.isErr(configResult)) {
          return Result.fail(
            new ApplicationError(
              AppErrorCodes.APP_VALIDATION_ERROR,
              `Invalid security settings: ${configResult.error.message}`
            )
          )
        }
        const updateDomainResult = settings.updateSecurity(
          configResult.value,
          command.updatedBy
        )
        if (Result.isErr(updateDomainResult)) {
          return Result.fail(
            new ApplicationError(
              AppErrorCodes.APP_VALIDATION_ERROR,
              `Failed to update security settings: ${updateDomainResult.error.message}`
            )
          )
        }
        break
      }

      case 'email': {
        const configResult = EmailConfig.fromJSON(command.settings)
        if (Result.isErr(configResult)) {
          return Result.fail(
            new ApplicationError(
              AppErrorCodes.APP_VALIDATION_ERROR,
              `Invalid email settings: ${configResult.error.message}`
            )
          )
        }
        const updateDomainResult = settings.updateEmail(
          configResult.value,
          command.updatedBy
        )
        if (Result.isErr(updateDomainResult)) {
          return Result.fail(
            new ApplicationError(
              AppErrorCodes.APP_VALIDATION_ERROR,
              `Failed to update email settings: ${updateDomainResult.error.message}`
            )
          )
        }
        break
      }

      case 'payments': {
        const configResult = PaymentConfig.fromJSON(command.settings)
        if (Result.isErr(configResult)) {
          return Result.fail(
            new ApplicationError(
              AppErrorCodes.APP_VALIDATION_ERROR,
              `Invalid payment settings: ${configResult.error.message}`
            )
          )
        }
        const updateDomainResult = settings.updatePayments(
          configResult.value,
          command.updatedBy
        )
        if (Result.isErr(updateDomainResult)) {
          return Result.fail(
            new ApplicationError(
              AppErrorCodes.APP_VALIDATION_ERROR,
              `Failed to update payment settings: ${updateDomainResult.error.message}`
            )
          )
        }
        break
      }

      case 'notifications': {
        const configResult = NotificationConfig.fromJSON(command.settings)
        if (Result.isErr(configResult)) {
          return Result.fail(
            new ApplicationError(
              AppErrorCodes.APP_VALIDATION_ERROR,
              `Invalid notification settings: ${configResult.error.message}`
            )
          )
        }
        const updateDomainResult = settings.updateNotifications(
          configResult.value,
          command.updatedBy
        )
        if (Result.isErr(updateDomainResult)) {
          return Result.fail(
            new ApplicationError(
              AppErrorCodes.APP_VALIDATION_ERROR,
              `Failed to update notification settings: ${updateDomainResult.error.message}`
            )
          )
        }
        break
      }

      default:
        return Result.fail(
          new ApplicationError(
            AppErrorCodes.APP_VALIDATION_ERROR,
            `Unknown category: ${command.category}`
          )
        )
    }

    // 3. Save settings
    const saveResult = await this.settingsRepository.save(settings)
    if (!Result.isOk(saveResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          `Failed to save settings: ${saveResult.error.message}`
        )
      )
    }

    // 4. Map to DTO
    const dto: PlatformSettingsDTO = {
      general: settings.general?.toJSON(),
      security: settings.security?.toJSON(),
      email: this.mapEmailToDTO(settings.email),
      payments: this.mapPaymentsToDTO(settings.payments),
      notifications: settings.notifications?.toJSON(),
    }

    return Result.ok(dto)
  }

  private mapEmailToDTO(email: EmailConfig | null): PlatformSettingsDTO['email'] {
    if (!email) return undefined

    const config = email.toJSON()
    return {
      smtpProvider: config.smtpProvider,
      smtpHost: config.smtpHost || null,
      smtpPort: config.smtpPort || null,
      smtpUsername: config.smtpUsername || null,
      smtpPassword: null, // Always masked
      smtpEncryption: config.smtpEncryption,
      fromEmail: config.fromEmail,
      fromName: config.fromName,
      replyToEmail: config.replyToEmail,
      testEmailEnabled: config.testEmailEnabled,
    }
  }

  private mapPaymentsToDTO(
    payments: PaymentConfig | null
  ): PlatformSettingsDTO['payments'] {
    if (!payments) return undefined

    const config = payments.toJSON()
    return {
      paymentProvider: config.paymentProvider,
      paystackPublicKey: config.paystackPublicKey || null,
      paystackSecretKey: null, // Always masked
      defaultCurrency: config.defaultCurrency,
      minPaymentAmountKobo: config.minPaymentAmountKobo,
      maxPaymentAmountKobo: config.maxPaymentAmountKobo,
      paymentTimeoutMinutes: config.paymentTimeoutMinutes,
    }
  }
}

