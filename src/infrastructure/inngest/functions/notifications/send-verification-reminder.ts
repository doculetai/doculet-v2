/**
 * Send Verification Reminder Function
 *
 * Triggered when a verification is about to expire.
 * Sends reminder notifications to users via email and in-app.
 *
 * Uses Inngest for durability - retries automatically on failure.
 */

import { inngest } from '../../client'
import { createEmailAdapter } from '@/infrastructure/services/email'
import { createAdminClient } from '@/infrastructure/persistence/supabase'
import { SupabaseBrandingConfigRepository } from '@/infrastructure/branding'

export const sendVerificationReminder = inngest.createFunction(
  {
    id: 'send-verification-reminder',
    name: 'Send Verification Expiry Reminder',
    retries: 3,
  },
  { event: 'doculet/verification.expiring' },
  async ({ event, step }) => {
    const {
      verificationId,
      userId,
      userEmail,
      userName,
      documentType,
      expiresAt,
      daysUntilExpiry,
    } = event.data

    // Use admin client for background jobs (bypasses RLS)
    const supabase = await createAdminClient()
    const brandingRepository = new SupabaseBrandingConfigRepository(supabase)
    const emailAdapter = createEmailAdapter(undefined, brandingRepository)

    console.warn('[Inngest] Sending verification expiry reminder', {
      verificationId,
      userId,
      daysUntilExpiry,
    })

    const results = {
      email: false,
      inApp: false,
      push: false,
    }

    // Step 1: Fetch user notification preferences
    const userPrefs = await step.run('fetch-user-preferences', async () => {
      const { data, error } = await (supabase as any)
        .from('notification_preferences')
        .select('email_enabled, push_enabled, in_app_enabled')
        .eq('user_id', userId)
        .single()

      if (error || !data) {
        // Default to all enabled if preferences not found
        console.warn('[Inngest] No notification preferences found, using defaults', {
          userId,
          error: error?.message,
        })
        return {
          emailEnabled: true,
          pushEnabled: true,
          inAppEnabled: true,
        }
      }

      return {
        emailEnabled: (data as any).email_enabled ?? true,
        pushEnabled: (data as any).push_enabled ?? true,
        inAppEnabled: (data as any).in_app_enabled ?? true,
      }
    })

    // Step 2: Create in-app notification
    if (userPrefs.inAppEnabled) {
      const inAppResult = await step.run('create-in-app-notification', async () => {
        console.warn('[Inngest] Creating in-app notification for verification expiry', {
          userId,
          verificationId,
        })

        const formattedDocType = formatDocumentType(documentType)
        const notificationTitle = 'Verification Expiring Soon'
        const notificationBody = `Your ${formattedDocType} verification expires ${getExpiryLabel(daysUntilExpiry)}. Renew now to maintain your verified status.`

        // Insert into notifications table
        const { error: insertError } = await supabase
          .from('notifications')
          .insert({
            user_id: userId,
            notification_type: 'in_app',
            template_id: 'verification_expiring',
            category: 'verification',
            title: notificationTitle,
            body: notificationBody,
            metadata: {
              verificationId,
              documentType,
              expiresAt,
              daysUntilExpiry,
            },
            is_read: false,
            priority: daysUntilExpiry <= 3 ? 'high' : 'normal',
            created_at: new Date().toISOString(),
          })

        if (insertError) {
          console.error('[Inngest] Failed to create in-app notification', {
            userId,
            verificationId,
            error: insertError.message,
          })
          return { inApp: false, error: insertError.message }
        }

        console.warn('[Inngest] In-app notification created', {
          userId,
          verificationId,
          daysUntilExpiry,
        })

        return { inApp: true }
      })

      results.inApp = inAppResult.inApp
    }

    // Step 3: Send email notification using the proper template
    if (userPrefs.emailEnabled && userEmail) {
      const emailResult = await step.run('send-email-notification', async () => {
        if (!emailAdapter.isConfigured()) {
          console.warn('[Inngest] Email service not configured, skipping email notification')
          return { email: false, reason: 'not_configured' }
        }

        try {
          const formattedExpiryDate = new Date(expiresAt as string).toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          } as Intl.DateTimeFormatOptions)

          const renewUrl = `${process.env.NEXT_PUBLIC_APP_URL || 'https://doculet.dev'}/dashboard/verifications/${verificationId}/renew`

          // Use the proper email template via the adapter
          const sendResult = await emailAdapter.sendVerificationExpiring(userEmail, {
            userName: userName || 'there',
            documentName: formatDocumentType(documentType),
            documentType: formatDocumentType(documentType),
            expiryDate: formattedExpiryDate,
            daysUntilExpiry,
            renewUrl,
          })

          if (!sendResult.success) {
            console.error('[Inngest] Failed to send verification reminder email', {
              error: sendResult.error,
              userId,
              verificationId,
            })
            throw new Error(sendResult.error || 'Failed to send email')
          }

          console.warn('[Inngest] Verification reminder email sent', {
            userId,
            userEmail,
            verificationId,
            daysUntilExpiry,
            messageId: sendResult.messageId,
          })

          return { email: true, messageId: sendResult.messageId }
        } catch (error) {
          console.error('[Inngest] Email sending failed', {
            error: error instanceof Error ? error.message : 'Unknown error',
          })
          throw error
        }
      })

      results.email = emailResult.email
    }

    // Step 4: Send push notification (for urgent reminders - 7 days or less)
    if (userPrefs.pushEnabled && daysUntilExpiry <= 7) {
      const pushResult = await step.run('send-push-notification', async () => {
        const formattedDocType = formatDocumentType(documentType)

        // Check if user has registered push tokens
        const { data: pushTokens, error: tokenError } = await (supabase as any)
          .from('push_tokens')
          .select('token, platform')
          .eq('user_id', userId)
          .eq('is_active', true)

        if (tokenError) {
          console.warn('[Inngest] Error fetching push tokens', {
            userId,
            error: tokenError.message,
          })
          return { push: false, error: tokenError.message }
        }

        if (!pushTokens || pushTokens.length === 0) {
          console.warn('[Inngest] No push tokens registered for user', { userId })
          return { push: false, reason: 'no_tokens' }
        }

        // Log push notification intent (actual FCM/APNs integration deferred)
        console.warn('[Inngest] Push notification queued for verification expiry', {
          userId,
          verificationId,
          daysUntilExpiry,
          tokenCount: pushTokens.length,
          notification: {
            title: 'Verification Expiring Soon',
            body: `Your ${formattedDocType} verification expires ${getExpiryLabel(daysUntilExpiry)}. Renew now to maintain your verified status.`,
            data: { verificationId, action: 'renew_verification' },
            priority: daysUntilExpiry <= 1 ? 'high' : 'normal',
          },
        })

        // Record push notification in notifications table for tracking
        await supabase.from('notifications').insert({
          user_id: userId,
          notification_type: 'push',
          template_id: 'verification_expiring',
          category: 'verification',
          title: 'Verification Expiring Soon',
          body: `Your ${formattedDocType} verification expires ${getExpiryLabel(daysUntilExpiry)}. Renew now.`,
          metadata: {
            verificationId,
            documentType,
            daysUntilExpiry,
            pushTokens: pushTokens.length,
          },
          status: 'pending', // Would be updated to 'sent' after actual push
          priority: daysUntilExpiry <= 1 ? 'high' : 'normal',
          created_at: new Date().toISOString(),
        })

        return { push: true, tokenCount: pushTokens.length }
      })

      results.push = pushResult.push
    }

    // Step 5: Track reminder analytics
    await step.run('track-reminder-analytics', async () => {
      console.warn('[Inngest] Verification reminder sent', {
        verificationId,
        userId,
        daysUntilExpiry,
        channelsUsed: Object.entries(results)
          .filter(([, sent]) => sent)
          .map(([channel]) => channel),
        sentAt: new Date().toISOString(),
      })

      // Log to audit table for tracking reminder cadence
      try {
        await supabase.from('audit_logs').insert({
          action: 'verification_reminder_sent',
          actor_id: 'system',
          actor_type: 'system',
          resource_type: 'verification',
          resource_id: verificationId,
          metadata: {
            userId,
            daysUntilExpiry,
            channels: results,
          },
          created_at: new Date().toISOString(),
        })
      } catch {
        // Non-fatal - audit logging shouldn't fail the function
        console.warn('[Inngest] Audit logging skipped')
      }

      return { tracked: true }
    })

    return {
      success: true,
      verificationId,
      userId,
      daysUntilExpiry,
      notificationsSent: results,
      sentAt: new Date().toISOString(),
    }
  }
)

/**
 * Format document type for display
 */
function formatDocumentType(type: string): string {
  const typeLabels: Record<string, string> = {
    bank_statement: 'Bank Statement',
    admission_letter: 'Admission Letter',
    enrollment_letter: 'Enrollment Letter',
    sponsor_attestation: 'Sponsor Attestation',
    transcript: 'Academic Transcript',
    passport: 'Passport',
    national_id: 'National ID',
  }
  return typeLabels[type] || type.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}

/**
 * Get human-readable expiry label
 */
function getExpiryLabel(daysUntilExpiry: number): string {
  if (daysUntilExpiry <= 0) return 'today'
  if (daysUntilExpiry === 1) return 'tomorrow'
  if (daysUntilExpiry <= 7) return `in ${daysUntilExpiry} days`
  return `on ${new Date(Date.now() + daysUntilExpiry * 24 * 60 * 60 * 1000).toLocaleDateString()}`
}
