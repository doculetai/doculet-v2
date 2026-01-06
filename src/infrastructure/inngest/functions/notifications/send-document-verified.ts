/**
 * Send Document Verified Notification
 *
 * Triggered when a document is verified. Notifies the user
 * via multiple channels (email, in-app, push).
 *
 * Uses Inngest for durability - handles external API failures gracefully.
 */

import { inngest } from '../../client'
import { createEmailAdapter } from '@/infrastructure/services/email'
import { createAdminClient } from '@/infrastructure/persistence/supabase'
import { SupabaseBrandingConfigRepository } from '@/infrastructure/branding'

export const sendDocumentVerifiedNotification = inngest.createFunction(
  {
    id: 'send-document-verified-notification',
    retries: 3,
  },
  { event: 'doculet/document.verified' },
  async ({ event, step }) => {
    const { documentId, userId, userEmail, userName, documentType, trustScore, documentUrl } =
      event.data

    // Use admin client for background jobs (bypasses RLS)
    const supabase = await createAdminClient()
    const brandingRepository = new SupabaseBrandingConfigRepository(supabase)
    const emailAdapter = createEmailAdapter(undefined, brandingRepository)

    // Step 1: Fetch user preferences for notifications
    const userPrefs = await step.run('fetch-user-preferences', async () => {
      // Query notification preferences from the database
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

    const results = {
      inApp: false,
      email: false,
      push: false,
    }

    // Step 2: Create in-app notification
    if (userPrefs.inAppEnabled) {
      const inAppResult = await step.run('create-in-app-notification', async () => {
        console.warn('[Inngest] Creating in-app notification', {
          userId,
          documentId,
          type: 'document_verified',
        })

        const formattedDocType = formatDocumentType(documentType)
        const notificationTitle = 'Document Verified'
        const notificationBody = `Your ${formattedDocType} has been verified with a trust score of ${trustScore}%.`

        // Insert into notifications table
        const { error: insertError } = await supabase
          .from('notifications')
          .insert({
            user_id: userId,
            notification_type: 'in_app',
            template_id: 'document_verified',
            category: 'document',
            title: notificationTitle,
            body: notificationBody,
            metadata: {
              documentId,
              documentType,
              trustScore,
              documentUrl,
            },
            is_read: false,
            created_at: new Date().toISOString(),
          })

        if (insertError) {
          console.error('[Inngest] Failed to create in-app notification', {
            userId,
            documentId,
            error: insertError.message,
          })
          // Don't throw - in-app notification failure shouldn't block other notifications
          return { inApp: false, error: insertError.message }
        }

        console.warn('[Inngest] In-app notification created', {
          userId,
          documentId,
          documentType,
        })

        return { inApp: true }
      })

      results.inApp = inAppResult.inApp
    }

    // Step 3: Send email notification
    if (userPrefs.emailEnabled && userEmail) {
      const emailResult = await step.run('send-email-notification', async () => {
        if (!emailAdapter.isConfigured()) {
          console.warn('[Inngest] Email service not configured, skipping send')
          return { email: false, error: 'Email service not configured' }
        }

        const sendResult = await emailAdapter.sendDocumentVerified(userEmail, {
          userName: userName || 'there',
          documentType: formatDocumentType(documentType),
          trustScore: trustScore,
          documentUrl: documentUrl,
        })

        if (!sendResult.success) {
          console.error('[Inngest] Failed to send document verified email:', sendResult.error)
          throw new Error(sendResult.error || 'Failed to send email')
        }

        console.warn('[Inngest] Document verified email sent', {
          userId,
          email: userEmail,
          documentType,
          messageId: sendResult.messageId,
        })

        return { email: true, messageId: sendResult.messageId }
      })

      results.email = emailResult.email
    }

    // Step 4: Send push notification (logged for now, actual integration deferred)
    if (userPrefs.pushEnabled) {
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
        // In production, this would call Firebase Cloud Messaging or APNs
        console.warn('[Inngest] Push notification queued', {
          userId,
          documentType,
          tokenCount: pushTokens.length,
          notification: {
            title: 'Document Verified',
            body: `Your ${formattedDocType} has been verified with a ${trustScore}% trust score`,
            data: { documentId, documentType, trustScore },
          },
        })

        // Record push notification in notifications table for tracking
        await supabase.from('notifications').insert({
          user_id: userId,
          notification_type: 'push',
          template_id: 'document_verified',
          category: 'document',
          title: 'Document Verified',
          body: `Your ${formattedDocType} has been verified with a ${trustScore}% trust score`,
          metadata: {
            documentId,
            documentType,
            trustScore,
            pushTokens: pushTokens.length,
          },
          status: 'pending', // Would be updated to 'sent' after actual push
          created_at: new Date().toISOString(),
        })

        return { push: true, tokenCount: pushTokens.length }
      })

      results.push = pushResult.push
    }

    // Step 5: Log notification summary
    await step.run('log-notification-summary', async () => {
      console.warn('[Inngest] Document verified notifications complete', {
        userId,
        documentId,
        documentType,
        trustScore,
        results,
      })

      return { logged: true }
    })

    return {
      success: true,
      userId,
      documentId,
      notificationsSent: results,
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
