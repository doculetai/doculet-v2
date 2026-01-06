'use client'

/**
 * Sidebar Component
 *
 * Collapsible navigation sidebar with role-based menu items.
 * Features smooth transitions and mobile-responsive behavior.
 */

import { forwardRef, createContext, useContext, type ReactNode } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Logo } from '@/interface/components/branding' // Client component for sidebar

// ============================================================================
// Types
// ============================================================================

export interface NavItem {
  label: string
  href: string
  icon: ReactNode
  badge?: string | number
  children?: NavItem[]
}

export interface NavSection {
  title?: string
  items: NavItem[]
}

interface SidebarContextValue {
  isCollapsed: boolean
  isMobileOpen: boolean
}

export interface SidebarProps {
  isCollapsed?: boolean
  isMobileOpen?: boolean
  onClose?: () => void
  logo?: ReactNode
  sections: NavSection[]
  footer?: ReactNode
  className?: string
}

// ============================================================================
// Context
// ============================================================================

const SidebarContext = createContext<SidebarContextValue>({
  isCollapsed: false,
  isMobileOpen: false,
})

export const useSidebar = () => useContext(SidebarContext)

// ============================================================================
// Sidebar Component
// ============================================================================

export const Sidebar = forwardRef<HTMLElement, SidebarProps>(function Sidebar(
  {
    isCollapsed = false,
    isMobileOpen = false,
    onClose,
    logo,
    sections,
    footer,
    className = '',
  },
  ref
) {
  const pathname = usePathname()

  return (
    <SidebarContext.Provider value={{ isCollapsed, isMobileOpen }}>
      {/* Mobile overlay */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        ref={ref}
        className={`
          fixed top-0 left-0 z-50 h-full
          flex flex-col
          bg-surface border-r border-border-light
          transition-all duration-300 ease-smooth
          ${isCollapsed ? 'w-[var(--sidebar-collapsed)]' : 'w-[var(--sidebar-width)]'}
          ${isMobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
          ${className}
        `}
        role="navigation"
        aria-label="Main navigation"
      >
        {/* Logo area */}
        <div
          className={`
            flex items-center h-[var(--topbar-height)]
            border-b border-border-light
            ${isCollapsed ? 'justify-center px-3' : 'px-5'}
          `}
        >
          {logo ?? (
            <Logo
              context="dashboard"
              location="sidebar"
              showText={!isCollapsed}
              className="flex items-center gap-3"
            />
          )}
        </div>

        {/* Navigation sections */}
        <nav className="flex-1 overflow-y-auto py-4 scrollbar-thin">
          {sections.map((section, sectionIndex) => (
            <div key={sectionIndex} className="mb-6">
              {/* Section title */}
              {section.title && !isCollapsed && (
                <div className="px-5 mb-2">
                  <span className="text-label-xs text-fg-muted uppercase tracking-wider">
                    {section.title}
                  </span>
                </div>
              )}

              {/* Section items */}
              <ul className="space-y-1 px-3">
                {section.items.map((item) => (
                  <NavItemComponent
                    key={item.href}
                    item={item}
                    isActive={pathname === item.href || pathname.startsWith(item.href + '/')}
                    isCollapsed={isCollapsed}
                  />
                ))}
              </ul>
            </div>
          ))}
        </nav>

        {/* Footer */}
        {footer && (
          <div
            className={`
              border-t border-border-light
              ${isCollapsed ? 'p-3' : 'p-4'}
            `}
          >
            {footer}
          </div>
        )}
      </aside>
    </SidebarContext.Provider>
  )
})

// ============================================================================
// Nav Item Component
// ============================================================================

interface NavItemComponentProps {
  item: NavItem
  isActive: boolean
  isCollapsed: boolean
}

function NavItemComponent({ item, isActive, isCollapsed }: NavItemComponentProps) {
  return (
    <li>
      <Link
        href={item.href}
        className={`
          relative flex items-center gap-3
          rounded-lg
          transition-all duration-150 ease-out
          group
          ${isCollapsed ? 'justify-center p-2.5' : 'px-3 py-2.5'}
          ${
            isActive
              ? 'bg-brand-primary-subtle text-brand'
              : 'text-fg-muted hover:bg-surface-hover hover:text-fg'
          }
        `}
        title={isCollapsed ? item.label : undefined}
      >
        {/* Active indicator */}
        {isActive && (
          <span
            className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 bg-brand rounded-r-full"
            aria-hidden="true"
          />
        )}

        {/* Icon */}
        <span
          className={`
            flex-shrink-0 w-5 h-5
            transition-colors duration-150
            ${isActive ? 'text-brand' : 'text-fg-muted group-hover:text-fg'}
          `}
        >
          {item.icon}
        </span>

        {/* Label */}
        {!isCollapsed && (
          <>
            <span className="flex-1 text-label-md truncate">{item.label}</span>

            {/* Badge */}
            {item.badge !== undefined && (
              <span
                className={`
                  px-2 py-0.5 text-label-xs rounded-full
                  ${
                    isActive
                      ? 'bg-brand text-white'
                      : 'bg-surface-tertiary text-fg-muted'
                  }
                `}
              >
                {item.badge}
              </span>
            )}
          </>
        )}
      </Link>
    </li>
  )
}

export default Sidebar
