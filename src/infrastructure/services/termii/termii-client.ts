/**
 * Termii API Client
 *
 * Low-level HTTP client for the Termii SMS API.
 * Documentation: https://developers.termii.com
 *
 * Used for Nigerian SMS communications:
 * - SMS notifications
 * - OTP sending and verification
 * - Phone number validation
 */

import {
  TermiiErrorCodes,
  type TermiiConfig,
  type TermiiRequestOptions,
  type TermiiResponse,
  type SendSmsRequest,
  type SendSmsResponse,
  type SendOtpRequest,
  type SendOtpResponse,
  type VerifyOtpRequest,
  type VerifyOtpResponse,
  type PhoneInsightRequest,
  type PhoneInsightResponse,
  type SmsSendResult,
  type OtpSendResult,
  type OtpVerifyResult,
  type PhoneInsightResult,
} from './types'

const DEFAULT_BASE_URL = 'https://api.ng.termii.com/api'
const DEFAULT_SENDER_ID = 'Doculet'

/**
 * Termii API client for SMS communications
 */
export class TermiiClient {
  private readonly config: Required<TermiiConfig>

  constructor(config?: Partial<TermiiConfig>) {
    this.config = {
      apiKey: config?.apiKey || process.env.TERMII_API_KEY || '',
      senderId: config?.senderId || process.env.TERMII_SENDER_ID || DEFAULT_SENDER_ID,
      baseUrl: config?.baseUrl || process.env.TERMII_BASE_URL || DEFAULT_BASE_URL,
    }
  }

  /**
   * Check if the client is properly configured
   */
  isConfigured(): boolean {
    return Boolean(this.config.apiKey)
  }

  /**
   * Make an API request to Termii
   */
  private async request<T>(options: TermiiRequestOptions): Promise<TermiiResponse<T>> {
    const { endpoint, method = 'POST', body, params } = options

    const url = new URL(`${this.config.baseUrl}${endpoint}`)
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        url.searchParams.append(key, value)
      })
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    }

    try {
      const requestBody = body ? { ...body, api_key: this.config.apiKey } : { api_key: this.config.apiKey }

      const response = await fetch(url.toString(), {
        method,
        headers,
        body: JSON.stringify(requestBody),
      })

      const data = await response.json()

      if (!response.ok) {
        console.error('[Termii] API error:', data)
        return {
          code: data.code || 'error',
          message: data.message || 'Unknown error',
        } as TermiiResponse<T>
      }

      return data as TermiiResponse<T>
    } catch (error) {
      console.error('[Termii] Request failed:', error)
      return {
        code: TermiiErrorCodes.NETWORK_ERROR,
        message: error instanceof Error ? error.message : 'Request failed',
      } as TermiiResponse<T>
    }
  }

  /**
   * Check if response indicates success
   */
  private isSuccess(response: TermiiResponse): boolean {
    return response.code === TermiiErrorCodes.SUCCESS || response.code === 'ok'
  }

  /**
   * Send an SMS message
   */
  async sendSms(request: SendSmsRequest): Promise<SmsSendResult> {
    if (!this.isConfigured()) {
      console.error('[Termii] SMS service not configured')
      return {
        success: false,
        error: 'SMS service is not configured. Please contact support.',
        code: TermiiErrorCodes.INVALID_API_KEY,
      }
    }

    const normalizedPhone = this.normalizePhoneNumber(request.to)

    const response = await this.request<SendSmsResponse>({
      endpoint: '/sms/send',
      method: 'POST',
      body: {
        to: normalizedPhone,
        from: request.from || this.config.senderId,
        sms: request.sms,
        type: request.type || 'plain',
        channel: request.channel || 'generic',
      },
    })

    if (!this.isSuccess(response)) {
      return {
        success: false,
        error: response.message,
        code: this.mapErrorCode(response.message || ''),
      }
    }

    return {
      success: true,
      messageId: response.message_id,
    }
  }

  /**
   * Send an OTP to a phone number
   */
  async sendOtp(request: SendOtpRequest): Promise<OtpSendResult> {
    if (!this.isConfigured()) {
      return {
        success: false,
        error: 'SMS service is not configured.',
      }
    }

    const normalizedPhone = this.normalizePhoneNumber(request.to)

    const response = await this.request<SendOtpResponse>({
      endpoint: '/sms/otp/send',
      method: 'POST',
      body: {
        to: normalizedPhone,
        from: request.from || this.config.senderId,
        message_type: request.message_type || 'NUMERIC',
        pin_type: request.pin_type || 'NUMERIC',
        pin_length: request.pin_length || 6,
        pin_attempts: request.pin_attempts || 3,
        pin_time_to_live: request.pin_time_to_live || 10,
        channel: request.channel || 'generic',
      },
    })

    // OTP response uses different success check
    const otpResponse = response as unknown as SendOtpResponse
    if (!otpResponse.pinId) {
      return {
        success: false,
        error: response.message || 'Failed to send OTP',
      }
    }

    return {
      success: true,
      pinId: otpResponse.pinId,
    }
  }

  /**
   * Verify an OTP
   */
  async verifyOtp(request: VerifyOtpRequest): Promise<OtpVerifyResult> {
    if (!this.isConfigured()) {
      return {
        success: false,
        verified: false,
        error: 'SMS service is not configured.',
      }
    }

    const response = await this.request<VerifyOtpResponse>({
      endpoint: '/sms/otp/verify',
      method: 'POST',
      body: {
        pin_id: request.pinId,
        pin: request.pin,
      },
    })

    const verifyResponse = response as unknown as VerifyOtpResponse
    const isVerified = verifyResponse.verified === true || verifyResponse.verified === 'true'

    return {
      success: true,
      verified: isVerified,
      error: isVerified ? undefined : 'Invalid or expired OTP',
    }
  }

  /**
   * Get phone number insights
   */
  async getPhoneInsight(request: PhoneInsightRequest): Promise<PhoneInsightResult> {
    if (!this.isConfigured()) {
      return {
        success: false,
        isValid: false,
        error: 'SMS service is not configured.',
      }
    }

    const normalizedPhone = this.normalizePhoneNumber(request.phone_number)

    const response = await this.request<PhoneInsightResponse>({
      endpoint: '/insight/number/query',
      method: 'GET',
      params: {
        phone_number: normalizedPhone,
      },
    })

    const insightResponse = response as unknown as PhoneInsightResponse
    if (!insightResponse.result || insightResponse.result.length === 0) {
      return {
        success: false,
        isValid: false,
        error: 'Phone number lookup failed',
      }
    }

    const result = insightResponse.result[0]
    if (!result) {
      return {
        success: false,
        isValid: false,
        error: 'Invalid phone number',
      }
    }
    const isValid = result.status === 200 || result.status === 0

    return {
      success: true,
      isValid,
      carrier: result.operatorDetail?.operatorName,
      lineType: result.operatorDetail?.lineType,
      countryCode: result.countryDetail?.countryCode,
    }
  }

  /**
   * Normalize phone number to international format
   */
  private normalizePhoneNumber(phone: string): string {
    // Remove all non-digit characters
    let cleaned = phone.replace(/\D/g, '')

    // Handle Nigerian numbers
    if (cleaned.startsWith('0') && cleaned.length === 11) {
      // Convert 08012345678 to 234812345678
      cleaned = '234' + cleaned.substring(1)
    } else if (cleaned.startsWith('234') && cleaned.length === 13) {
      // Already in correct format
    } else if (cleaned.length === 10 && !cleaned.startsWith('234')) {
      // Assume Nigerian without leading 0
      cleaned = '234' + cleaned
    }

    return cleaned
  }

  /**
   * Map error message to error code
   */
  private mapErrorCode(message: string): string {
    const lowerMessage = message.toLowerCase()

    if (lowerMessage.includes('insufficient') || lowerMessage.includes('balance')) {
      return TermiiErrorCodes.INSUFFICIENT_BALANCE
    }
    if (lowerMessage.includes('invalid') && lowerMessage.includes('recipient')) {
      return TermiiErrorCodes.INVALID_RECIPIENT
    }
    if (lowerMessage.includes('invalid') && lowerMessage.includes('sender')) {
      return TermiiErrorCodes.INVALID_SENDER_ID
    }
    if (lowerMessage.includes('invalid') && (lowerMessage.includes('api') || lowerMessage.includes('key'))) {
      return TermiiErrorCodes.INVALID_API_KEY
    }
    if (lowerMessage.includes('rate') || lowerMessage.includes('limit')) {
      return TermiiErrorCodes.RATE_LIMIT_EXCEEDED
    }
    if (lowerMessage.includes('network') || lowerMessage.includes('connection')) {
      return TermiiErrorCodes.NETWORK_ERROR
    }

    return TermiiErrorCodes.UNKNOWN_ERROR
  }
}

/**
 * Create a Termii client instance with default configuration
 */
export function createTermiiClient(config?: Partial<TermiiConfig>): TermiiClient {
  return new TermiiClient(config)
}
