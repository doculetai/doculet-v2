/**
 * SMS Service Mock (Termii)
 *
 * Provides mock implementations for SMS service calls.
 * Used in integration tests to avoid actual SMS sending.
 */

import { vi } from 'vitest'
import { generateTestId } from '@/test'

export interface SMSSendResponse {
  message_id: string
  message: string
  balance: number
  user: string
}

export interface OTPResponse {
  pinId: string
  to: string
  smsStatus: string
}

/**
 * Creates a mock SMS service client
 */
export function createMockSMSService() {
  const mockSend = vi.fn()
  const mockSendOTP = vi.fn()
  const mockVerifyOTP = vi.fn()

  // Store sent SMS for testing
  const sentSMS: SMSSendResponse[] = []
  const sentOTPs: Map<string, string> = new Map() // phone -> OTP

  return {
    /**
     * Send SMS
     */
    send: mockSend,

    /**
     * Send OTP
     */
    sendOTP: mockSendOTP,

    /**
     * Verify OTP
     */
    verifyOTP: mockVerifyOTP,

    /**
     * Get all sent SMS (for testing)
     */
    getSentSMS: () => [...sentSMS],

    /**
     * Get OTP for phone number (for testing)
     */
    getOTP: (phone: string) => sentOTPs.get(phone),

    /**
     * Clear sent SMS and OTPs
     */
    clear: () => {
      sentSMS.length = 0
      sentOTPs.clear()
    },

    /**
     * Reset all mocks
     */
    __reset: () => {
      mockSend.mockReset()
      mockSendOTP.mockReset()
      mockVerifyOTP.mockReset()
      sentSMS.length = 0
      sentOTPs.clear()
    },
  }
}

/**
 * Default mock responses
 */
export const SMSMocks = {
  /**
   * Successful SMS send
   */
  successfulSend: (overrides: Partial<SMSSendResponse> = {}): SMSSendResponse => {
    return {
      message_id: generateTestId(),
      message: 'Message sent successfully',
      balance: 1000,
      user: 'test-user',
      ...overrides,
    }
  },

  /**
   * Failed SMS send
   */
  failedSend: (): { error: string; message: string } => {
    return {
      error: 'send_failed',
      message: 'Failed to send SMS',
    }
  },

  /**
   * Successful OTP send
   */
  successfulOTP: (phone: string = '+2348012345678', overrides: Partial<OTPResponse> = {}): OTPResponse => {
    return {
      pinId: generateTestId(),
      to: phone,
      smsStatus: 'sent',
      ...overrides,
    }
  },

  /**
   * Successful OTP verification
   */
  successfulOTPVerify: (): { verified: boolean; message: string } => {
    return {
      verified: true,
      message: 'OTP verified successfully',
    }
  },

  /**
   * Failed OTP verification
   */
  failedOTPVerify: (): { verified: boolean; message: string } => {
    return {
      verified: false,
      message: 'Invalid OTP',
    }
  },
}

