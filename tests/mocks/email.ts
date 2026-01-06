/**
 * Email Service Mock (Resend)
 *
 * Provides mock implementations for email service calls.
 * Used in integration tests to avoid actual email sending.
 */

import { vi } from 'vitest'
import { generateTestId } from '@/test'

export interface EmailSendResponse {
  id: string
  from: string
  to: string[]
  subject: string
  createdAt: string
}

export interface EmailTemplate {
  id: string
  name: string
  subject: string
  html: string
  text?: string
}

/**
 * Creates a mock email service client
 */
export function createMockEmailService() {
  const mockSend = vi.fn()
  const mockSendTemplate = vi.fn()
  const mockGetTemplate = vi.fn()

  // Store sent emails for testing
  const sentEmails: EmailSendResponse[] = []

  return {
    /**
     * Send email
     */
    send: mockSend,

    /**
     * Send email using template
     */
    sendTemplate: mockSendTemplate,

    /**
     * Get email template
     */
    getTemplate: mockGetTemplate,

    /**
     * Get all sent emails (for testing)
     */
    getSentEmails: () => [...sentEmails],

    /**
     * Clear sent emails
     */
    clearSentEmails: () => {
      sentEmails.length = 0
    },

    /**
     * Reset all mocks
     */
    __reset: () => {
      mockSend.mockReset()
      mockSendTemplate.mockReset()
      mockGetTemplate.mockReset()
      sentEmails.length = 0
    },
  }
}

/**
 * Default mock responses
 */
export const EmailMocks = {
  /**
   * Successful email send
   */
  successfulSend: (overrides: Partial<EmailSendResponse> = {}): EmailSendResponse => {
    return {
      id: generateTestId(),
      from: 'noreply@doculet.dev',
      to: ['test@example.com'],
      subject: 'Test Email',
      createdAt: new Date().toISOString(),
      ...overrides,
    }
  },

  /**
   * Failed email send
   */
  failedSend: (): { error: string; message: string } => {
    return {
      error: 'send_failed',
      message: 'Failed to send email',
    }
  },

  /**
   * Email template
   */
  template: (overrides: Partial<EmailTemplate> = {}): EmailTemplate => {
    return {
      id: generateTestId(),
      name: 'welcome-email',
      subject: 'Welcome to Doculet',
      html: '<html><body><h1>Welcome</h1></body></html>',
      text: 'Welcome to Doculet',
      ...overrides,
    }
  },
}

