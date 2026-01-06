/**
 * Send Welcome Email Function
 *
 * Triggered when a new user registers. Sends a welcome email
 * with onboarding instructions.
 *
 * Uses Inngest for durability - retries automatically on failure.
 */

import { inngest } from '../../client'
import { createEmailAdapter } from '@/infrastructure/services/email'
import { createClient } from '@/lib/supabase/server'
import { SupabaseBrandingConfigRepository } from '@/infrastructure/branding'

export const sendWelcomeEmail = inngest.createFunction(
  {
    id: 'send-welcome-email',
    retries: 3,
  },
  { event: 'doculet/user.registered' },
  async ({ event, step }) => {
    const { userId, email, name, role, verificationUrl } = event.data

    // Create email adapter with branding repository
    const supabase = await createClient()
    const brandingRepository = new SupabaseBrandingConfigRepository(supabase)
    const emailAdapter = createEmailAdapter(undefined, brandingRepository)

    // Step 1: Send the welcome email
    const result = await step.run('send-email', async () => {
      if (!emailAdapter.isConfigured()) {
        console.warn('[Inngest] Email service not configured, skipping send')
        return { sent: false, error: 'Email service not configured' }
      }

      const sendResult = await emailAdapter.sendWelcomeEmail(email, {
        userName: name || 'there',
        email,
        role: formatRole(role),
        verificationUrl,
      })

      if (!sendResult.success) {
        console.error('[Inngest] Failed to send welcome email:', sendResult.error)
        throw new Error(sendResult.error || 'Failed to send email')
      }

      console.warn('[Inngest] Welcome email sent successfully', {
        userId,
        email,
        messageId: sendResult.messageId,
      })

      return { sent: true, messageId: sendResult.messageId }
    })

    // Step 2: Track email analytics
    await step.run('track-analytics', async () => {
      console.warn('[Inngest] Welcome email analytics', {
        userId,
        email,
        role,
        sentAt: new Date().toISOString(),
        success: result.sent,
      })

      return { tracked: true }
    })

    return {
      success: result.sent,
      userId,
      email,
      messageId: result.sent && 'messageId' in result ? result.messageId : undefined,
      sentAt: new Date().toISOString(),
    }
  }
)

/**
 * Format role for display
 */
function formatRole(role: string): string {
  const roleLabels: Record<string, string> = {
    student: 'Student',
    sponsor: 'Sponsor',
    university: 'University Representative',
    admin: 'Administrator',
  }
  return roleLabels[role] || role
}
