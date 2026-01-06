import { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { ThemeSelector, SettingsSection } from '@/interface/components/settings'
import type { Theme } from '@/interface/components/settings'

export const metadata: Metadata = {
  title: 'Appearance Settings | Doculet',
  description: 'Customize the look and feel',
}

export default async function AppearanceSettingsPage() {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  // Query profile settings with type assertion
  const { data } = await supabase
    .from('profiles')
    .select('*')
    .eq('auth_id', user.id)
    .single()

  const profile = data as Record<string, unknown> | null

  // Extract theme with safe type handling
  const themeValue = profile?.theme as string | undefined
  const currentTheme: Theme =
    themeValue === 'light' || themeValue === 'dark' || themeValue === 'system'
      ? themeValue
      : 'system'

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
