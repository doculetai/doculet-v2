'use client'

/**
 * Partner Dashboard Client Component
 *
 * Client-side dashboard shell with navigation and logout functionality.
 */

import { type ReactNode } from 'react'
import { DashboardLayout } from '@/interface/components/layout/DashboardLayout'
import { partnerNavigation } from '@/interface/components/layout/navigation-config'
import { LogoutButton } from '@/interface/components/auth'
import { signOut } from '@/lib/auth/actions'
import type { UserInfo } from '@/interface/components/layout/TopBar'

// ============================================================================
// Activity Data (removed - using API now)
// ============================================================================
// Activities are now fetched from the partner dashboard API
// Individual pages can show their own activity feeds if needed

// ============================================================================
// Component Props
// ============================================================================

interface PartnerDashboardClientProps {
  children: ReactNode
  user: UserInfo
}

// ============================================================================
// Partner Dashboard Client Component
// ============================================================================

export function PartnerDashboardClient({ children, user }: PartnerDashboardClientProps) {
  const handleLogout = async () => {
    await signOut()
  }

  return (
    <DashboardLayout
      user={user}
      navSections={partnerNavigation}
      activities={[]}
      showActivityFeed={false}
      onLogout={handleLogout}
      sidebarFooter={
        <div className="space-y-3">
          <LogoutButton variant="sidebar" showIcon showLabel />
          <div className="text-body-xs text-fg-muted text-center">
            <p>Doculet v2.0</p>
            <p className="mt-1">Partner Portal</p>
          </div>
        </div>
      }
    >
      {children}
    </DashboardLayout>
  )
}

export default PartnerDashboardClient

