import { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { ProfileForm } from '@/interface/components/settings'
import type { Tables } from '@/lib/supabase/database.types'

export const metadata: Metadata = {
  title: 'Profile Settings | Doculet',
  description: 'Manage your profile information',
}

// Profile row type from database schema
type ProfileRow = Tables<'profiles'>

export default async function ProfileSettingsPage() {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  // Query profile with proper type annotation
  const { data } = await supabase
    .from('profiles')
    .select('*')
    .eq('auth_id', user.id)
    .single()

  // Type the profile data properly
  const profile = data as ProfileRow | null

  // Build initial data with safe fallbacks
  const initialData = {
    firstName: profile?.first_name ?? '',
    lastName: profile?.last_name ?? '',
    email: profile?.email ?? user.email ?? '',
    phone: profile?.phone ?? '',
    bio: '',
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-heading-md font-semibold text-fg">Profile</h1>
        <p className="text-body-md text-fg-muted mt-1">
          Manage your institution profile and contact information
        </p>
      </div>

      <ProfileForm initialData={initialData} role="university" />
    </div>
  )
}
