/**
 * General Configuration Value Object
 *
 * Value object for general platform settings.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

export interface GeneralConfigProps {
  platformName: string
  platformUrl: string
  supportEmail: string
  maintenanceMode: boolean
  allowRegistrations: boolean
}

export class GeneralConfig {
  private constructor(
    public readonly platformName: string,
    public readonly platformUrl: string,
    public readonly supportEmail: string,
    public readonly maintenanceMode: boolean,
    public readonly allowRegistrations: boolean
  ) {}

  static create(props: GeneralConfigProps): Result<GeneralConfig, ValidationError> {
    // Validate platform name
    if (!props.platformName || props.platformName.trim().length === 0) {
      return Result.fail(new ValidationError('Platform name is required'))
    }
    if (props.platformName.length > 100) {
      return Result.fail(new ValidationError('Platform name must be 100 characters or less'))
    }

    // Validate platform URL
    if (!props.platformUrl || props.platformUrl.trim().length === 0) {
      return Result.fail(new ValidationError('Platform URL is required'))
    }
    try {
      new URL(props.platformUrl)
    } catch {
      return Result.fail(new ValidationError('Platform URL must be a valid URL'))
    }

    // Validate support email
    if (!props.supportEmail || props.supportEmail.trim().length === 0) {
      return Result.fail(new ValidationError('Support email is required'))
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(props.supportEmail)) {
      return Result.fail(new ValidationError('Support email must be a valid email address'))
    }

    return Result.ok(
      new GeneralConfig(
        props.platformName.trim(),
        props.platformUrl.trim(),
        props.supportEmail.trim().toLowerCase(),
        props.maintenanceMode,
        props.allowRegistrations
      )
    )
  }

  static fromJSON(data: unknown): Result<GeneralConfig, ValidationError> {
    if (!data || typeof data !== 'object') {
      return Result.fail(new ValidationError('Invalid general config data'))
    }

    const props = data as Partial<GeneralConfigProps>

    return GeneralConfig.create({
      platformName: props.platformName || 'Doculet',
      platformUrl: props.platformUrl || 'https://doculet.com',
      supportEmail: props.supportEmail || 'support@doculet.com',
      maintenanceMode: props.maintenanceMode ?? false,
      allowRegistrations: props.allowRegistrations ?? true,
    })
  }

  toJSON(): GeneralConfigProps {
    return {
      platformName: this.platformName,
      platformUrl: this.platformUrl,
      supportEmail: this.supportEmail,
      maintenanceMode: this.maintenanceMode,
      allowRegistrations: this.allowRegistrations,
    }
  }

  equals(other: GeneralConfig): boolean {
    return (
      this.platformName === other.platformName &&
      this.platformUrl === other.platformUrl &&
      this.supportEmail === other.supportEmail &&
      this.maintenanceMode === other.maintenanceMode &&
      this.allowRegistrations === other.allowRegistrations
    )
  }
}

