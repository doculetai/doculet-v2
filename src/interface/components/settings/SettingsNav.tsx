'use client'

/**
 * Settings Navigation Component
 *
 * Left sidebar navigation for settings pages with role-aware menu items.
 * Responsive design: horizontal scrollable on mobile, vertical sidebar on desktop.
 */

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

// ============================================================================
// Types
// ============================================================================

export type UserRole = 'student' | 'sponsor' | 'university' | 'admin'

export interface SettingsNavItem {
  /** Display label */
  label: string
  /** URL path */
  href: string
  /** Icon element */
  icon: ReactNode
  /** Description text */
  description?: string
  /** Roles that can see this item (undefined = all roles) */
  roles?: UserRole[]
}

export interface SettingsNavProps {
  /** Base path for settings (e.g., /student/settings) */
  basePath: string
  /** User role for filtering nav items */
  role: UserRole
  /** Custom navigation items (overrides defaults) */
  items?: SettingsNavItem[]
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

export function PaletteIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.098 19.902a3.75 3.75 0 005.304 0l6.401-6.402M6.75 21A3.75 3.75 0 013 17.25V4.125C3 3.504 3.504 3 4.125 3h5.25c.621 0 1.125.504 1.125 1.125v4.072M6.75 21a3.75 3.75 0 003.75-3.75V8.197M6.75 21h13.125c.621 0 1.125-.504 1.125-1.125v-5.25c0-.621-.504-1.125-1.125-1.125h-4.072M10.5 8.197l2.88-2.88c.438-.439 1.15-.439 1.59 0l3.712 3.713c.44.44.44 1.152 0 1.59l-2.879 2.88M6.75 17.25h.008v.008H6.75v-.008z" />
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

export function BuildingIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 21h19.5m-18-18v18m10.5-18v18m6-13.5V21M6.75 6.75h.75m-.75 3h.75m-.75 3h.75m3-6h.75m-.75 3h.75m-.75 3h.75M6.75 21v-3.375c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21M3 3h12m-.75 4.5H21m-3.75 3.75h.008v.008h-.008v-.008zm0 3h.008v.008h-.008v-.008zm0 3h.008v.008h-.008v-.008z" />
    </svg>
  )
}

export function CogIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.24-.438.613-.431.992a6.759 6.759 0 010 .255c-.007.378.138.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 010-.255c.007-.378-.138-.75-.43-.99l-1.004-.828a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.281z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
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
      label: 'Appearance',
      href: `${basePath}/appearance`,
      icon: <PaletteIcon className="w-5 h-5" />,
      description: 'Customize theme and display settings',
    },
    {
      label: 'Privacy',
      href: `${basePath}/privacy`,
      icon: <LockIcon className="w-5 h-5" />,
      description: 'Control your data and visibility',
    },
  ]
}

export function getRoleSpecificNavItems(basePath: string, role: UserRole): SettingsNavItem[] {
  const baseItems = getDefaultSettingsNavItems(basePath)

  // Add role-specific items
  const roleItems: SettingsNavItem[] = []

  if (role === 'sponsor' || role === 'university') {
    roleItems.push({
      label: 'Organization',
      href: `${basePath}/organization`,
      icon: <BuildingIcon className="w-5 h-5" />,
      description: 'Manage organization settings',
      roles: ['sponsor', 'university'],
    })
  }

  if (role === 'admin') {
    roleItems.push({
      label: 'Admin Settings',
      href: `${basePath}/admin`,
      icon: <CogIcon className="w-5 h-5" />,
      description: 'Platform administration',
      roles: ['admin'],
    })
  }

  return [...baseItems, ...roleItems]
}

// ============================================================================
// Filter items by role
// ============================================================================

function filterItemsByRole(items: SettingsNavItem[], role: UserRole): SettingsNavItem[] {
  return items.filter((item) => {
    if (!item.roles) return true
    return item.roles.includes(role)
  })
}

// ============================================================================
// Settings Nav Component
// ============================================================================

export function SettingsNav({
  basePath,
  role,
  items,
  className,
}: SettingsNavProps) {
  const pathname = usePathname()
  const navItems = items ?? getRoleSpecificNavItems(basePath, role)
  const filteredItems = filterItemsByRole(navItems, role)

  return (
    <nav
      className={cn(
        // Mobile: horizontal scrollable
        'w-full overflow-x-auto',
        // Desktop: vertical sidebar
        'md:w-64 md:overflow-x-visible md:flex-shrink-0',
        className
      )}
      aria-label="Settings navigation"
    >
      {/* Mobile horizontal layout */}
      <ul className={cn(
        'flex gap-2 pb-2 md:pb-0',
        // Desktop vertical layout
        'md:flex-col md:gap-1 md:space-y-0'
      )}>
        {filteredItems.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`)

          return (
            <li key={item.href} className="flex-shrink-0 md:flex-shrink">
              <Link
                href={item.href}
                className={cn(
                  // Base styles
                  'flex items-center gap-3 rounded-lg',
                  'transition-all duration-150 ease-out',
                  'group whitespace-nowrap',
                  // Mobile: compact horizontal
                  'px-4 py-2.5 md:px-4 md:py-3',
                  // Active state
                  isActive
                    ? 'bg-brand text-white shadow-sm'
                    : 'text-fg-muted hover:bg-surface-hover hover:text-fg'
                )}
                aria-current={isActive ? 'page' : undefined}
              >
                <span
                  className={cn(
                    'flex-shrink-0 transition-colors',
                    isActive ? 'text-white' : 'text-fg-muted group-hover:text-fg'
                  )}
                >
                  {item.icon}
                </span>
                <div className="flex-1 min-w-0">
                  <p
                    className={cn(
                      'text-label-sm font-medium truncate',
                      isActive ? 'text-white' : 'text-fg'
                    )}
                  >
                    {item.label}
                  </p>
                  {/* Description only visible on desktop */}
                  {item.description && (
                    <p
                      className={cn(
                        'hidden md:block text-label-xs truncate mt-0.5',
                        isActive ? 'text-white/70' : 'text-fg-muted'
                      )}
                    >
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

SettingsNav.displayName = 'SettingsNav'

export default SettingsNav
