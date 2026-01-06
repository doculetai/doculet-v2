/**
 * NotificationRecipient Entity
 *
 * Represents the recipient of a notification with delivery details.
 */

import { Entity, EntityId } from '@/domain/shared/entities/entity'
import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'
import { NotificationChannel, type NotificationChannelType } from '../value-objects/notification-channel'

interface RecipientProps {
  userId: string
  channel: NotificationChannel
  destination: string // email address, phone number, device token, or user ID for in-app
  displayName?: string
}

interface ReconstitutedRecipientProps extends RecipientProps {
  id: EntityId
}

export class NotificationRecipient extends Entity<EntityId> {
  private readonly _userId: string
  private readonly _channel: NotificationChannel
  private readonly _destination: string
  private readonly _displayName: string | null

  private constructor(
    id: EntityId,
    props: {
      userId: string
      channel: NotificationChannel
      destination: string
      displayName: string | null
    }
  ) {
    super(id)
    this._userId = props.userId
    this._channel = props.channel
    this._destination = props.destination
    this._displayName = props.displayName
  }

  get userId(): string {
    return this._userId
  }

  get channel(): NotificationChannel {
    return this._channel
  }

  get destination(): string {
    return this._destination
  }

  get displayName(): string | null {
    return this._displayName
  }

  get maskedDestination(): string {
    if (this._channel.isEmail()) {
      return this.maskEmail(this._destination)
    }
    if (this._channel.isSms()) {
      return this.maskPhone(this._destination)
    }
    return this._destination
  }

  private maskEmail(email: string): string {
    const [local, domain] = email.split('@')
    if (!local || !domain) return '***@***'
    const maskedLocal = local.length > 2
      ? `${local[0]}***${local[local.length - 1]}`
      : '***'
    return `${maskedLocal}@${domain}`
  }

  private maskPhone(phone: string): string {
    if (phone.length <= 4) return '****'
    return `***${phone.slice(-4)}`
  }

  static create(props: RecipientProps): Result<NotificationRecipient, ValidationError> {
    if (!props.userId || typeof props.userId !== 'string') {
      return Result.fail(new ValidationError('User ID is required', 'userId'))
    }

    if (!props.destination || typeof props.destination !== 'string') {
      return Result.fail(new ValidationError('Destination is required', 'destination'))
    }

    // Validate destination format based on channel
    const validationResult = NotificationRecipient.validateDestination(
      props.channel.value,
      props.destination
    )
    if (!Result.isOk(validationResult)) {
      return Result.fail(validationResult.error)
    }

    return Result.ok(
      new NotificationRecipient(EntityId.generate(), {
        userId: props.userId,
        channel: props.channel,
        destination: props.destination.trim(),
        displayName: props.displayName ?? null,
      })
    )
  }

  static reconstitute(props: ReconstitutedRecipientProps): Result<NotificationRecipient, ValidationError> {
    // Validate required fields during reconstitution
    if (!props.id) {
      return Result.fail(new ValidationError('ID is required for reconstitution', 'id'))
    }

    if (!props.userId || typeof props.userId !== 'string') {
      return Result.fail(new ValidationError('User ID is required', 'userId'))
    }

    if (!props.destination || typeof props.destination !== 'string') {
      return Result.fail(new ValidationError('Destination is required', 'destination'))
    }

    if (!props.channel) {
      return Result.fail(new ValidationError('Channel is required', 'channel'))
    }

    return Result.ok(
      new NotificationRecipient(props.id, {
        userId: props.userId,
        channel: props.channel,
        destination: props.destination,
        displayName: props.displayName ?? null,
      })
    )
  }

  private static validateDestination(
    channel: NotificationChannelType,
    destination: string
  ): Result<void, ValidationError> {
    switch (channel) {
      case 'email': {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
        if (!emailRegex.test(destination)) {
          return Result.fail(new ValidationError('Invalid email address', 'destination'))
        }
        break
      }
      case 'sms': {
        // Basic phone validation - starts with + and has 10-15 digits
        const phoneRegex = /^\+?[1-9]\d{9,14}$/
        if (!phoneRegex.test(destination.replace(/[\s-]/g, ''))) {
          return Result.fail(new ValidationError('Invalid phone number', 'destination'))
        }
        break
      }
      case 'push': {
        // Device tokens are typically 64+ characters
        if (destination.length < 32) {
          return Result.fail(new ValidationError('Invalid device token', 'destination'))
        }
        break
      }
      case 'in_app': {
        // In-app just needs a valid user ID (UUID or similar)
        if (destination.length < 1) {
          return Result.fail(new ValidationError('Invalid user ID', 'destination'))
        }
        break
      }
    }
    return Result.ok(undefined)
  }

  toJSON(): Record<string, unknown> {
    return {
      id: this._id.value,
      userId: this._userId,
      channel: this._channel.value,
      destination: this.maskedDestination,
      displayName: this._displayName,
    }
  }
}
