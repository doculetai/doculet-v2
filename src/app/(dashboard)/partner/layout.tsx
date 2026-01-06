/**
 * Partner Dashboard Layout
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
import { PartnerDashboardClient } from './PartnerDashboardClient'
import type { ReactNode } from 'react'

interface PartnerLayoutProps {
  children: ReactNode
}

export default async function PartnerLayout({ children }: PartnerLayoutProps) {
  // Require partner role - redirects if not authenticated or wrong role
  const { user } = await requireRole(['partner'])

  // Fetch profile data for the user (using email to match since profiles don't have auth_id)
  const supabase = await createClient()
  const { data: profile, error } = await supabase
    .from('profiles')
    .select('first_name, last_name, email, avatar, role')
    .eq('email', user.email ?? '')
    .single()

  // Handle error case - profile might not exist yet
  if (error || !profile) {
    // Build user info from auth user only
    const userInfo = {
      name: user.email?.split('@')[0] ?? 'Partner',
      email: user.email ?? '',
      role: 'partner' as const,
      avatarUrl: undefined,
      initials: 'PT',
    }
    return (
      <PartnerDashboardClient user={userInfo}>
        {children}
      </PartnerDashboardClient>
    )
  }

  // Extract company name from profile metadata if available
  // Note: partner_data column may not exist in database yet
  const companyName = null // Will be populated when partner_data column is added

  // Build full name from first and last name
  const fullName = profile.first_name && profile.last_name
    ? `${profile.first_name} ${profile.last_name}`.trim()
    : profile.first_name ?? null

  // Build user info for the dashboard
  const userInfo = {
    name: companyName ?? fullName ?? user.email?.split('@')[0] ?? 'Partner',
    email: profile.email ?? user.email ?? '',
    role: 'partner' as const,
    avatarUrl: profile.avatar ?? undefined,
    initials: getInitials(profile.first_name, profile.last_name, fullName, companyName),
  }

  return (
    <PartnerDashboardClient user={userInfo}>
      {children}
    </PartnerDashboardClient>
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
    return companyName
      .split(' ')
      .map((word) => word[0])
      .join('')
      .toUpperCase()
      .slice(0, 2)
  }

  if (fullName) {
    const parts = fullName.trim().split(/\s+/).filter(Boolean)
    if (parts.length >= 2) {
      const first = parts[0]
      const last = parts[parts.length - 1]
      if (first && last && first[0] && last[0]) {
        return (first[0] + last[0]).toUpperCase()
      }
    }
    const first = parts[0]
    if (first && first[0]) {
      return first.slice(0, 2).toUpperCase()
    }
  }

  if (firstName && lastName && firstName[0] && lastName[0]) {
    return (firstName[0] + lastName[0]).toUpperCase()
  }

  if (firstName && firstName[0]) {
    return firstName.slice(0, 2).toUpperCase()
  }

  return 'PT'
}

