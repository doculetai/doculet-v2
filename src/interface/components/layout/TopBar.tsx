'use client'

/**
 * TopBar Component
 *
 * Header bar with user profile, notifications, and mobile menu toggle.
 * Sticky positioning with blur backdrop effect.
 */

import { forwardRef, useState, useRef, useEffect, type ReactNode } from 'react'
import Link from 'next/link'
import Image from 'next/image'

// ============================================================================
// Types
// ============================================================================

export interface UserInfo {
  name: string
  email: string
  role: 'student' | 'sponsor' | 'university' | 'admin' | 'partner'
  avatarUrl?: string
  initials?: string
}

export interface TopBarProps {
  user?: UserInfo
  onMenuToggle?: () => void
  onLogout?: () => void
  notifications?: number
  leftContent?: ReactNode
  rightContent?: ReactNode
  className?: string
}

// ============================================================================
// Role Badges
// ============================================================================

const roleBadges: Record<UserInfo['role'], { label: string; className: string }> = {
  student: {
    label: 'Student',
    className: 'bg-info-bg text-info border-info-border',
  },
  sponsor: {
    label: 'Sponsor',
    className: 'bg-success-bg text-success border-success-border',
  },
  university: {
    label: 'University',
    className: 'bg-warning-bg text-warning border-warning-border',
  },
  admin: {
    label: 'Admin',
    className: 'bg-brand-primary-subtle text-brand border-brand-primary-subtle',
  },
  partner: {
    label: 'Partner',
    className: 'bg-brand-primary-subtle text-brand border-brand-primary-subtle',
  },
}

// ============================================================================
// Icons
// ============================================================================

function MenuIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5"
      />
    </svg>
  )
}

function BellIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0"
      />
    </svg>
  )
}

function ChevronDownIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={2}
      stroke="currentColor"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
    </svg>
  )
}

function UserIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z"
      />
    </svg>
  )
}

function SettingsIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.24-.438.613-.431.992a6.759 6.759 0 010 .255c-.007.378.138.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 010-.255c.007-.378-.138-.75-.43-.99l-1.004-.828a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.281z"
      />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  )
}

function LogoutIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75"
      />
    </svg>
  )
}

// ============================================================================
// TopBar Component
// ============================================================================

export const TopBar = forwardRef<HTMLElement, TopBarProps>(function TopBar(
  {
    user,
    onMenuToggle,
    onLogout,
    notifications = 0,
    leftContent,
    rightContent,
    className = '',
  },
  ref
) {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Close dropdown on escape
  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsDropdownOpen(false)
      }
    }

    document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
  }, [])

  return (
    <header
      ref={ref}
      className={`
        sticky top-0 z-30
        h-[var(--topbar-height)]
        flex items-center justify-between gap-4
        px-4 lg:px-6
        bg-surface/80 backdrop-blur-xl
        border-b border-border-light
        ${className}
      `}
      role="banner"
    >
      {/* Left section */}
      <div className="flex items-center gap-4">
        {/* Mobile menu toggle */}
        <button
          type="button"
          onClick={onMenuToggle}
          className="lg:hidden p-2 -ml-2 rounded-lg text-fg-muted hover:bg-surface-hover hover:text-fg transition-colors"
          aria-label="Toggle menu"
        >
          <MenuIcon className="w-5 h-5" />
        </button>

        {leftContent}
      </div>

      {/* Right section */}
      <div className="flex items-center gap-2">
        {rightContent}

        {/* Notifications */}
        <button
          type="button"
          className="relative p-2.5 rounded-lg text-fg-muted hover:bg-surface-hover hover:text-fg transition-colors"
          aria-label={`Notifications${notifications > 0 ? ` (${notifications} unread)` : ''}`}
        >
          <BellIcon className="w-5 h-5" />
          {notifications > 0 && (
            <span
              className="absolute top-1.5 right-1.5 w-2 h-2 bg-error rounded-full"
              aria-hidden="true"
            />
          )}
        </button>

        {/* User dropdown */}
        {user && (
          <div ref={dropdownRef} className="relative">
            <button
              type="button"
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
              className={`
                flex items-center gap-3 p-1.5 pr-3
                rounded-lg
                transition-colors duration-150
                ${isDropdownOpen ? 'bg-surface-hover' : 'hover:bg-surface-hover'}
              `}
              aria-expanded={isDropdownOpen}
              aria-haspopup="menu"
            >
              {/* Avatar */}
              {user.avatarUrl ? (
                <Image
                  src={user.avatarUrl}
                  alt=""
                  width={32}
                  height={32}
                  className="w-8 h-8 rounded-full object-cover ring-2 ring-border-light"
                  unoptimized
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-brand flex items-center justify-center ring-2 ring-border-light">
                  <span className="text-white text-label-sm font-medium">
                    {user.initials ?? user.name.charAt(0).toUpperCase()}
                  </span>
                </div>
              )}

              {/* Name (hidden on mobile) */}
              <div className="hidden md:block text-left">
                <p className="text-label-sm text-fg truncate max-w-[120px]">{user.name}</p>
              </div>

              <ChevronDownIcon
                className={`w-4 h-4 text-fg-muted transition-transform duration-200 ${
                  isDropdownOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {/* Dropdown menu */}
            {isDropdownOpen && (
              <div
                className="
                  absolute right-0 mt-2 w-64
                  bg-surface-elevated rounded-xl
                  border border-border-light
                  shadow-dropdown
                  py-2
                  animate-fade-up
                "
                role="menu"
                aria-orientation="vertical"
              >
                {/* User info header */}
                <div className="px-4 py-3 border-b border-border-light">
                  <p className="text-label-md text-fg font-medium truncate">{user.name}</p>
                  <p className="text-body-sm text-fg-muted truncate">{user.email}</p>
                  <div className="mt-2">
                    <span
                      className={`
                        inline-flex px-2 py-0.5 text-label-xs rounded-md border
                        ${roleBadges[user.role].className}
                      `}
                    >
                      {roleBadges[user.role].label}
                    </span>
                  </div>
                </div>

                {/* Menu items */}
                <div className="py-1">
                  <Link
                    href="/settings/profile"
                    className="flex items-center gap-3 px-4 py-2.5 text-body-sm text-fg-muted hover:bg-surface-hover hover:text-fg transition-colors"
                    role="menuitem"
                    onClick={() => setIsDropdownOpen(false)}
                  >
                    <UserIcon className="w-4 h-4" />
                    <span>Profile</span>
                  </Link>
                  <Link
                    href="/settings"
                    className="flex items-center gap-3 px-4 py-2.5 text-body-sm text-fg-muted hover:bg-surface-hover hover:text-fg transition-colors"
                    role="menuitem"
                    onClick={() => setIsDropdownOpen(false)}
                  >
                    <SettingsIcon className="w-4 h-4" />
                    <span>Settings</span>
                  </Link>
                </div>

                {/* Logout */}
                <div className="border-t border-border-light pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setIsDropdownOpen(false)
                      onLogout?.()
                    }}
                    className="flex items-center gap-3 w-full px-4 py-2.5 text-body-sm text-error hover:bg-error-bg transition-colors"
                    role="menuitem"
                  >
                    <LogoutIcon className="w-4 h-4" />
                    <span>Sign out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  )
})

export default TopBar
