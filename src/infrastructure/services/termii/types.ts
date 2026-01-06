/**
 * Termii API Types
 *
 * Response types from the Termii SMS API.
 * These are the raw API shapes - the adapter converts these to domain types.
 *
 * Documentation: https://developers.termii.com
 */

/**
 * Termii client configuration
 */
export interface TermiiConfig {
  apiKey: string
  senderId?: string
  baseUrl?: string
}

/**
 * Termii request options
 */
export interface TermiiRequestOptions {
  endpoint: string
  method?: 'GET' | 'POST'
  body?: Record<string, unknown>
  params?: Record<string, string>
}

/**
 * Termii API response
 */
export interface TermiiResponse<T = unknown> {
  code?: string
  message_id?: string
  message?: string
  balance?: number
  user?: string
  data?: T
}

/**
 * Termii error response
 */
export interface TermiiErrorResponse {
  code: string
  message: string
}

/**
 * SMS send request
 */
export interface SendSmsRequest {
  to: string
  from?: string
  sms: string
  type?: 'plain' | 'unicode'
  channel?: 'generic' | 'dnd' | 'whatsapp'
}

/**
 * SMS send response
 */
export interface SendSmsResponse {
  code: string
  message_id?: string
  message: string
  balance?: number
}

/**
 * OTP send request
 */
export interface SendOtpRequest {
  to: string
  from?: string
  message_type?: 'NUMERIC' | 'ALPHANUMERIC'
  pin_type?: 'NUMERIC' | 'ALPHANUMERIC'
  pin_length?: number
  pin_attempts?: number
  pin_time_to_live?: number
  channel?: 'generic' | 'dnd' | 'whatsapp'
}

/**
 * OTP send response
 */
export interface SendOtpResponse {
  pinId: string
  to: string
  smsStatus: string
  status?: number
}

/**
 * OTP verify request
 */
export interface VerifyOtpRequest {
  pinId: string
  pin: string
}

/**
 * OTP verify response
 */
export interface VerifyOtpResponse {
  pinId: string
  verified: boolean | string
  msisdn: string
}

/**
 * Phone number insight request
 */
export interface PhoneInsightRequest {
  phone_number: string
}

/**
 * Phone number insight response
 */
export interface PhoneInsightResponse {
  result: Array<{
    routeDetail: {
      number: string
      ported: number
    }
    countryDetail: {
      countryCode: string
      mobileCountryCode: string
      iso: string
    }
    operatorDetail: {
      operatorCode: string
      operatorName: string
      mobileNumberCode: string
      mobileRoutingCode: string
      carrierIdentificationCode: string
      lineType: string
    }
    status: number
  }>
}

/**
 * SMS send result (internal)
 */
export interface SmsSendResult {
  success: boolean
  messageId?: string
  error?: string
  code?: string
}

/**
 * OTP send result (internal)
 */
export interface OtpSendResult {
  success: boolean
  pinId?: string
  error?: string
}

/**
 * OTP verify result (internal)
 */
export interface OtpVerifyResult {
  success: boolean
  verified: boolean
  error?: string
}

/**
 * Phone insight result (internal)
 */
export interface PhoneInsightResult {
  success: boolean
  isValid: boolean
  carrier?: string
  lineType?: string
  countryCode?: string
  error?: string
}

/**
 * Known Termii error codes
 */
export const TermiiErrorCodes = {
  SUCCESS: 'ok',
  INSUFFICIENT_BALANCE: 'insufficient_balance',
  INVALID_RECIPIENT: 'invalid_recipient',
  INVALID_SENDER_ID: 'invalid_sender_id',
  INVALID_API_KEY: 'invalid_api_key',
  RATE_LIMIT_EXCEEDED: 'rate_limit_exceeded',
  MESSAGE_FAILED: 'message_failed',
  NETWORK_ERROR: 'network_error',
  UNKNOWN_ERROR: 'unknown_error',
} as const

export type TermiiErrorCode = (typeof TermiiErrorCodes)[keyof typeof TermiiErrorCodes]
