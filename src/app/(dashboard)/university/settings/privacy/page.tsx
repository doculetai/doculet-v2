import { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import {
  PrivacySettings,
  DataExportButton,
  AccountDeletionButton,
  SettingsSection,
} from '@/interface/components/settings'
import type { PrivacyPreferences } from '@/interface/components/settings'

export const metadata: Metadata = {
  title: 'Privacy Settings | Doculet',
  description: 'Manage your privacy preferences',
}

export default async function PrivacySettingsPage() {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  // Default privacy preferences for universities
  const defaultPreferences: PrivacyPreferences = {
    profileVisibility: 'public',
    showVerificationStatus: true,
    showTrustScore: true,
    allowSearchEngineIndexing: true,
    shareAnalytics: true,
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-heading-md font-semibold text-fg">Privacy</h1>
        <p className="text-body-md text-fg-muted mt-1">
          Control your privacy and data preferences
        </p>
      </div>

      <PrivacySettings
        initialPreferences={defaultPreferences}
        role="university"
      />

      <SettingsSection
        title="Your Data"
        description="Export or delete your account data"
      >
        <div className="space-y-4">
          <DataExportButton />
          <AccountDeletionButton userEmail={user.email ?? ''} />
        </div>
      </SettingsSection>
    </div>
  )
}
