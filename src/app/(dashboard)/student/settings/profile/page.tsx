import { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { ProfileForm } from '@/interface/components/settings'
import type { Tables, Json } from '@/lib/supabase/database.types'

export const metadata: Metadata = {
  title: 'Profile Settings | Doculet',
  description: 'Manage your profile information',
}

// Profile row type from database schema
type ProfileRow = Tables<'profiles'>

// Type for student_data JSON field
interface StudentData {
  bio?: string
  university?: string
  program?: string
  graduation_year?: string
}

export default async function ProfileSettingsPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  // Query profile with typed result - profiles.id matches auth user id
  const { data } = await supabase
    .from('profiles')
    .select('first_name, last_name, email, phone, student_data')
    .eq('id', user.id)
    .single()

  const profile = data as Pick<ProfileRow, 'first_name' | 'last_name' | 'email' | 'phone'> & {
    student_data: Json | null
  } | null

  // Extract student-specific data from JSON field
  const studentData = (profile?.student_data as StudentData | null) ?? {}

  // Build initial data with safe fallbacks
  const initialData = {
    firstName: profile?.first_name ?? '',
    lastName: profile?.last_name ?? '',
    email: profile?.email ?? user.email ?? '',
    phone: profile?.phone ?? '',
    bio: studentData.bio ?? '',
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-heading-md font-semibold text-fg">Profile</h1>
        <p className="text-body-md text-fg-muted mt-1">
          Manage your personal information and how others see you
        </p>
      </div>

      <ProfileForm initialData={initialData} role="student" />
    </div>
  )
}
