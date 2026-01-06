/**
 * Get Platform Settings Query
 *
 * Retrieves platform settings, optionally filtered by category.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { IPlatformSettingsRepository } from '@/domain/platform/repositories'
import type { EmailConfig, PaymentConfig } from '@/domain/platform/value-objects'
import type { PlatformSettingsDTO } from '../dto/platform-settings-dto'
import type { SettingsCategory } from '@/domain/platform/aggregates/platform-settings'

/**
 * Query to get all platform settings
 */
export class GetPlatformSettingsQuery extends BaseQuery<PlatformSettingsDTO> {
  readonly queryType = 'platform.getSettings'

  constructor(correlationId?: string) {
    super(correlationId)
  }
}

/**
 * Query to get platform settings by category
 */
export class GetPlatformSettingsByCategoryQuery extends BaseQuery<
  PlatformSettingsDTO
> {
  readonly queryType = 'platform.getSettingsByCategory'

  constructor(
    readonly category: SettingsCategory,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetPlatformSettingsQuery
 */
export class GetPlatformSettingsHandler
  implements IQueryHandler<GetPlatformSettingsQuery, PlatformSettingsDTO>
{
  readonly handlesQuery = 'platform.getSettings'

  constructor(
    private readonly settingsRepository: IPlatformSettingsRepository
  ) {}

  async execute(
    _query: GetPlatformSettingsQuery
  ): Promise<Result<PlatformSettingsDTO, ApplicationError>> {
    // 1. Load settings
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

    // 2. Map to DTO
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

/**
 * Handler for GetPlatformSettingsByCategoryQuery
 */
export class GetPlatformSettingsByCategoryHandler
  implements
    IQueryHandler<GetPlatformSettingsByCategoryQuery, PlatformSettingsDTO>
{
  readonly handlesQuery = 'platform.getSettingsByCategory'

  constructor(
    private readonly settingsRepository: IPlatformSettingsRepository
  ) {}

  async execute(
    query: GetPlatformSettingsByCategoryQuery
  ): Promise<Result<PlatformSettingsDTO, ApplicationError>> {
    // 1. Load settings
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

    // 2. Map only the requested category to DTO
    const dto: PlatformSettingsDTO = {}

    switch (query.category) {
      case 'general':
        dto.general = settings.general?.toJSON()
        break
      case 'security':
        dto.security = settings.security?.toJSON()
        break
      case 'email':
        dto.email = this.mapEmailToDTO(settings.email)
        break
      case 'payments':
        dto.payments = this.mapPaymentsToDTO(settings.payments)
        break
      case 'notifications':
        dto.notifications = settings.notifications?.toJSON()
        break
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

