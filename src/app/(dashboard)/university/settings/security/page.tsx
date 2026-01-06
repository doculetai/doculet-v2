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

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const totpEnabled = user.user_metadata?.totp_enabled === true

  // Get profile ID for device lookup (match by email since profiles don't have auth_id)
  const { data: profileData } = await supabase
    .from('profiles')
    .select('id')
    .eq('email', user.email ?? '')
    .single()

  const profile = profileData as Record<string, unknown> | null
  const profileId = profile?.id as string | undefined

  // Get active sessions/devices - handle dynamic table
  // Note: auth_devices table may not exist in schema, so we use type assertion
  let deviceRecords: Record<string, unknown>[] = []
  if (profileId) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: devicesData } = await (supabase as any)
      .from('auth_devices')
      .select('*')
      .eq('user_id', profileId)
      .order('last_used_at', { ascending: false })

    deviceRecords = (devicesData ?? []) as Record<string, unknown>[]
  }

  // Map database devices to Session interface
  const sessions: Session[] = deviceRecords.map((d) => ({
    id: String(d.id ?? ''),
    deviceName: String(d.device_name ?? 'Unknown Device'),
    deviceType: (String(d.device_type ?? 'desktop')) as 'desktop' | 'mobile' | 'tablet',
    browser: String(d.browser ?? 'Unknown Browser'),
    location: String(d.location ?? 'Unknown Location'),
    ipAddress: String(d.ip_address ?? 'Unknown'),
    lastActive: new Date(String(d.last_used_at ?? new Date().toISOString())),
    isCurrent: false,
  }))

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
