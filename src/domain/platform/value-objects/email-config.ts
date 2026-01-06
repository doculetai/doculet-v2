/**
 * Email Configuration Value Object
 *
 * Value object for email/SMTP settings.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

export type SMTPProvider = 'resend' | 'smtp' | 'ses'
export type SMTPEncryption = 'tls' | 'ssl'

export interface EmailConfigProps {
  smtpProvider: SMTPProvider
  smtpHost?: string
  smtpPort?: number
  smtpUsername?: string
  smtpPassword?: string
  smtpEncryption?: SMTPEncryption
  fromEmail: string
  fromName: string
  replyToEmail?: string
  testEmailEnabled: boolean
}

export class EmailConfig {
  private constructor(
    public readonly smtpProvider: SMTPProvider,
    public readonly smtpHost: string | undefined,
    public readonly smtpPort: number | undefined,
    public readonly smtpUsername: string | undefined,
    public readonly smtpPassword: string | undefined,
    public readonly smtpEncryption: SMTPEncryption | undefined,
    public readonly fromEmail: string,
    public readonly fromName: string,
    public readonly replyToEmail: string | undefined,
    public readonly testEmailEnabled: boolean
  ) {}

  static create(props: EmailConfigProps): Result<EmailConfig, ValidationError> {
    // Validate SMTP provider
    const validProviders: SMTPProvider[] = ['resend', 'smtp', 'ses']
    if (!validProviders.includes(props.smtpProvider)) {
      return Result.fail(
        new ValidationError(`SMTP provider must be one of: ${validProviders.join(', ')}`)
      )
    }

    // If using custom SMTP, validate required fields
    if (props.smtpProvider === 'smtp') {
      if (!props.smtpHost || props.smtpHost.trim().length === 0) {
        return Result.fail(new ValidationError('SMTP host is required for custom SMTP'))
      }
      if (!props.smtpPort || props.smtpPort < 1 || props.smtpPort > 65535) {
        return Result.fail(
          new ValidationError('SMTP port must be between 1 and 65535')
        )
      }
      if (!props.smtpEncryption) {
        return Result.fail(new ValidationError('SMTP encryption is required for custom SMTP'))
      }
    }

    // Validate from email
    if (!props.fromEmail || props.fromEmail.trim().length === 0) {
      return Result.fail(new ValidationError('From email is required'))
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(props.fromEmail)) {
      return Result.fail(new ValidationError('From email must be a valid email address'))
    }

    // Validate from name
    if (!props.fromName || props.fromName.trim().length === 0) {
      return Result.fail(new ValidationError('From name is required'))
    }
    if (props.fromName.length > 100) {
      return Result.fail(new ValidationError('From name must be 100 characters or less'))
    }

    // Validate reply-to email if provided
    if (props.replyToEmail && !emailRegex.test(props.replyToEmail)) {
      return Result.fail(new ValidationError('Reply-to email must be a valid email address'))
    }

    return Result.ok(
      new EmailConfig(
        props.smtpProvider,
        props.smtpHost?.trim(),
        props.smtpPort,
        props.smtpUsername?.trim(),
        props.smtpPassword, // Don't trim passwords
        props.smtpEncryption,
        props.fromEmail.trim().toLowerCase(),
        props.fromName.trim(),
        props.replyToEmail?.trim().toLowerCase(),
        props.testEmailEnabled
      )
    )
  }

  static fromJSON(data: unknown): Result<EmailConfig, ValidationError> {
    if (!data || typeof data !== 'object') {
      return Result.fail(new ValidationError('Invalid email config data'))
    }

    const props = data as Partial<EmailConfigProps>

    return EmailConfig.create({
      smtpProvider: (props.smtpProvider as SMTPProvider) || 'resend',
      smtpHost: props.smtpHost,
      smtpPort: props.smtpPort,
      smtpUsername: props.smtpUsername,
      smtpPassword: props.smtpPassword,
      smtpEncryption: props.smtpEncryption,
      fromEmail: props.fromEmail || 'noreply@doculet.com',
      fromName: props.fromName || 'Doculet',
      replyToEmail: props.replyToEmail,
      testEmailEnabled: props.testEmailEnabled ?? false,
    })
  }

  toJSON(): EmailConfigProps {
    return {
      smtpProvider: this.smtpProvider,
      smtpHost: this.smtpHost,
      smtpPort: this.smtpPort,
      smtpUsername: this.smtpUsername,
      smtpPassword: this.smtpPassword, // Note: This should be masked in DTOs
      smtpEncryption: this.smtpEncryption,
      fromEmail: this.fromEmail,
      fromName: this.fromName,
      replyToEmail: this.replyToEmail,
      testEmailEnabled: this.testEmailEnabled,
    }
  }

  equals(other: EmailConfig): boolean {
    return (
      this.smtpProvider === other.smtpProvider &&
      this.smtpHost === other.smtpHost &&
      this.smtpPort === other.smtpPort &&
      this.smtpUsername === other.smtpUsername &&
      this.smtpPassword === other.smtpPassword &&
      this.smtpEncryption === other.smtpEncryption &&
      this.fromEmail === other.fromEmail &&
      this.fromName === other.fromName &&
      this.replyToEmail === other.replyToEmail &&
      this.testEmailEnabled === other.testEmailEnabled
    )
  }
}

