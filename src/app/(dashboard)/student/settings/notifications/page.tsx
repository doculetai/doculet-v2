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

  // Default notification categories for students
  const defaultCategories: NotificationCategory[] = [
    {
      id: 'documents',
      label: 'Documents',
      preferences: [
        {
          id: 'document_verified',
          label: 'Document Verified',
          description: 'When a document you submitted is verified',
          email: true,
          push: true,
          inApp: true,
        },
        {
          id: 'document_rejected',
          label: 'Document Rejected',
          description: 'When a document is rejected with feedback',
          email: true,
          push: true,
          inApp: true,
        },
        {
          id: 'document_expiring',
          label: 'Document Expiring',
          description: 'Reminders before documents expire',
          email: true,
          push: false,
          inApp: true,
        },
      ],
    },
    {
      id: 'sponsorships',
      label: 'Sponsorships',
      preferences: [
        {
          id: 'sponsorship_invitation',
          label: 'New Invitation',
          description: 'When a sponsor invites you to their program',
          email: true,
          push: true,
          inApp: true,
        },
        {
          id: 'sponsorship_update',
          label: 'Sponsorship Updates',
          description: 'Status changes to your sponsorships',
          email: true,
          push: true,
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
