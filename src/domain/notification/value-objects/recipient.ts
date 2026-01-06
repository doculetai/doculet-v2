/**
 * Recipient Value Object
 *
 * Represents the target recipient of a notification with contact details.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

interface RecipientProps {
  userId: string
  email?: string
  phone?: string
  name?: string
  deviceToken?: string
}

export class Recipient {
  private readonly _userId: string
  private readonly _email?: string
  private readonly _phone?: string
  private readonly _name?: string
  private readonly _deviceToken?: string

  private constructor(props: RecipientProps) {
    this._userId = props.userId
    this._email = props.email
    this._phone = props.phone
    this._name = props.name
    this._deviceToken = props.deviceToken
  }

  get userId(): string {
    return this._userId
  }

  get email(): string | undefined {
    return this._email
  }

  get phone(): string | undefined {
    return this._phone
  }

  get name(): string | undefined {
    return this._name
  }

  get deviceToken(): string | undefined {
    return this._deviceToken
  }

  get hasEmail(): boolean {
    return !!this._email
  }

  get hasPhone(): boolean {
    return !!this._phone
  }

  get hasDeviceToken(): boolean {
    return !!this._deviceToken
  }

  get displayName(): string {
    return this._name ?? this._email ?? this._userId
  }

  static create(props: RecipientProps): Result<Recipient, ValidationError> {
    if (!props.userId) {
      return Result.fail(
        new ValidationError('Recipient', 'User ID is required')
      )
    }

    if (props.email && !Recipient.isValidEmail(props.email)) {
      return Result.fail(
        new ValidationError('Recipient', 'Invalid email format')
      )
    }

    if (props.phone && !Recipient.isValidPhone(props.phone)) {
      return Result.fail(
        new ValidationError('Recipient', 'Invalid phone format')
      )
    }

    return Result.ok(new Recipient(props))
  }

  static fromUserId(userId: string): Recipient {
    return new Recipient({ userId })
  }

  static withEmail(userId: string, email: string, name?: string): Result<Recipient, ValidationError> {
    return Recipient.create({ userId, email, name })
  }

  static withPhone(userId: string, phone: string, name?: string): Result<Recipient, ValidationError> {
    return Recipient.create({ userId, phone, name })
  }

  private static isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return emailRegex.test(email)
  }

  private static isValidPhone(phone: string): boolean {
    // Nigerian phone format or international
    const phoneRegex = /^(\+234|0)[789]\d{9}$|^\+\d{10,15}$/
    return phoneRegex.test(phone.replace(/[\s-]/g, ''))
  }

  /**
   * Check if recipient can receive via channel
   */
  canReceiveVia(channel: 'email' | 'sms' | 'in_app' | 'push'): boolean {
    switch (channel) {
      case 'email':
        return this.hasEmail
      case 'sms':
        return this.hasPhone
      case 'in_app':
        return true // Always possible for logged-in users
      case 'push':
        return this.hasDeviceToken
    }
  }

  withEmail(email: string): Result<Recipient, ValidationError> {
    return Recipient.create({
      userId: this._userId,
      email,
      phone: this._phone,
      name: this._name,
      deviceToken: this._deviceToken,
    })
  }

  withPhone(phone: string): Result<Recipient, ValidationError> {
    return Recipient.create({
      userId: this._userId,
      email: this._email,
      phone,
      name: this._name,
      deviceToken: this._deviceToken,
    })
  }

  withDeviceToken(deviceToken: string): Recipient {
    return new Recipient({
      userId: this._userId,
      email: this._email,
      phone: this._phone,
      name: this._name,
      deviceToken,
    })
  }

  equals(other: Recipient): boolean {
    return this._userId === other._userId
  }

  toJSON(): Record<string, unknown> {
    return {
      userId: this._userId,
      email: this._email,
      phone: this._phone,
      name: this._name,
      hasDeviceToken: this.hasDeviceToken,
      displayName: this.displayName,
    }
  }
}
