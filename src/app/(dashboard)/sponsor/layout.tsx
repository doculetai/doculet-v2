/**
 * Sponsor Dashboard Layout
 *
 * Server component wrapper that handles authentication before rendering
 * the client-side dashboard shell.
 */

// Use auto dynamic rendering - allows Next.js to optimize where possible
// Authentication is handled by middleware, so we can use auto for better performance
export const dynamic = 'auto'
export const revalidate = 0 // Always fetch fresh data but allow client-side navigation optimizations

import { requireRole } from '@/lib/auth/actions'
import { createClient } from '@/lib/supabase/server'
import { SponsorDashboardClient } from './SponsorDashboardClient'
import type { ReactNode } from 'react'

interface SponsorLayoutProps {
  children: ReactNode
}

export default async function SponsorLayout({ children }: SponsorLayoutProps) {
  // Require sponsor role - redirects if not authenticated or wrong role
  const { user } = await requireRole(['sponsor'])

  // Fetch profile data for the user (using email to match since profiles don't have auth_id)
  const supabase = await createClient()
  const { data: profile } = await supabase
    .from('profiles')
    .select('first_name, last_name, email, avatar, role, sponsor_data')
    .eq('email', user.email ?? '')
    .single()

  // Extract company name from sponsor_data JSON
  const sponsorData = profile?.sponsor_data as { company_name?: string } | null
  const companyName = sponsorData?.company_name ?? null

  // Build full name from first and last name
  const fullName = profile?.first_name && profile?.last_name
    ? `${profile.first_name} ${profile.last_name}`.trim()
    : profile?.first_name ?? null

  // Build user info for the dashboard
  const userInfo = {
    name: companyName ?? fullName ?? user.email?.split('@')[0] ?? 'Sponsor',
    email: profile?.email ?? user.email ?? '',
    role: 'sponsor' as const,
    avatarUrl: profile?.avatar ?? undefined,
    initials: getInitials(profile?.first_name, profile?.last_name, fullName, companyName),
  }

  return (
    <SponsorDashboardClient user={userInfo}>
      {children}
    </SponsorDashboardClient>
  )
}

/**
 * Generate initials from name components
 */
function getInitials(
  firstName?: string | null,
  lastName?: string | null,
  fullName?: string | null,
  companyName?: string | null
): string {
  if (companyName) {
    const words = companyName.trim().split(' ').filter(Boolean)
    if (words.length >= 2 && words[0] && words[1]) {
      return `${words[0].charAt(0)}${words[1].charAt(0)}`.toUpperCase()
    }
    return companyName.substring(0, 2).toUpperCase()
  }
  if (firstName && lastName) {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase()
  }
  if (fullName) {
    const parts = fullName.trim().split(' ').filter(Boolean)
    const first = parts[0]
    const last = parts[parts.length - 1]
    if (parts.length >= 2 && first && last) {
      return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase()
    }
    if (first) {
      return first.charAt(0).toUpperCase()
    }
  }
  if (firstName) {
    return firstName.charAt(0).toUpperCase()
  }
  return 'SP'
}
