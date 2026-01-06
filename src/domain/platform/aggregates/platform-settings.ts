/**
 * Platform Settings Aggregate Root
 *
 * Aggregate for managing platform-wide configuration settings.
 * Enforces business rules and publishes domain events.
 */

import { AggregateRoot, EntityId } from '@/domain/shared/entities'
import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'
import {
  GeneralConfig,
  SecurityConfig,
  EmailConfig,
  PaymentConfig,
  NotificationConfig,
} from '../value-objects'
import { PlatformSettingsUpdatedEvent } from '../events'

export type SettingsCategory = 'general' | 'security' | 'email' | 'payments' | 'notifications'

/**
 * Platform Settings aggregate
 */
export class PlatformSettings extends AggregateRoot<EntityId> {
  private _general: GeneralConfig | null = null
  private _security: SecurityConfig | null = null
  private _email: EmailConfig | null = null
  private _payments: PaymentConfig | null = null
  private _notifications: NotificationConfig | null = null
  private _updatedBy: string | null = null

  protected get aggregateType(): string {
    return 'PlatformSettings'
  }

  private constructor(id: EntityId, version: number = 0) {
    super(id, version)
  }

  /**
   * Create a new PlatformSettings aggregate
   */
  static create(): Result<PlatformSettings, ValidationError> {
    const id = EntityId.generate()
    return Result.ok(new PlatformSettings(id, 0))
  }

  /**
   * Reconstruct from persistence
   */
  static fromPersistence(
    id: string,
    version: number,
    settings: {
      general?: GeneralConfig
      security?: SecurityConfig
      email?: EmailConfig
      payments?: PaymentConfig
      notifications?: NotificationConfig
    }
  ): PlatformSettings {
    const aggregate = new PlatformSettings(EntityId.fromString(id), version)
    aggregate._general = settings.general || null
    aggregate._security = settings.security || null
    aggregate._email = settings.email || null
    aggregate._payments = settings.payments || null
    aggregate._notifications = settings.notifications || null
    return aggregate
  }

  /**
   * Get general settings
   */
  get general(): GeneralConfig | null {
    return this._general
  }

  /**
   * Get security settings
   */
  get security(): SecurityConfig | null {
    return this._security
  }

  /**
   * Get email settings
   */
  get email(): EmailConfig | null {
    return this._email
  }

  /**
   * Get payment settings
   */
  get payments(): PaymentConfig | null {
    return this._payments
  }

  /**
   * Get notification settings
   */
  get notifications(): NotificationConfig | null {
    return this._notifications
  }

  /**
   * Get updated by user ID
   */
  get updatedBy(): string | null {
    return this._updatedBy
  }

  /**
   * Update general settings
   */
  updateGeneral(
    config: GeneralConfig,
    updatedBy: string
  ): Result<void, ValidationError> {
    const validationResult = GeneralConfig.create(config.toJSON())
    if (Result.isErr(validationResult)) {
      return validationResult
    }

    this._general = validationResult.value
    this._updatedBy = updatedBy

    this.addDomainEvent(
      this.createEvent(PlatformSettingsUpdatedEvent, {
        category: 'general',
        updatedBy,
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Update security settings
   */
  updateSecurity(
    config: SecurityConfig,
    updatedBy: string
  ): Result<void, ValidationError> {
    const validationResult = SecurityConfig.create(config.toJSON())
    if (Result.isErr(validationResult)) {
      return validationResult
    }

    this._security = validationResult.value
    this._updatedBy = updatedBy

    this.addDomainEvent(
      this.createEvent(PlatformSettingsUpdatedEvent, {
        category: 'security',
        updatedBy,
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Update email settings
   */
  updateEmail(
    config: EmailConfig,
    updatedBy: string
  ): Result<void, ValidationError> {
    const validationResult = EmailConfig.create(config.toJSON())
    if (Result.isErr(validationResult)) {
      return validationResult
    }

    this._email = validationResult.value
    this._updatedBy = updatedBy

    this.addDomainEvent(
      this.createEvent(PlatformSettingsUpdatedEvent, {
        category: 'email',
        updatedBy,
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Update payment settings
   */
  updatePayments(
    config: PaymentConfig,
    updatedBy: string
  ): Result<void, ValidationError> {
    const validationResult = PaymentConfig.create(config.toJSON())
    if (Result.isErr(validationResult)) {
      return validationResult
    }

    this._payments = validationResult.value
    this._updatedBy = updatedBy

    this.addDomainEvent(
      this.createEvent(PlatformSettingsUpdatedEvent, {
        category: 'payments',
        updatedBy,
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Update notification settings
   */
  updateNotifications(
    config: NotificationConfig,
    updatedBy: string
  ): Result<void, ValidationError> {
    const validationResult = NotificationConfig.create(config.toJSON())
    if (Result.isErr(validationResult)) {
      return validationResult
    }

    this._notifications = validationResult.value
    this._updatedBy = updatedBy

    this.addDomainEvent(
      this.createEvent(PlatformSettingsUpdatedEvent, {
        category: 'notifications',
        updatedBy,
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Get all settings as a map
   */
  toMap(): Map<SettingsCategory, unknown> {
    const map = new Map<SettingsCategory, unknown>()
    if (this._general) map.set('general', this._general.toJSON())
    if (this._security) map.set('security', this._security.toJSON())
    if (this._email) map.set('email', this._email.toJSON())
    if (this._payments) map.set('payments', this._payments.toJSON())
    if (this._notifications) map.set('notifications', this._notifications.toJSON())
    return map
  }
}

