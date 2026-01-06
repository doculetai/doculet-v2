/**
 * Account Deletion Grace Period Function
 *
 * Scheduled function that processes accounts in deletion grace period.
 * Runs daily to:
 * - Check accounts scheduled for deletion
 * - Send reminder notifications
 * - Process final deletion after grace period expires
 */

import { inngest } from '../../client'
import { createEmailAdapter } from '@/infrastructure/services/email'
import { createClient } from '@/lib/supabase/server'
import { SupabaseBrandingConfigRepository } from '@/infrastructure/branding'

interface AccountInGracePeriod {
  userId: string
  email: string
  firstName: string | null
  lastName: string | null
  requestedAt: Date
  scheduledDeletionDate: Date
  gracePeriodDays: number
  daysRemaining: number
}

/**
 * Find accounts in grace period by querying the database
 */
async function findAccountsInGracePeriod(): Promise<AccountInGracePeriod[]> {
  const supabase = await createClient()

  // Query profiles table for accounts with status='deleted' (soft deleted)
  // and where the deletion happened within the grace period window
  const { data, error } = await supabase
    .from('profiles')
    .select('id, email, first_name, last_name, updated_at')
    .eq('status', 'deleted')

  if (error) {
    console.error('[Inngest] Error querying accounts in grace period:', error)
    return []
  }

  if (!data || data.length === 0) {
    return []
  }

  const now = new Date()
  const DEFAULT_GRACE_PERIOD_DAYS = 30

  return data.map((profile) => {
    const requestedAt = new Date(profile.updated_at)
    const scheduledDeletionDate = new Date(requestedAt)
    scheduledDeletionDate.setDate(scheduledDeletionDate.getDate() + DEFAULT_GRACE_PERIOD_DAYS)

    const daysRemaining = Math.ceil(
      (scheduledDeletionDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
    )

    return {
      userId: profile.id,
      email: profile.email,
      firstName: profile.first_name,
      lastName: profile.last_name,
      requestedAt,
      scheduledDeletionDate,
      gracePeriodDays: DEFAULT_GRACE_PERIOD_DAYS,
      daysRemaining,
    }
  })
}

/**
 * Send grace period reminder email
 */
async function sendGracePeriodReminder(
  account: AccountInGracePeriod
): Promise<void> {
  const supabase = await createClient()
  const brandingRepository = new SupabaseBrandingConfigRepository(supabase)
  const emailAdapter = createEmailAdapter(undefined, brandingRepository)

  if (!emailAdapter.isConfigured()) {
    console.warn('[Inngest] Email service not configured, skipping reminder email')
    return
  }

  const userName = account.firstName
    ? `${account.firstName}${account.lastName ? ` ${account.lastName}` : ''}`
    : 'there'

  const result = await emailAdapter.sendTemplatedEmail({
    to: account.email,
    templateId: 'account_deletion',
    data: {
      userName,
      scheduledDeletionDate: account.scheduledDeletionDate.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }),
      daysRemaining: account.daysRemaining,
      cancelUrl: `${process.env.NEXT_PUBLIC_APP_URL || 'https://doculet.dev'}/settings/account?action=cancel-deletion`,
    },
    subject: `Account Deletion Reminder - ${account.daysRemaining} days remaining`,
  })

  if (!result.success) {
    console.error('[Inngest] Failed to send grace period reminder:', result.error)
    throw new Error(result.error || 'Failed to send reminder email')
  }

  console.warn('[Inngest] Grace period reminder sent successfully', {
    userId: account.userId,
    email: account.email,
    daysRemaining: account.daysRemaining,
  })
}

/**
 * Process final account deletion using DeleteUserCommand
 */
async function processAccountDeletion(userId: string): Promise<void> {
  // Execute hard delete via the repository directly
  // Note: DeleteUserCommand does soft delete, for hard delete we need direct repo access
  const supabase = await createClient()

  // Hard delete the user profile and all related data
  const { error: profileError } = await supabase
    .from('profiles')
    .delete()
    .eq('id', userId)

  if (profileError) {
    console.error('[Inngest] Failed to hard delete user profile:', profileError)
    throw new Error(`Failed to delete user profile: ${profileError.message}`)
  }

  // Note: Related data (documents, verifications, etc.) should be handled by
  // database cascading deletes or separate cleanup jobs

  console.warn('[Inngest] Account permanently deleted', { userId })
}

export const accountDeletionGracePeriod = inngest.createFunction(
  {
    id: 'account-deletion-grace-period',
    name: 'Account Deletion Grace Period',
    retries: 3,
  },
  { cron: '0 2 * * *' }, // Daily at 2 AM
  async ({ step }) => {
    const accountsData = await step.run('find-accounts-in-grace-period', async () => {
      return await findAccountsInGracePeriod()
    })

    // Convert jsonified data back to proper types
    const accounts: AccountInGracePeriod[] = accountsData.map((acc) => ({
      ...acc,
      requestedAt: new Date(acc.requestedAt),
      scheduledDeletionDate: new Date(acc.scheduledDeletionDate),
    }))

    if (accounts.length === 0) {
      return { processed: 0, reminders: 0, deletions: 0 }
    }

    let remindersSent = 0
    let deletionsProcessed = 0
    const errors: Array<{ userId: string; error: string }> = []

    for (const account of accounts) {
      // Send reminders for accounts with 7, 3, and 1 days remaining
      if ([7, 3, 1].includes(account.daysRemaining)) {
        await step.run(`send-reminder-${account.userId}`, async () => {
          try {
            await sendGracePeriodReminder(account)
            remindersSent++
          } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error'
            console.error(`[Inngest] Failed to send reminder for ${account.userId}:`, errorMessage)
            errors.push({ userId: account.userId, error: errorMessage })
          }
        })
      }

      // Process deletion if grace period has expired
      if (account.daysRemaining <= 0) {
        await step.run(`delete-account-${account.userId}`, async () => {
          try {
            await processAccountDeletion(account.userId)
            deletionsProcessed++
          } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error'
            console.error(`[Inngest] Failed to delete account ${account.userId}:`, errorMessage)
            errors.push({ userId: account.userId, error: errorMessage })
          }
        })
      }
    }

    return {
      processed: accounts.length,
      reminders: remindersSent,
      deletions: deletionsProcessed,
      errors: errors.length > 0 ? errors : undefined,
      timestamp: new Date().toISOString(),
    }
  }
)
