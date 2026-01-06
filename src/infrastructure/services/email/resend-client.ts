/**
 * Resend API Client
 *
 * Low-level HTTP client for the Resend email API.
 * Documentation: https://resend.com/docs
 *
 * Used for sending transactional emails:
 * - Welcome and verification emails
 * - Notification emails
 * - Payment receipts
 * - Application updates
 */

import { Resend } from 'resend'
import type {
  ResendConfig,
  HtmlEmailPayload,
  EmailSendResult,
  BatchEmailResult,
  RetryConfig,
  EmailAttachment,
} from './types'

// Default retry configuration
const DEFAULT_RETRY_CONFIG: RetryConfig = {
  maxRetries: 3,
  initialDelayMs: 1000,
  maxDelayMs: 10000,
  backoffMultiplier: 2,
  retryableStatusCodes: [408, 429, 500, 502, 503, 504],
}

/**
 * Resend API client for sending emails
 */
export class ResendClient {
  private readonly client: Resend | null
  private readonly config: ResendConfig
  private readonly retryConfig: RetryConfig

  constructor(config?: Partial<ResendConfig>, retryConfig?: Partial<RetryConfig>) {
    this.config = {
      apiKey: config?.apiKey || process.env.RESEND_API_KEY || '',
      fromEmail: config?.fromEmail || process.env.FROM_EMAIL || '',
      fromName: config?.fromName || process.env.FROM_NAME || 'Doculet',
      replyTo: config?.replyTo || process.env.REPLY_TO_EMAIL,
    }

    this.retryConfig = {
      ...DEFAULT_RETRY_CONFIG,
      ...retryConfig,
    }

    // Only initialize client if API key is provided
    this.client = this.config.apiKey ? new Resend(this.config.apiKey) : null
  }

  /**
   * Check if the client is properly configured
   */
  isConfigured(): boolean {
    return Boolean(this.config.apiKey && this.config.fromEmail)
  }

  /**
   * Get the formatted "from" address
   */
  private getFromAddress(): string {
    if (this.config.fromName) {
      return `${this.config.fromName} <${this.config.fromEmail}>`
    }
    return this.config.fromEmail
  }

  /**
   * Sleep for a specified duration
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms))
  }

  /**
   * Calculate delay for retry with exponential backoff
   */
  private calculateRetryDelay(attempt: number): number {
    const delay = this.retryConfig.initialDelayMs * Math.pow(this.retryConfig.backoffMultiplier, attempt)
    return Math.min(delay, this.retryConfig.maxDelayMs)
  }

  /**
   * Check if an error is retryable
   */
  private isRetryableError(error: unknown): boolean {
    if (error instanceof Error) {
      // Check for network errors
      if (error.message.includes('fetch') || error.message.includes('network')) {
        return true
      }

      // Check for specific status codes in error message
      for (const statusCode of this.retryConfig.retryableStatusCodes) {
        if (error.message.includes(String(statusCode))) {
          return true
        }
      }
    }

    return false
  }

  /**
   * Send an email with retry logic
   */
  async sendEmail(payload: HtmlEmailPayload): Promise<EmailSendResult> {
    if (!this.isConfigured() || !this.client) {
      console.error('[Resend] Email service not configured')
      return {
        success: false,
        error: 'Email service is not configured. Please contact support.',
      }
    }

    let lastError: Error | null = null

    for (let attempt = 0; attempt <= this.retryConfig.maxRetries; attempt++) {
      try {
        const result = await this.client.emails.send({
          from: this.getFromAddress(),
          to: payload.to as string | string[],
          subject: payload.subject,
          html: payload.html,
          text: payload.text,
          replyTo: payload.replyTo || this.config.replyTo,
          cc: payload.cc,
          bcc: payload.bcc,
          attachments: payload.attachments?.map((att: EmailAttachment) => ({
            filename: att.filename,
            content: att.content,
            contentType: att.contentType,
          })),
          tags: payload.tags,
        })

        if (result.error) {
          console.error('[Resend] API error:', result.error)
          return {
            success: false,
            error: result.error.message || 'Failed to send email',
          }
        }

        return {
          success: true,
          messageId: result.data?.id,
        }
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error))
        console.error(`[Resend] Send attempt ${attempt + 1} failed:`, lastError.message)

        if (attempt < this.retryConfig.maxRetries && this.isRetryableError(error)) {
          const delay = this.calculateRetryDelay(attempt)
          console.warn(`[Resend] Retrying in ${delay}ms...`)
          await this.sleep(delay)
        }
      }
    }

    return {
      success: false,
      error: lastError?.message || 'Failed to send email after retries',
    }
  }

  /**
   * Send multiple emails in batch
   */
  async sendBatch(payloads: HtmlEmailPayload[]): Promise<BatchEmailResult> {
    if (!this.isConfigured() || !this.client) {
      console.error('[Resend] Email service not configured')
      return {
        total: payloads.length,
        successful: 0,
        failed: payloads.length,
        results: payloads.map(() => ({
          success: false,
          error: 'Email service is not configured.',
        })),
      }
    }

    const results: EmailSendResult[] = []
    let successful = 0
    let failed = 0

    // Process emails in parallel with concurrency limit
    const concurrencyLimit = 10
    for (let i = 0; i < payloads.length; i += concurrencyLimit) {
      const batch = payloads.slice(i, i + concurrencyLimit)
      const batchResults = await Promise.all(batch.map((payload) => this.sendEmail(payload)))

      for (const result of batchResults) {
        results.push(result)
        if (result.success) {
          successful++
        } else {
          failed++
        }
      }
    }

    return {
      total: payloads.length,
      successful,
      failed,
      results,
    }
  }

  /**
   * Send a simple text email
   */
  async sendTextEmail(
    to: string | string[],
    subject: string,
    text: string
  ): Promise<EmailSendResult> {
    return this.sendEmail({
      to,
      subject,
      html: `<pre style="font-family: sans-serif; white-space: pre-wrap;">${this.escapeHtml(text)}</pre>`,
      text,
    })
  }

  /**
   * Escape HTML entities
   */
  private escapeHtml(text: string): string {
    const htmlEntities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }
    return text.replace(/[&<>"']/g, (char) => htmlEntities[char] || char)
  }
}

/**
 * Create a Resend client instance with default configuration
 */
export function createResendClient(
  config?: Partial<ResendConfig>,
  retryConfig?: Partial<RetryConfig>
): ResendClient {
  return new ResendClient(config, retryConfig)
}
