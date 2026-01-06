/**
 * Termii Domain Adapter
 *
 * Service layer that uses the Termii client to provide SMS functionality.
 * This protects the domain from external API changes.
 */

import { Result } from '@/domain/shared/types'
import type {
  ISMSService,
  ISMSServiceExtended,
  OTPSendResult,
  OTPVerificationResult,
  PhoneVerificationResult,
  SMSSendResult,
  SMSApiError,
} from '@/domain/notification/services/sms-service.interface'
import { SMSApiError as DomainSMSApiError } from '@/domain/notification/services/sms-service.interface'
import { TermiiClient, createTermiiClient } from './termii-client'
import type { TermiiConfig } from './types'

/**
 * Interface for SMS service (infrastructure-level)
 * @deprecated Use ISMSService from @/domain/notification/services instead
 * This interface is kept for backwards compatibility but implementations
 * should implement the domain interface.
 */
export interface ILegacySMSService {
  sendOTP(phoneNumber: string, code: string): Promise<Result<OTPSendResult, SMSApiError>>
  sendNotification(phoneNumber: string, message: string): Promise<Result<SMSSendResult, SMSApiError>>
  verifyNumber(phoneNumber: string): Promise<Result<PhoneVerificationResult, SMSApiError>>
  isConfigured(): boolean
}

/**
 * Termii implementation of SMS service
 *
 * Implements the domain-level ISMSService interface to provide
 * dependency inversion - the domain layer defines the interface,
 * and this infrastructure adapter implements it.
 */
export class TermiiSMSService implements ISMSServiceExtended {
  private readonly client: TermiiClient
  private readonly senderId: string

  constructor(config?: Partial<TermiiConfig>) {
    this.client = createTermiiClient(config)
    this.senderId = config?.senderId || process.env.TERMII_SENDER_ID || 'Doculet'
  }

  /**
   * Check if the service is properly configured
   */
  isConfigured(): boolean {
    return this.client.isConfigured()
  }

  /**
   * Send an OTP to a phone number
   * This sends a custom OTP message (you provide the code)
   */
  async sendOTP(
    phoneNumber: string,
    code: string
  ): Promise<Result<OTPSendResult, SMSApiError>> {
    const message = `Your verification code is: ${code}. Valid for 10 minutes. Do not share this code.`

    const result = await this.client.sendSms({
      to: phoneNumber,
      sms: message,
      type: 'plain',
      channel: 'generic',
    })

    if (!result.success) {
      return Result.fail(new DomainSMSApiError(result.error || 'Failed to send OTP'))
    }

    return Result.ok({
      success: true,
      messageId: result.messageId,
    })
  }

  /**
   * Send a notification message
   */
  async sendNotification(
    phoneNumber: string,
    message: string
  ): Promise<Result<SMSSendResult, SMSApiError>> {
    const result = await this.client.sendSms({
      to: phoneNumber,
      sms: message,
      type: 'plain',
      channel: 'generic',
    })

    if (!result.success) {
      return Result.fail(new DomainSMSApiError(result.error || 'Failed to send SMS'))
    }

    return Result.ok({
      success: true,
      messageId: result.messageId,
    })
  }

  /**
   * Verify a phone number using carrier lookup
   */
  async verifyNumber(
    phoneNumber: string
  ): Promise<Result<PhoneVerificationResult, SMSApiError>> {
    const result = await this.client.getPhoneInsight({
      phone_number: phoneNumber,
    })

    if (!result.success) {
      return Result.fail(new DomainSMSApiError(result.error || 'Phone verification failed'))
    }

    return Result.ok({
      isValid: result.isValid,
      carrier: result.carrier,
      lineType: result.lineType,
      countryCode: result.countryCode,
    })
  }

  // ==========================================================================
  // Extended Methods (ISMSServiceExtended)
  // ==========================================================================

  /**
   * Send OTP using Termii's native OTP system
   */
  async sendProviderOTP(
    phoneNumber: string,
    options?: {
      pinLength?: number
      pinAttempts?: number
      pinTimeToLive?: number
    }
  ): Promise<Result<OTPSendResult, SMSApiError>> {
    const result = await this.client.sendOtp({
      to: phoneNumber,
      from: this.senderId,
      message_type: 'NUMERIC',
      pin_type: 'NUMERIC',
      pin_length: options?.pinLength || 6,
      pin_attempts: options?.pinAttempts || 3,
      pin_time_to_live: options?.pinTimeToLive || 10,
      channel: 'generic',
    })

    if (!result.success || !result.pinId) {
      return Result.fail(new DomainSMSApiError(result.error || 'Failed to send OTP'))
    }

    return Result.ok({
      success: true,
      pinId: result.pinId,
    })
  }

  /**
   * Verify OTP using Termii's native verification
   */
  async verifyProviderOTP(
    pinId: string,
    pin: string
  ): Promise<Result<OTPVerificationResult, SMSApiError>> {
    const result = await this.client.verifyOtp({
      pinId,
      pin,
    })

    if (!result.success) {
      return Result.fail(new DomainSMSApiError(result.error || 'OTP verification failed'))
    }

    return Result.ok({
      verified: result.verified,
    })
  }

  /**
   * Send bulk SMS messages
   */
  async sendBulk(
    messages: Array<{ phoneNumber: string; message: string }>
  ): Promise<Result<SMSSendResult[], SMSApiError>> {
    // Termii supports bulk, but we implement as sequential for simplicity
    // In production, you might want to use Termii's bulk endpoint
    const results: SMSSendResult[] = []

    for (const msg of messages) {
      const result = await this.client.sendSms({
        to: msg.phoneNumber,
        sms: msg.message,
        type: 'plain',
        channel: 'generic',
      })

      results.push({
        success: result.success,
        messageId: result.messageId,
      })
    }

    return Result.ok(results)
  }

  /**
   * Get account balance
   * Note: Termii returns balance in SMS responses, this is a simplified implementation
   */
  async getBalance(): Promise<Result<{ balance: number; currency: string }, SMSApiError>> {
    // Termii doesn't have a dedicated balance endpoint that we know of
    // Balance is typically returned in send responses
    // This is a placeholder that would need to be implemented based on actual API
    return Result.fail(
      new DomainSMSApiError('Balance check not implemented. Balance is returned with each SMS send.')
    )
  }
}

/**
 * Create a Termii SMS service instance
 *
 * Returns an implementation of the domain ISMSService interface.
 */
export function createSMSService(config?: Partial<TermiiConfig>): ISMSService {
  return new TermiiSMSService(config)
}

/**
 * Create a Termii SMS service instance with extended capabilities
 *
 * Returns an implementation of the domain ISMSServiceExtended interface.
 */
export function createExtendedSMSService(config?: Partial<TermiiConfig>): ISMSServiceExtended {
  return new TermiiSMSService(config)
}
