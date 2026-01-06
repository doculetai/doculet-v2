import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { SettingsLayout } from '@/interface/components/settings'

interface SettingsLayoutProps {
  children: React.ReactNode
}

export default async function UniversitySettingsLayout({ children }: SettingsLayoutProps) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  return (
    <SettingsLayout role="university">
      {children}
    </SettingsLayout>
  )
}
