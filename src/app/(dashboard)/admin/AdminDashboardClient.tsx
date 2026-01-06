'use client'

/**
 * Admin Dashboard Client Component
 *
 * Client-side dashboard shell with navigation and logout functionality.
 */

import { type ReactNode } from 'react'
import { DashboardLayout } from '@/interface/components/layout/DashboardLayout'
import { adminNavigation } from '@/interface/components/layout/navigation-config'
import { LogoutButton } from '@/interface/components/auth'
import { signOut } from '@/lib/auth/actions'
import type { UserInfo } from '@/interface/components/layout/TopBar'
import type { ActivityItem } from '@/interface/components/layout/ActivityFeed'

// ============================================================================
// Mock Activity Data (Replace with real-time data from API)
// ============================================================================

const mockActivities: ActivityItem[] = [
  {
    id: '1',
    type: 'system',
    title: 'New user registration',
    description: 'Oluwaseun Bakare registered as a student.',
    timestamp: new Date(Date.now() - 1000 * 60 * 15), // 15 min ago
    read: false,
  },
  {
    id: '2',
    type: 'verification',
    title: 'Verification escalated',
    description: 'WAEC result verification requires manual review.',
    timestamp: new Date(Date.now() - 1000 * 60 * 45), // 45 min ago
    read: false,
  },
  {
    id: '3',
    type: 'security',
    title: 'Security alert',
    description: 'Multiple failed login attempts detected for user account.',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2), // 2 hours ago
    read: false,
  },
  {
    id: '4',
    type: 'transaction',
    title: 'Large transaction',
    description: 'Dangote Foundation deposited N5,000,000 to platform.',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 5), // 5 hours ago
    read: true,
  },
  {
    id: '5',
    type: 'document',
    title: 'Document flagged',
    description: 'Suspicious document flagged for review.',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24), // 1 day ago
    read: true,
  },
]

// ============================================================================
// Component Props
// ============================================================================

interface AdminDashboardClientProps {
  children: ReactNode
  user: UserInfo
}

// ============================================================================
// Admin Dashboard Client Component
// ============================================================================

export function AdminDashboardClient({ children, user }: AdminDashboardClientProps) {
  const handleLogout = async () => {
    await signOut()
  }

  return (
    <DashboardLayout
      user={user}
      navSections={adminNavigation}
      activities={mockActivities}
      showActivityFeed={true}
      onLogout={handleLogout}
      sidebarFooter={
        <div className="space-y-3">
          <LogoutButton variant="sidebar" showIcon showLabel />
          <div className="text-body-xs text-fg-muted text-center">
            <p>Doculet v2.0</p>
            <p className="mt-1">Admin Portal</p>
          </div>
        </div>
      }
    >
      {children}
    </DashboardLayout>
  )
}

export default AdminDashboardClient
