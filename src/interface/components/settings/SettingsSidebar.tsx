'use client'

/**
 * Settings Sidebar Component
 *
 * Navigation sidebar for settings pages with role-aware menu items.
 * Uses active state detection based on current pathname.
 */

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

// ============================================================================
// Types
// ============================================================================

export interface SettingsNavItem {
  /** Display label */
  label: string
  /** URL path (relative to settings root) */
  href: string
  /** Icon element */
  icon: ReactNode
  /** Description text */
  description?: string
}

export interface SettingsSidebarProps {
  /** Base path for settings (e.g., /student/settings) */
  basePath: string
  /** Navigation items */
  items: SettingsNavItem[]
  /** Additional CSS classes */
  className?: string
}

// ============================================================================
// Icons
// ============================================================================

export function UserIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
    </svg>
  )
}

export function ShieldIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
    </svg>
  )
}

export function BellIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
    </svg>
  )
}

export function LockIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
    </svg>
  )
}

export function PaletteIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.098 19.902a3.75 3.75 0 005.304 0l6.401-6.402M6.75 21A3.75 3.75 0 013 17.25V4.125C3 3.504 3.504 3 4.125 3h5.25c.621 0 1.125.504 1.125 1.125v4.072M6.75 21a3.75 3.75 0 003.75-3.75V8.197M6.75 21h13.125c.621 0 1.125-.504 1.125-1.125v-5.25c0-.621-.504-1.125-1.125-1.125h-4.072M10.5 8.197l2.88-2.88c.438-.439 1.15-.439 1.59 0l3.712 3.713c.44.44.44 1.152 0 1.59l-2.879 2.88M6.75 17.25h.008v.008H6.75v-.008z" />
    </svg>
  )
}

// ============================================================================
// Default Navigation Items
// ============================================================================

export function getDefaultSettingsNavItems(basePath: string): SettingsNavItem[] {
  return [
    {
      label: 'Profile',
      href: `${basePath}/profile`,
      icon: <UserIcon className="w-5 h-5" />,
      description: 'Manage your personal information',
    },
    {
      label: 'Security',
      href: `${basePath}/security`,
      icon: <ShieldIcon className="w-5 h-5" />,
      description: 'Password and two-factor authentication',
    },
    {
      label: 'Notifications',
      href: `${basePath}/notifications`,
      icon: <BellIcon className="w-5 h-5" />,
      description: 'Configure notification preferences',
    },
    {
      label: 'Privacy',
      href: `${basePath}/privacy`,
      icon: <LockIcon className="w-5 h-5" />,
      description: 'Control your data and visibility',
    },
    {
      label: 'Appearance',
      href: `${basePath}/appearance`,
      icon: <PaletteIcon className="w-5 h-5" />,
      description: 'Customize your experience',
    },
  ]
}

// ============================================================================
// Settings Sidebar Component
// ============================================================================

export function SettingsSidebar({ items, className }: SettingsSidebarProps) {
  const pathname = usePathname()

  return (
    <nav className={cn('w-full md:w-64 flex-shrink-0', className)} aria-label="Settings navigation">
      <ul className="space-y-1">
        {items.map((item) => {
          const isActive = pathname === item.href

          return (
            <li key={item.href}>
              <Link
                href={item.href}
                className={cn(
                  'flex items-center gap-3 px-4 py-3 rounded-lg',
                  'transition-all duration-150 ease-out',
                  'group',
                  isActive
                    ? 'bg-brand text-white'
                    : 'text-fg-muted hover:bg-surface-hover hover:text-fg'
                )}
                aria-current={isActive ? 'page' : undefined}
              >
                <span className={cn(
                  'flex-shrink-0 transition-colors',
                  isActive ? 'text-white' : 'text-fg-muted group-hover:text-fg'
                )}>
                  {item.icon}
                </span>
                <div className="flex-1 min-w-0">
                  <p className={cn(
                    'text-label-sm font-medium truncate',
                    isActive ? 'text-white' : 'text-fg'
                  )}>
                    {item.label}
                  </p>
                  {item.description && (
                    <p className={cn(
                      'text-label-xs truncate mt-0.5',
                      isActive ? 'text-white/70' : 'text-fg-muted'
                    )}>
                      {item.description}
                    </p>
                  )}
                </div>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

SettingsSidebar.displayName = 'SettingsSidebar'

export default SettingsSidebar
