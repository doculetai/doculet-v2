'use client'

/**
 * Settings Layout Component
 *
 * Layout wrapper for settings pages that includes:
 * - Sidebar navigation with role-specific items
 * - Responsive layout with mobile-friendly navigation
 * - Consistent styling across all settings pages
 */

import { type ReactNode } from 'react'

import {
  SettingsSidebar,
  getDefaultSettingsNavItems,
  type SettingsNavItem,
} from './SettingsSidebar'

// ============================================================================
// Types
// ============================================================================

export type SettingsRole = 'student' | 'sponsor' | 'university' | 'admin'

export interface SettingsLayoutProps {
  /** User role for navigation configuration */
  role: SettingsRole
  /** Page content */
  children: ReactNode
  /** Additional navigation items specific to the role */
  additionalNavItems?: SettingsNavItem[]
  /** Additional CSS classes */
  className?: string
}

// ============================================================================
// Icons for Role-Specific Items
// ============================================================================

function CreditCardIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5z" />
    </svg>
  )
}

function KeyIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 5.25a3 3 0 013 3m3 0a6 6 0 01-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1121.75 8.25z" />
    </svg>
  )
}

// ============================================================================
// Role-Specific Navigation Configuration
// ============================================================================

function getRoleNavItems(role: SettingsRole, basePath: string): SettingsNavItem[] {
  const defaultItems = getDefaultSettingsNavItems(basePath)

  const roleSpecificItems: Record<SettingsRole, SettingsNavItem[]> = {
    student: [
      {
        label: 'Payments',
        href: `${basePath}/payments`,
        icon: <CreditCardIcon className="w-5 h-5" />,
        description: 'Payment method and receipt preferences',
      },
    ],
    sponsor: [
      {
        label: 'Billing',
        href: `${basePath}/billing`,
        icon: <CreditCardIcon className="w-5 h-5" />,
        description: 'Manage subscription and payments',
      },
    ],
    university: [
      {
        label: 'API Keys',
        href: `${basePath}/api`,
        icon: <KeyIcon className="w-5 h-5" />,
        description: 'Manage API access credentials',
      },
    ],
    admin: [],
  }

  // Insert role-specific items before the last item (Appearance)
  const insertIndex = defaultItems.length - 1
  return [
    ...defaultItems.slice(0, insertIndex),
    ...roleSpecificItems[role],
    ...defaultItems.slice(insertIndex),
  ]
}

// ============================================================================
// Settings Layout Component
// ============================================================================

export function SettingsLayout({
  role,
  children,
  additionalNavItems = [],
  className,
}: SettingsLayoutProps) {
  const basePath = `/${role}/settings`
  const navItems = [...getRoleNavItems(role, basePath), ...additionalNavItems]

  return (
    <div className={`min-h-full ${className ?? ''}`}>
      {/* Page Header */}
      <div className="mb-8">
        <h1 className="text-heading-xl text-fg">Settings</h1>
        <p className="text-body-md text-fg-muted mt-1">
          Manage your account preferences and settings
        </p>
      </div>

      {/* Settings Content Grid */}
      <div className="flex flex-col md:flex-row gap-8">
        {/* Sidebar Navigation */}
        <SettingsSidebar
          basePath={basePath}
          items={navItems}
          className="md:sticky md:top-24 md:self-start"
        />

        {/* Main Content Area */}
        <main className="flex-1 min-w-0">
          {children}
        </main>
      </div>
    </div>
  )
}

SettingsLayout.displayName = 'SettingsLayout'

export default SettingsLayout
