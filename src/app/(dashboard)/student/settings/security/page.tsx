import { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import {
  PasswordChangeForm,
  TwoFactorSettings,
  ActiveSessions,
  SettingsSection,
} from '@/interface/components/settings'
import type { Session } from '@/interface/components/settings'

export const metadata: Metadata = {
  title: 'Security Settings | Doculet',
  description: 'Manage your account security',
}

export default async function SecuritySettingsPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const totpEnabled = user.user_metadata?.totp_enabled === true

  // Note: Session tracking is managed by Supabase Auth
  // For now, show the current session only (auth_devices table doesn't exist yet)
  const currentSession: Session = {
    id: 'current',
    deviceName: 'Current Device',
    deviceType: 'desktop',
    browser: 'Current Browser',
    location: 'Current Location',
    ipAddress: 'Unknown',
    lastActive: new Date(),
    isCurrent: true,
  }

  const sessions: Session[] = [currentSession]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-heading-md font-semibold text-fg">Security</h1>
        <p className="text-body-md text-fg-muted mt-1">
          Manage your password, two-factor authentication, and sessions
        </p>
      </div>

      <SettingsSection
        title="Password"
        description="Change your password regularly to keep your account secure"
      >
        <PasswordChangeForm />
      </SettingsSection>

      <TwoFactorSettings isEnabled={totpEnabled} />

      <ActiveSessions sessions={sessions} />
    </div>
  )
}
