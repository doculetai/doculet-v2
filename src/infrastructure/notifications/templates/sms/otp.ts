/**
 * OTP SMS Template
 *
 * Template for OTP verification messages.
 */

export interface OtpSmsData {
  readonly code: string
  readonly expiresInMinutes: number
}

/**
 * Generate OTP SMS message
 */
export function otpSms(data: OtpSmsData): string {
  return `Your Doculet verification code is: ${data.code}. This code expires in ${data.expiresInMinutes} minutes. Do not share this code with anyone.`
}
