/**
 * Email Service Adapter
 *
 * Implements IEmailService interface for sending emails via Resend.
 * Uses inline HTML templates from the template registry.
 */

import 'server-only'

import { ResendClient } from './resend-client'
import { renderEmailTemplate } from './templates/template-registry'
import { htmlToPlainText } from './template-renderer'
import type {
  EmailTemplate,
  TemplateDataMap,
  EmailSendResult,
  HtmlEmailPayload,
  BatchEmailResult,
} from './types'
import type { EmailBrandingSpec } from '@/domain/shared/branding/value-objects/email-branding'
import type { ColorPalette } from '@/domain/shared/branding/value-objects/color-palette'
import type { IBrandingConfigRepository } from '@/domain/shared/branding/repositories'

/**
 * Parameters for sending a templated email
 */
export interface SendTemplatedEmailParams<T extends EmailTemplate> {
  to: string | string[]
  templateId: T
  data: TemplateDataMap[T]
  /** Override the default subject from template */
  subject?: string
  /** Additional recipients */
  cc?: string | string[]
  bcc?: string | string[]
  /** Reply-to address */
  replyTo?: string
  /** Tags for email tracking */
  tags?: Array<{ name: string; value: string }>
}

/**
 * Email service interface for domain layer
 */
export interface IEmailService {
  /**
   * Send an email using a template
   */
  sendTemplatedEmail<T extends EmailTemplate>(
    params: SendTemplatedEmailParams<T>
  ): Promise<EmailSendResult>

  /**
   * Send a raw HTML email (no template)
   */
  sendRawEmail(payload: HtmlEmailPayload): Promise<EmailSendResult>

  /**
   * Send multiple emails in batch
   */
  sendBatch(payloads: HtmlEmailPayload[]): Promise<BatchEmailResult>

  /**
   * Check if the email service is configured
   */
  isConfigured(): boolean
}

/**
 * Email adapter implementing IEmailService using Resend
 */
export class EmailAdapter implements IEmailService {
  private readonly client: ResendClient
  private branding?: EmailBrandingSpec
  private colors?: ColorPalette
  private brandingRepository?: IBrandingConfigRepository
  private brandingCache?: { branding: EmailBrandingSpec; colors: ColorPalette; timestamp: number }
  private readonly CACHE_TTL = 5 * 60 * 1000 // 5 minutes

  constructor(
    client?: ResendClient,
    branding?: EmailBrandingSpec,
    colors?: ColorPalette,
    brandingRepository?: IBrandingConfigRepository
  ) {
    this.client = client || new ResendClient()
    this.branding = branding
    this.colors = colors
    this.brandingRepository = brandingRepository
  }

  /**
   * Set branding configuration
   */
  setBranding(branding: EmailBrandingSpec, colors: ColorPalette): void {
    this.branding = branding
    this.colors = colors
    this.brandingCache = { branding, colors, timestamp: Date.now() }
  }

  /**
   * Fetch branding configuration from repository if not already set
   */
  private async ensureBranding(): Promise<void> {
    // If branding is already set, use it
    if (this.branding && this.colors) {
      return
    }

    // Check cache first
    if (this.brandingCache && Date.now() - this.brandingCache.timestamp < this.CACHE_TTL) {
      this.branding = this.brandingCache.branding
      this.colors = this.brandingCache.colors
      return
    }

    // Fetch from repository if available
    if (this.brandingRepository) {
      try {
        const config = await this.brandingRepository.getConfig()
        if (config) {
          this.branding = config.emailBranding
          this.colors = config.colors
          this.brandingCache = {
            branding: config.emailBranding,
            colors: config.colors,
            timestamp: Date.now(),
          }
        }
      } catch (error) {
        console.error('[EmailAdapter] Failed to fetch branding:', error)
        // Continue without branding - templates will use defaults
      }
    }
  }

  /**
   * Check if the email service is configured
   */
  isConfigured(): boolean {
    return this.client.isConfigured()
  }

  /**
   * Send an email using a template
   */
  async sendTemplatedEmail<T extends EmailTemplate>(
    params: SendTemplatedEmailParams<T>
  ): Promise<EmailSendResult> {
    // 1. Ensure branding is loaded
    await this.ensureBranding()

    // 2. Render the template with branding
    const rendered = renderEmailTemplate(params.templateId, params.data, this.branding, this.colors)

    if (!rendered) {
      console.error(`[EmailAdapter] Template not found: ${params.templateId}`)
      return {
        success: false,
        error: `Template not found: ${params.templateId}`,
      }
    }

    // 2. Generate plain text version
    const plainText = htmlToPlainText(rendered.html)

    // 3. Build payload
    const payload: HtmlEmailPayload = {
      to: params.to,
      subject: params.subject || rendered.subject,
      html: rendered.html,
      text: plainText,
      cc: params.cc,
      bcc: params.bcc,
      replyTo: params.replyTo,
      tags: params.tags,
    }

    // 4. Send via Resend client
    return this.client.sendEmail(payload)
  }

  /**
   * Send a raw HTML email (no template)
   */
  async sendRawEmail(payload: HtmlEmailPayload): Promise<EmailSendResult> {
    // Generate plain text if not provided
    const payloadWithText = {
      ...payload,
      text: payload.text || htmlToPlainText(payload.html),
    }

    return this.client.sendEmail(payloadWithText)
  }

  /**
   * Send multiple emails in batch
   */
  async sendBatch(payloads: HtmlEmailPayload[]): Promise<BatchEmailResult> {
    // Add plain text to any emails missing it
    const payloadsWithText = payloads.map((payload) => ({
      ...payload,
      text: payload.text || htmlToPlainText(payload.html),
    }))

    return this.client.sendBatch(payloadsWithText)
  }

  /**
   * Convenience method: Send welcome email
   */
  async sendWelcomeEmail(
    to: string,
    data: TemplateDataMap['welcome']
  ): Promise<EmailSendResult> {
    return this.sendTemplatedEmail({
      to,
      templateId: 'welcome',
      data,
    })
  }

  /**
   * Convenience method: Send email verification
   */
  async sendEmailVerification(
    to: string,
    data: TemplateDataMap['email_verification']
  ): Promise<EmailSendResult> {
    return this.sendTemplatedEmail({
      to,
      templateId: 'email_verification',
      data,
    })
  }

  /**
   * Convenience method: Send password reset
   */
  async sendPasswordReset(
    to: string,
    data: TemplateDataMap['password_reset']
  ): Promise<EmailSendResult> {
    return this.sendTemplatedEmail({
      to,
      templateId: 'password_reset',
      data,
    })
  }

  /**
   * Convenience method: Send document verified notification
   */
  async sendDocumentVerified(
    to: string,
    data: TemplateDataMap['document_verified']
  ): Promise<EmailSendResult> {
    return this.sendTemplatedEmail({
      to,
      templateId: 'document_verified',
      data,
    })
  }

  /**
   * Convenience method: Send document rejected notification
   */
  async sendDocumentRejected(
    to: string,
    data: TemplateDataMap['document_rejected']
  ): Promise<EmailSendResult> {
    return this.sendTemplatedEmail({
      to,
      templateId: 'document_rejected',
      data,
    })
  }

  /**
   * Convenience method: Send payment received notification
   */
  async sendPaymentReceived(
    to: string,
    data: TemplateDataMap['payment_received']
  ): Promise<EmailSendResult> {
    return this.sendTemplatedEmail({
      to,
      templateId: 'payment_received',
      data,
    })
  }

  /**
   * Convenience method: Send sponsor invitation
   */
  async sendSponsorInvitation(
    to: string,
    data: TemplateDataMap['sponsor_invitation']
  ): Promise<EmailSendResult> {
    return this.sendTemplatedEmail({
      to,
      templateId: 'sponsor_invitation',
      data,
    })
  }

  /**
   * Convenience method: Send verification expiring notification
   */
  async sendVerificationExpiring(
    to: string,
    data: TemplateDataMap['verification_expiring']
  ): Promise<EmailSendResult> {
    return this.sendTemplatedEmail({
      to,
      templateId: 'verification_expiring',
      data,
    })
  }

  /**
   * Convenience method: Send payment success notification
   */
  async sendPaymentSuccess(
    to: string,
    data: TemplateDataMap['payment_success']
  ): Promise<EmailSendResult> {
    return this.sendTemplatedEmail({
      to,
      templateId: 'payment_success',
      data,
    })
  }

  /**
   * Convenience method: Send payment failed notification
   */
  async sendPaymentFailed(
    to: string,
    data: TemplateDataMap['payment_failed']
  ): Promise<EmailSendResult> {
    return this.sendTemplatedEmail({
      to,
      templateId: 'payment_failed',
      data,
    })
  }

  /**
   * Convenience method: Send subscription renewed notification
   */
  async sendSubscriptionRenewed(
    to: string,
    data: TemplateDataMap['subscription_renewed']
  ): Promise<EmailSendResult> {
    return this.sendTemplatedEmail({
      to,
      templateId: 'subscription_renewed',
      data,
    })
  }

  /**
   * Convenience method: Send subscription cancelled notification
   */
  async sendSubscriptionCancelled(
    to: string,
    data: TemplateDataMap['subscription_cancelled']
  ): Promise<EmailSendResult> {
    return this.sendTemplatedEmail({
      to,
      templateId: 'subscription_cancelled',
      data,
    })
  }

  /**
   * Convenience method: Send fraud alert to admin
   */
  async sendFraudAlert(
    to: string,
    data: TemplateDataMap['fraud_alert']
  ): Promise<EmailSendResult> {
    return this.sendTemplatedEmail({
      to,
      templateId: 'fraud_alert',
      data,
    })
  }

  /**
   * Convenience method: Send review required notification to admin
   */
  async sendReviewRequired(
    to: string,
    data: TemplateDataMap['review_required']
  ): Promise<EmailSendResult> {
    return this.sendTemplatedEmail({
      to,
      templateId: 'review_required',
      data,
    })
  }

  /**
   * Convenience method: Send identity verified notification
   */
  async sendIdentityVerified(
    to: string,
    data: TemplateDataMap['identity_verified']
  ): Promise<EmailSendResult> {
    return this.sendTemplatedEmail({
      to,
      templateId: 'identity_verified',
      data,
    })
  }

  /**
   * Convenience method: Send account deletion notification
   */
  async sendAccountDeletion(
    to: string,
    data: TemplateDataMap['account_deletion']
  ): Promise<EmailSendResult> {
    return this.sendTemplatedEmail({
      to,
      templateId: 'account_deletion',
      data,
    })
  }

  /**
   * Send a generic email using any registered template
   * Useful for dynamic template selection based on template ID
   */
  async sendGenericEmail(
    to: string,
    params: {
      subject: string
      templateId: string
      templateData: Record<string, unknown>
    }
  ): Promise<EmailSendResult> {
    // Ensure branding is loaded
    await this.ensureBranding()

    // Try to use the template if it exists in the registry
    const rendered = renderEmailTemplate(
      params.templateId as EmailTemplate,
      params.templateData as TemplateDataMap[EmailTemplate],
      this.branding,
      this.colors
    )

    if (rendered) {
      const plainText = htmlToPlainText(rendered.html)
      return this.client.sendEmail({
        to,
        subject: params.subject || rendered.subject,
        html: rendered.html,
        text: plainText,
      })
    }

    // If template not found, log warning and return error
    console.warn(`[EmailAdapter] Template '${params.templateId}' not found, email not sent`)
    return {
      success: false,
      error: `Template not found: ${params.templateId}`,
    }
  }
}

/**
 * Create an email adapter instance with default configuration
 */
export function createEmailAdapter(
  client?: ResendClient,
  brandingRepository?: IBrandingConfigRepository
): EmailAdapter {
  return new EmailAdapter(client, undefined, undefined, brandingRepository)
}
