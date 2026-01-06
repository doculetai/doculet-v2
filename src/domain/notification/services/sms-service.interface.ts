/**
 * SMS Service Interface
 *
 * Domain-level interface for SMS operations.
 * This interface defines the contract for external SMS providers
 * (e.g., Termii) and can be implemented by different adapters.
 *
 * Following Clean Architecture principles, this interface lives in the domain
 * layer so the application layer can depend on it without coupling to
 * infrastructure details.
 */

import { Result } from '@/domain/shared/types'
import { DomainError } from '@/domain/shared/types/result'
import { ErrorCodes } from '@/domain/shared/errors'

// ============================================================================
// SMS Error Types
// ============================================================================

/**
 * SMS API Error
 */
export class SMSApiError extends DomainError {
  readonly code = ErrorCodes.EXTERNAL_SERVICE_ERROR
  readonly service = 'SMS'
  readonly originalError?: unknown

  constructor(message: string, originalError?: unknown) {
    super(`SMS Service: ${message}`)
    this.originalError = originalError
  }
}

// ============================================================================
// SMS DTOs - Domain-level data transfer objects
// ============================================================================

/**
 * OTP send result
 */
export interface OTPSendResult {
  /** Whether the OTP was sent successfully */
  success: boolean
  /** Pin ID for verification (provider-specific) */
  pinId?: string
  /** Message ID from provider */
  messageId?: string
}

/**
 * OTP verification result
 */
export interface OTPVerificationResult {
  /** Whether verification was successful */
  verified: boolean
  /** Number of attempts remaining (if applicable) */
  attemptsRemaining?: number
}

/**
 * Phone verification result
 */
export interface PhoneVerificationResult {
  /** Whether the phone number is valid */
  isValid: boolean
  /** Carrier/operator name */
  carrier?: string
  /** Line type (mobile, landline, voip) */
  lineType?: string
  /** Country code */
  countryCode?: string
}

/**
 * SMS notification parameters
 */
export interface SMSNotificationParams {
  /** Recipient phone number */
  phoneNumber: string
  /** Message content */
  message: string
  /** Optional sender ID */
  senderId?: string
}

/**
 * SMS send result
 */
export interface SMSSendResult {
  /** Whether the SMS was sent successfully */
  success: boolean
  /** Message ID from provider */
  messageId?: string
}

// ============================================================================
// SMS Service Interface
// ============================================================================

/**
 * SMS Service Interface
 *
 * Defines the contract for SMS operations.
 * Implementations should handle provider-specific details and
 * convert responses to domain types.
 */
export interface ISMSService {
  /**
   * Send an OTP to a phone number
   *
   * @param phoneNumber - The recipient's phone number
   * @param code - The OTP code to send
   * @returns Result containing send result or error
   */
  sendOTP(phoneNumber: string, code: string): Promise<Result<OTPSendResult, SMSApiError>>

  /**
   * Send a notification message
   *
   * @param phoneNumber - The recipient's phone number
   * @param message - The message to send
   * @returns Result indicating success or error
   */
  sendNotification(phoneNumber: string, message: string): Promise<Result<SMSSendResult, SMSApiError>>

  /**
   * Verify a phone number
   *
   * @param phoneNumber - The phone number to verify
   * @returns Result containing verification data or error
   */
  verifyNumber(phoneNumber: string): Promise<Result<PhoneVerificationResult, SMSApiError>>

  /**
   * Check if the SMS service is properly configured
   *
   * @returns true if all required credentials are present
   */
  isConfigured(): boolean
}

/**
 * Extended SMS Service Interface
 *
 * Optional extended interface with additional SMS capabilities.
 * Not all providers may support these operations.
 */
export interface ISMSServiceExtended extends ISMSService {
  /**
   * Send OTP using provider's native OTP system
   *
   * Uses the provider's built-in OTP generation and management.
   *
   * @param phoneNumber - The recipient's phone number
   * @param options - Optional OTP configuration
   * @returns Result containing OTP send result or error
   */
  sendProviderOTP(
    phoneNumber: string,
    options?: {
      pinLength?: number
      pinAttempts?: number
      pinTimeToLive?: number
    }
  ): Promise<Result<OTPSendResult, SMSApiError>>

  /**
   * Verify OTP using provider's native verification
   *
   * Verifies an OTP sent using the provider's OTP system.
   *
   * @param pinId - The pin ID returned from sendProviderOTP
   * @param pin - The OTP entered by the user
   * @returns Result containing verification result or error
   */
  verifyProviderOTP(
    pinId: string,
    pin: string
  ): Promise<Result<OTPVerificationResult, SMSApiError>>

  /**
   * Send bulk SMS messages
   *
   * @param messages - Array of messages with phone numbers
   * @returns Result containing array of send results or error
   */
  sendBulk(
    messages: Array<{ phoneNumber: string; message: string }>
  ): Promise<Result<SMSSendResult[], SMSApiError>>

  /**
   * Get account balance
   *
   * @returns Result containing current balance or error
   */
  getBalance(): Promise<Result<{ balance: number; currency: string }, SMSApiError>>
}
