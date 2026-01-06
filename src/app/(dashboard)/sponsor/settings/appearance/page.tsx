import { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { ThemeSelector, SettingsSection } from '@/interface/components/settings'
import type { Theme } from '@/interface/components/settings'
import type { Json } from '@/lib/supabase/database.types'

export const metadata: Metadata = {
  title: 'Appearance Settings | Doculet',
  description: 'Customize the look and feel',
}

// Type for preferences JSON field
interface PreferencesData {
  theme?: 'light' | 'dark' | 'system'
}

export default async function AppearanceSettingsPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  // Query profile preferences - profiles.id matches auth user id
  const { data } = await supabase
    .from('profiles')
    .select('preferences')
    .eq('id', user.id)
    .single()

  const profile = data as { preferences: Json } | null

  // Extract theme from preferences JSON
  const preferences = (profile?.preferences as PreferencesData | null) ?? {}
  const currentTheme: Theme = preferences.theme ?? 'system'

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-heading-md font-semibold text-fg">Appearance</h1>
        <p className="text-body-md text-fg-muted mt-1">
          Customize how Doculet looks and feels
        </p>
      </div>

      <SettingsSection
        title="Theme"
        description="Choose your preferred color scheme"
      >
        <ThemeSelector initialTheme={currentTheme} />
      </SettingsSection>
    </div>
  )
}
