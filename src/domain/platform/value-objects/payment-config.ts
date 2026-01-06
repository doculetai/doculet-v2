/**
 * Payment Configuration Value Object
 *
 * Value object for payment gateway settings.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

export type PaymentProvider = 'paystack' | 'stripe'

export interface PaymentConfigProps {
  paymentProvider: PaymentProvider
  paystackPublicKey?: string
  paystackSecretKey?: string
  defaultCurrency: string
  minPaymentAmountKobo: number
  maxPaymentAmountKobo: number
  paymentTimeoutMinutes: number
}

export class PaymentConfig {
  private constructor(
    public readonly paymentProvider: PaymentProvider,
    public readonly paystackPublicKey: string | undefined,
    public readonly paystackSecretKey: string | undefined,
    public readonly defaultCurrency: string,
    public readonly minPaymentAmountKobo: number,
    public readonly maxPaymentAmountKobo: number,
    public readonly paymentTimeoutMinutes: number
  ) {}

  static create(props: PaymentConfigProps): Result<PaymentConfig, ValidationError> {
    // Validate payment provider
    const validProviders: PaymentProvider[] = ['paystack', 'stripe']
    if (!validProviders.includes(props.paymentProvider)) {
      return Result.fail(
        new ValidationError(`Payment provider must be one of: ${validProviders.join(', ')}`)
      )
    }

    // If using PayStack, validate keys
    if (props.paymentProvider === 'paystack') {
      if (!props.paystackPublicKey || props.paystackPublicKey.trim().length === 0) {
        return Result.fail(new ValidationError('PayStack public key is required'))
      }
      if (!props.paystackSecretKey || props.paystackSecretKey.trim().length === 0) {
        return Result.fail(new ValidationError('PayStack secret key is required'))
      }
    }

    // Validate currency
    if (!props.defaultCurrency || props.defaultCurrency.trim().length === 0) {
      return Result.fail(new ValidationError('Default currency is required'))
    }
    if (props.defaultCurrency.length !== 3) {
      return Result.fail(new ValidationError('Currency must be a 3-letter ISO code (e.g., NGN)'))
    }

    // Validate min payment amount
    if (props.minPaymentAmountKobo < 0) {
      return Result.fail(new ValidationError('Minimum payment amount cannot be negative'))
    }

    // Validate max payment amount
    if (props.maxPaymentAmountKobo < props.minPaymentAmountKobo) {
      return Result.fail(
        new ValidationError('Maximum payment amount must be greater than or equal to minimum')
      )
    }

    // Validate payment timeout
    if (props.paymentTimeoutMinutes < 1 || props.paymentTimeoutMinutes > 1440) {
      return Result.fail(
        new ValidationError('Payment timeout must be between 1 and 1440 minutes (24 hours)')
      )
    }

    return Result.ok(
      new PaymentConfig(
        props.paymentProvider,
        props.paystackPublicKey?.trim(),
        props.paystackSecretKey?.trim(),
        props.defaultCurrency.trim().toUpperCase(),
        props.minPaymentAmountKobo,
        props.maxPaymentAmountKobo,
        props.paymentTimeoutMinutes
      )
    )
  }

  static fromJSON(data: unknown): Result<PaymentConfig, ValidationError> {
    if (!data || typeof data !== 'object') {
      return Result.fail(new ValidationError('Invalid payment config data'))
    }

    const props = data as Partial<PaymentConfigProps>

    return PaymentConfig.create({
      paymentProvider: (props.paymentProvider as PaymentProvider) || 'paystack',
      paystackPublicKey: props.paystackPublicKey,
      paystackSecretKey: props.paystackSecretKey,
      defaultCurrency: props.defaultCurrency || 'NGN',
      minPaymentAmountKobo: props.minPaymentAmountKobo ?? 100000, // 1000 NGN
      maxPaymentAmountKobo: props.maxPaymentAmountKobo ?? 100000000, // 1,000,000 NGN
      paymentTimeoutMinutes: props.paymentTimeoutMinutes ?? 30,
    })
  }

  toJSON(): PaymentConfigProps {
    return {
      paymentProvider: this.paymentProvider,
      paystackPublicKey: this.paystackPublicKey, // Note: This should be masked in DTOs
      paystackSecretKey: this.paystackSecretKey, // Note: This should be masked in DTOs
      defaultCurrency: this.defaultCurrency,
      minPaymentAmountKobo: this.minPaymentAmountKobo,
      maxPaymentAmountKobo: this.maxPaymentAmountKobo,
      paymentTimeoutMinutes: this.paymentTimeoutMinutes,
    }
  }

  equals(other: PaymentConfig): boolean {
    return (
      this.paymentProvider === other.paymentProvider &&
      this.paystackPublicKey === other.paystackPublicKey &&
      this.paystackSecretKey === other.paystackSecretKey &&
      this.defaultCurrency === other.defaultCurrency &&
      this.minPaymentAmountKobo === other.minPaymentAmountKobo &&
      this.maxPaymentAmountKobo === other.maxPaymentAmountKobo &&
      this.paymentTimeoutMinutes === other.paymentTimeoutMinutes
    )
  }
}

