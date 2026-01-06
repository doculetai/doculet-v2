/**
 * Email Service Module
 *
 * Provides email sending capabilities via Resend with template support.
 */

// Client
export { ResendClient, createResendClient } from './resend-client'

// Adapter
export {
  EmailAdapter,
  createEmailAdapter,
  type IEmailService,
  type SendTemplatedEmailParams,
} from './email-adapter'

// Template renderer
export {
  render,
  renderTemplate,
  renderConditionals,
  htmlToPlainText,
} from './template-renderer'

// Templates
export {
  templates,
  getTemplate,
  renderEmailTemplate,
  wrapInLayout,
  heading,
  paragraph,
  button,
  buttonSecondary,
  infoBox,
  warningBox,
  successBox,
  divider,
  keyValue,
} from './templates'

// Types
export type {
  EmailTemplate,
  TemplateDataMap,
  EmailSendResult,
  BatchEmailResult,
  HtmlEmailPayload,
  BaseEmailPayload,
  TemplateEmailPayload,
  EmailPayload,
  EmailRecipient,
  EmailAttachment,
  ResendConfig,
  RetryConfig,
} from './types'
