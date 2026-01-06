'use client'

/**
 * MobileNav Component
 *
 * Bottom navigation bar for mobile devices.
 * Core actions only: Dashboard, Documents, Wallet, Notifications, Profile
 * Includes swipe-down gesture trigger for command palette.
 */

import { useEffect, useRef, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

// ============================================================================
// Types
// ============================================================================

export interface MobileNavItem {
  label: string
  href: string
  icon: ReactNode
  activeIcon?: ReactNode
  badge?: number
}

export interface MobileNavProps {
  items?: MobileNavItem[]
  onSwipeDown?: () => void
  className?: string
}

// ============================================================================
// Default Navigation Items
// ============================================================================

const defaultItems: MobileNavItem[] = [
  {
    label: 'Home',
    href: '/dashboard',
    icon: <HomeIcon filled={false} />,
    activeIcon: <HomeIcon filled={true} />,
  },
  {
    label: 'Documents',
    href: '/documents',
    icon: <DocumentIcon filled={false} />,
    activeIcon: <DocumentIcon filled={true} />,
  },
  {
    label: 'Wallet',
    href: '/wallet',
    icon: <WalletIcon filled={false} />,
    activeIcon: <WalletIcon filled={true} />,
  },
  {
    label: 'Alerts',
    href: '/notifications',
    icon: <BellIcon filled={false} />,
    activeIcon: <BellIcon filled={true} />,
  },
  {
    label: 'Profile',
    href: '/settings/profile',
    icon: <UserIcon filled={false} />,
    activeIcon: <UserIcon filled={true} />,
  },
]

// ============================================================================
// MobileNav Component
// ============================================================================

export function MobileNav({
  items = defaultItems,
  onSwipeDown,
  className = '',
}: MobileNavProps) {
  const pathname = usePathname()
  const navRef = useRef<HTMLElement>(null)
  const [touchStart, setTouchStart] = useState<number | null>(null)
  const [pullDistance, setPullDistance] = useState(0)
  const [isPulling, setIsPulling] = useState(false)

  // Swipe down gesture detection
  useEffect(() => {
    if (!onSwipeDown) return

    const handleTouchStart = (e: TouchEvent) => {
      // Only trigger if at top of page
      if (window.scrollY <= 10) {
        setTouchStart(e.touches[0]?.clientY ?? null)
        setIsPulling(true)
      }
    }

    const handleTouchMove = (e: TouchEvent) => {
      if (touchStart === null) return

      const currentY = e.touches[0]?.clientY ?? 0
      const diff = currentY - touchStart

      if (diff > 0) {
        setPullDistance(Math.min(diff, 150))
      }
    }

    const handleTouchEnd = () => {
      if (pullDistance > 80 && onSwipeDown) {
        onSwipeDown()
      }
      setTouchStart(null)
      setPullDistance(0)
      setIsPulling(false)
    }

    document.addEventListener('touchstart', handleTouchStart, { passive: true })
    document.addEventListener('touchmove', handleTouchMove, { passive: true })
    document.addEventListener('touchend', handleTouchEnd)

    return () => {
      document.removeEventListener('touchstart', handleTouchStart)
      document.removeEventListener('touchmove', handleTouchMove)
      document.removeEventListener('touchend', handleTouchEnd)
    }
  }, [touchStart, pullDistance, onSwipeDown])

  return (
    <>
      {/* Pull-to-search indicator */}
      {isPulling && pullDistance > 10 && (
        <div
          className="
            fixed top-0 left-0 right-0 z-50
            flex items-center justify-center
            bg-brand-primary-subtle
            transition-all duration-100
          "
          style={{ height: `${Math.min(pullDistance, 100)}px` }}
        >
          <div
            className={`
              flex flex-col items-center gap-1
              transition-opacity duration-150
              ${pullDistance > 50 ? 'opacity-100' : 'opacity-50'}
            `}
          >
            <SearchIcon className="w-5 h-5 text-brand" />
            <span className="text-label-xs text-brand">
              {pullDistance > 80 ? 'Release to search' : 'Pull down to search'}
            </span>
          </div>
        </div>
      )}

      {/* Bottom navigation */}
      <nav
        ref={navRef}
        className={`
          fixed bottom-0 left-0 right-0 z-40
          lg:hidden
          bg-surface/95 backdrop-blur-xl
          border-t border-border-light
          safe-area-inset-bottom
          ${className}
        `}
        role="navigation"
        aria-label="Mobile navigation"
      >
        <div className="flex items-center justify-around h-16 px-2">
          {items.map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(item.href + '/')

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`
                  relative flex flex-col items-center justify-center
                  flex-1 h-full min-w-0
                  transition-colors duration-150
                  ${isActive ? 'text-brand' : 'text-fg-muted'}
                `}
                aria-current={isActive ? 'page' : undefined}
              >
                {/* Icon */}
                <span className="relative w-6 h-6">
                  {isActive && item.activeIcon ? item.activeIcon : item.icon}

                  {/* Badge */}
                  {item.badge !== undefined && item.badge > 0 && (
                    <span
                      className="
                        absolute -top-1 -right-1
                        min-w-[18px] h-[18px]
                        flex items-center justify-center
                        px-1 text-[10px] font-medium
                        bg-error text-white rounded-full
                      "
                    >
                      {item.badge > 99 ? '99+' : item.badge}
                    </span>
                  )}
                </span>

                {/* Label */}
                <span className="mt-1 text-[10px] font-medium truncate max-w-full px-1">
                  {item.label}
                </span>

                {/* Active indicator */}
                {isActive && (
                  <span
                    className="absolute top-0 left-1/2 -translate-x-1/2 w-4 h-0.5 bg-brand rounded-full"
                    aria-hidden="true"
                  />
                )}
              </Link>
            )
          })}
        </div>
      </nav>

      {/* Spacer for fixed bottom nav */}
      <div className="lg:hidden h-16" aria-hidden="true" />
    </>
  )
}

// ============================================================================
// Icons
// ============================================================================

interface IconProps {
  filled?: boolean
  className?: string
}

function HomeIcon({ filled = false, className = 'w-6 h-6' }: IconProps) {
  if (filled) {
    return (
      <svg className={className} viewBox="0 0 24 24" fill="currentColor">
        <path d="M11.47 3.84a.75.75 0 011.06 0l8.69 8.69a.75.75 0 101.06-1.06l-8.689-8.69a2.25 2.25 0 00-3.182 0l-8.69 8.69a.75.75 0 001.061 1.06l8.69-8.69z" />
        <path d="M12 5.432l8.159 8.159c.03.03.06.058.091.086v6.198c0 1.035-.84 1.875-1.875 1.875H15a.75.75 0 01-.75-.75v-4.5a.75.75 0 00-.75-.75h-3a.75.75 0 00-.75.75V21a.75.75 0 01-.75.75H5.625a1.875 1.875 0 01-1.875-1.875v-6.198a2.29 2.29 0 00.091-.086L12 5.43z" />
      </svg>
    )
  }
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
    </svg>
  )
}

function DocumentIcon({ filled = false, className = 'w-6 h-6' }: IconProps) {
  if (filled) {
    return (
      <svg className={className} viewBox="0 0 24 24" fill="currentColor">
        <path fillRule="evenodd" d="M5.625 1.5H9a3.75 3.75 0 013.75 3.75v1.875c0 1.036.84 1.875 1.875 1.875H16.5a3.75 3.75 0 013.75 3.75v7.875c0 1.035-.84 1.875-1.875 1.875H5.625a1.875 1.875 0 01-1.875-1.875V3.375c0-1.036.84-1.875 1.875-1.875z" clipRule="evenodd" />
        <path d="M12.971 1.816A5.23 5.23 0 0114.25 5.25v1.875c0 .207.168.375.375.375H16.5a5.23 5.23 0 013.434 1.279 9.768 9.768 0 00-6.963-6.963z" />
      </svg>
    )
  }
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
    </svg>
  )
}

function WalletIcon({ filled = false, className = 'w-6 h-6' }: IconProps) {
  if (filled) {
    return (
      <svg className={className} viewBox="0 0 24 24" fill="currentColor">
        <path d="M2.273 5.625A4.483 4.483 0 015.25 4.5h13.5c1.141 0 2.183.425 2.977 1.125A3 3 0 0018.75 3H5.25a3 3 0 00-2.977 2.625zM2.273 8.625A4.483 4.483 0 015.25 7.5h13.5c1.141 0 2.183.425 2.977 1.125A3 3 0 0018.75 6H5.25a3 3 0 00-2.977 2.625zM5.25 9a3 3 0 00-3 3v6a3 3 0 003 3h13.5a3 3 0 003-3v-6a3 3 0 00-3-3H15a.75.75 0 00-.75.75 2.25 2.25 0 01-4.5 0A.75.75 0 009 9H5.25z" />
      </svg>
    )
  }
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a2.25 2.25 0 00-2.25-2.25H15a3 3 0 11-6 0H5.25A2.25 2.25 0 003 12m18 0v6a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 18v-6m18 0V9M3 12V9m18 0a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 9m18 0V6a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 6v3" />
    </svg>
  )
}

function BellIcon({ filled = false, className = 'w-6 h-6' }: IconProps) {
  if (filled) {
    return (
      <svg className={className} viewBox="0 0 24 24" fill="currentColor">
        <path fillRule="evenodd" d="M5.25 9a6.75 6.75 0 0113.5 0v.75c0 2.123.8 4.057 2.118 5.52a.75.75 0 01-.297 1.206c-1.544.57-3.16.99-4.831 1.243a3.75 3.75 0 11-7.48 0 24.585 24.585 0 01-4.831-1.244.75.75 0 01-.298-1.205A8.217 8.217 0 005.25 9.75V9zm4.502 8.9a2.25 2.25 0 104.496 0 25.057 25.057 0 01-4.496 0z" clipRule="evenodd" />
      </svg>
    )
  }
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
    </svg>
  )
}

function UserIcon({ filled = false, className = 'w-6 h-6' }: IconProps) {
  if (filled) {
    return (
      <svg className={className} viewBox="0 0 24 24" fill="currentColor">
        <path fillRule="evenodd" d="M7.5 6a4.5 4.5 0 119 0 4.5 4.5 0 01-9 0zM3.751 20.105a8.25 8.25 0 0116.498 0 .75.75 0 01-.437.695A18.683 18.683 0 0112 22.5c-2.786 0-5.433-.608-7.812-1.7a.75.75 0 01-.437-.695z" clipRule="evenodd" />
      </svg>
    )
  }
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
    </svg>
  )
}

function SearchIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
    </svg>
  )
}

export default MobileNav
