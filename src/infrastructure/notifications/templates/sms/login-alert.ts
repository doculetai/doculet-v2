/**
 * Login Alert SMS Template
 *
 * Template for login alert messages.
 */

export interface LoginAlertSmsData {
  readonly location?: string
  readonly timestamp: Date
}

/**
 * Generate login alert SMS message
 */
export function loginAlertSms(data: LoginAlertSmsData): string {
  const time = data.timestamp.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  })

  if (data.location) {
    return `Doculet: New login to your account from ${data.location} at ${time}. If this wasn't you, secure your account immediately.`
  }

  return `Doculet: New login to your account at ${time}. If this wasn't you, secure your account immediately.`
}
