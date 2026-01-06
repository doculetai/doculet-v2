import { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { NotificationPreferences } from '@/interface/components/settings'
import type { NotificationCategory } from '@/interface/components/settings'

export const metadata: Metadata = {
  title: 'Notification Settings | Doculet',
  description: 'Manage your notification preferences',
}

export default async function NotificationSettingsPage() {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  // Default notification categories for sponsors
  const defaultCategories: NotificationCategory[] = [
    {
      id: 'sponsorships',
      label: 'Sponsorships',
      preferences: [
        {
          id: 'new_application',
          label: 'New Application',
          description: 'When a student applies for your sponsorship',
          email: true,
          push: true,
          inApp: true,
        },
        {
          id: 'document_submitted',
          label: 'Document Submitted',
          description: 'When a sponsored student submits documents',
          email: true,
          push: true,
          inApp: true,
        },
        {
          id: 'verification_complete',
          label: 'Verification Complete',
          description: 'When document verification is completed',
          email: true,
          push: false,
          inApp: true,
        },
      ],
    },
    {
      id: 'payments',
      label: 'Payments',
      preferences: [
        {
          id: 'payment_due',
          label: 'Payment Due',
          description: 'Reminders for upcoming disbursements',
          email: true,
          push: true,
          inApp: true,
        },
        {
          id: 'payment_processed',
          label: 'Payment Processed',
          description: 'Confirmation of processed payments',
          email: true,
          push: false,
          inApp: true,
        },
      ],
    },
    {
      id: 'security',
      label: 'Security',
      preferences: [
        {
          id: 'login_alert',
          label: 'New Login Alert',
          description: 'When your account is accessed from a new device',
          email: true,
          push: true,
          inApp: true,
        },
        {
          id: 'password_changed',
          label: 'Password Changed',
          description: 'Confirmation when your password is updated',
          email: true,
          push: false,
          inApp: true,
        },
      ],
    },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-heading-md font-semibold text-fg">Notifications</h1>
        <p className="text-body-md text-fg-muted mt-1">
          Choose how you want to be notified about important updates
        </p>
      </div>

      <NotificationPreferences categories={defaultCategories} />
    </div>
  )
}
