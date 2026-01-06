'use client'

/**
 * DashboardLayout Component
 *
 * Main dashboard shell with:
 * - Responsive sidebar (auto-collapses on narrow screens)
 * - Top navigation bar with user profile
 * - Breadcrumb navigation
 * - Command palette (Cmd+K)
 * - Activity feed panel
 */

import {
  useState,
  useEffect,
  useCallback,
  createContext,
  useContext,
  useRef,
  Suspense,
  type ReactNode,
} from 'react'
import dynamic from 'next/dynamic'
import { Sidebar, type NavSection } from './Sidebar'
import { TopBar, type UserInfo } from './TopBar'
import { Breadcrumbs, type BreadcrumbItem } from './Breadcrumbs'
import { ActivityFeed, type ActivityItem } from './ActivityFeed'

// Lazy load CommandPalette (only when triggered)
const CommandPalette = dynamic(
  () => import('./CommandPalette').then((mod) => ({ default: mod.CommandPalette })),
  {
    ssr: false,
  }
)

// ============================================================================
// Types
// ============================================================================

export interface DashboardLayoutProps {
  children: ReactNode
  user?: UserInfo
  navSections: NavSection[]
  breadcrumbs?: BreadcrumbItem[]
  pageTitle?: string
  pageDescription?: string
  pageActions?: ReactNode
  sidebarFooter?: ReactNode
  activities?: ActivityItem[]
  showActivityFeed?: boolean
  onLogout?: () => void
}

interface DashboardContextValue {
  isSidebarCollapsed: boolean
  isMobileMenuOpen: boolean
  isActivityFeedOpen: boolean
  isCommandPaletteOpen: boolean
  toggleSidebar: () => void
  toggleMobileMenu: () => void
  toggleActivityFeed: () => void
  openCommandPalette: () => void
  closeCommandPalette: () => void
}

// ============================================================================
// Context
// ============================================================================

const DashboardContext = createContext<DashboardContextValue | null>(null)

export function useDashboard() {
  const context = useContext(DashboardContext)
  if (!context) {
    throw new Error('useDashboard must be used within a DashboardLayout')
  }
  return context
}

// ============================================================================
// Breakpoints
// ============================================================================

const COLLAPSE_BREAKPOINT = 1280 // xl breakpoint
const MOBILE_BREAKPOINT = 1024 // lg breakpoint

// ============================================================================
// DashboardLayout Component
// ============================================================================

export function DashboardLayout({
  children,
  user,
  navSections,
  breadcrumbs = [],
  pageTitle,
  pageDescription,
  pageActions,
  sidebarFooter,
  activities = [],
  showActivityFeed = false,
  onLogout,
}: DashboardLayoutProps) {
  // State
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [isActivityFeedOpen, setIsActivityFeedOpen] = useState(false)
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false)

  // Auto-collapse sidebar on narrow screens
  useEffect(() => {
    function handleResize() {
      const width = window.innerWidth
      if (width < MOBILE_BREAKPOINT) {
        setIsMobileMenuOpen(false)
      }
      setIsSidebarCollapsed(width < COLLAPSE_BREAKPOINT && width >= MOBILE_BREAKPOINT)
    }

    handleResize()
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  // Keyboard shortcuts
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      // Cmd/Ctrl + K for command palette
      if ((event.metaKey || event.ctrlKey) && event.key === 'k') {
        event.preventDefault()
        setIsCommandPaletteOpen(true)
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [])

  // Close mobile menu on navigation (simplified - in production, use router events)
  const breadcrumbsRef = useRef(breadcrumbs)
  useEffect(() => {
    if (breadcrumbsRef.current !== breadcrumbs) {
      breadcrumbsRef.current = breadcrumbs
      // eslint-disable-next-line react-hooks/set-state-in-effect -- Menu close is intentional side effect on navigation
      setIsMobileMenuOpen(false)
    }
  }, [breadcrumbs])

  // Handlers
  const toggleSidebar = useCallback(() => {
    setIsSidebarCollapsed((prev) => !prev)
  }, [])

  const toggleMobileMenu = useCallback(() => {
    setIsMobileMenuOpen((prev) => !prev)
  }, [])

  const toggleActivityFeed = useCallback(() => {
    setIsActivityFeedOpen((prev) => !prev)
  }, [])

  const openCommandPalette = useCallback(() => {
    setIsCommandPaletteOpen(true)
  }, [])

  const closeCommandPalette = useCallback(() => {
    setIsCommandPaletteOpen(false)
  }, [])

  // Context value
  const contextValue: DashboardContextValue = {
    isSidebarCollapsed,
    isMobileMenuOpen,
    isActivityFeedOpen,
    isCommandPaletteOpen,
    toggleSidebar,
    toggleMobileMenu,
    toggleActivityFeed,
    openCommandPalette,
    closeCommandPalette,
  }

  // Calculate main content margin based on sidebar state
  const mainMarginLeft = isSidebarCollapsed
    ? 'lg:ml-[var(--sidebar-collapsed)]'
    : 'lg:ml-[var(--sidebar-width)]'

  return (
    <DashboardContext.Provider value={contextValue}>
      <div className="min-h-screen bg-surface-cream">
        {/* Sidebar */}
        <Sidebar
          isCollapsed={isSidebarCollapsed}
          isMobileOpen={isMobileMenuOpen}
          onClose={() => setIsMobileMenuOpen(false)}
          sections={navSections}
          footer={sidebarFooter}
        />

        {/* Main content area */}
        <div className={`flex flex-col min-h-screen transition-[margin] duration-300 ease-smooth ${mainMarginLeft}`}>
          {/* Top bar */}
          <TopBar
            user={user}
            onMenuToggle={toggleMobileMenu}
            onLogout={onLogout}
            notifications={activities.filter((a) => !a.read).length}
            leftContent={
              breadcrumbs.length > 0 && (
                <Breadcrumbs items={breadcrumbs} className="hidden md:flex" />
              )
            }
            rightContent={
              <div className="flex items-center gap-2">
                {/* Search trigger */}
                <button
                  type="button"
                  onClick={openCommandPalette}
                  className="
                    hidden sm:flex items-center gap-2
                    px-3 py-1.5
                    text-body-sm text-fg-muted
                    bg-surface-tertiary hover:bg-surface-hover
                    border border-border-light
                    rounded-lg
                    transition-colors duration-150
                  "
                >
                  <SearchIcon className="w-4 h-4" />
                  <span>Search</span>
                  <kbd className="ml-2 px-1.5 py-0.5 text-label-xs bg-surface rounded border border-border-light">
                    ⌘K
                  </kbd>
                </button>

                {/* Dark mode toggle */}
                <DarkModeToggle />

                {/* Activity feed toggle */}
                {showActivityFeed && (
                  <button
                    type="button"
                    onClick={toggleActivityFeed}
                    className={`
                      p-2.5 rounded-lg transition-colors
                      ${isActivityFeedOpen ? 'bg-brand-primary-subtle text-brand' : 'text-fg-muted hover:bg-surface-hover hover:text-fg'}
                    `}
                    aria-label="Toggle activity feed"
                  >
                    <ActivityIcon className="w-5 h-5" />
                  </button>
                )}
              </div>
            }
          />

          {/* Page header */}
          {(pageTitle || pageActions) && (
            <div className="px-4 lg:px-6 py-6 border-b border-border-light bg-surface">
              {/* Mobile breadcrumbs */}
              {breadcrumbs.length > 0 && (
                <Breadcrumbs items={breadcrumbs} className="md:hidden mb-4" />
              )}

              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  {pageTitle && (
                    <h1 className="text-heading-lg text-fg">{pageTitle}</h1>
                  )}
                  {pageDescription && (
                    <p className="mt-1 text-body-md text-fg-muted">{pageDescription}</p>
                  )}
                </div>
                {pageActions && <div className="flex items-center gap-3">{pageActions}</div>}
              </div>
            </div>
          )}

          {/* Main content */}
          <main className="flex-1 relative">
            <div className="p-4 lg:p-6">
              <div className="max-w-[var(--content-max-width)] mx-auto">
                {children}
              </div>
            </div>

            {/* Activity feed panel */}
            {showActivityFeed && (
              <ActivityFeed
                items={activities}
                isOpen={isActivityFeedOpen}
                onClose={() => setIsActivityFeedOpen(false)}
              />
            )}
          </main>
        </div>

        {/* Command palette */}
        {isCommandPaletteOpen && (
          <Suspense fallback={null}>
            <CommandPalette
              isOpen={isCommandPaletteOpen}
              onClose={closeCommandPalette}
            />
          </Suspense>
        )}
      </div>
    </DashboardContext.Provider>
  )
}

// ============================================================================
// Dark Mode Toggle
// ============================================================================

function DarkModeToggle() {
  const [isDark, setIsDark] = useState(false)

  useEffect(() => {
    // Check initial preference
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
    const savedTheme = localStorage.getItem('theme')
    const initialDark = savedTheme === 'dark' || (!savedTheme && prefersDark)

    // eslint-disable-next-line react-hooks/set-state-in-effect -- Initial theme sync from localStorage
    setIsDark(initialDark)
    document.documentElement.classList.toggle('dark', initialDark)
  }, [])

  const toggleTheme = () => {
    const newIsDark = !isDark
    setIsDark(newIsDark)
    document.documentElement.classList.toggle('dark', newIsDark)
    localStorage.setItem('theme', newIsDark ? 'dark' : 'light')
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="p-2.5 rounded-lg text-fg-muted hover:bg-surface-hover hover:text-fg transition-colors"
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      {isDark ? <SunIcon className="w-5 h-5" /> : <MoonIcon className="w-5 h-5" />}
    </button>
  )
}

// ============================================================================
// Icons
// ============================================================================

function SearchIcon({ className }: { className?: string }) {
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
        d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"
      />
    </svg>
  )
}

function ActivityIcon({ className }: { className?: string }) {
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
        d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z"
      />
    </svg>
  )
}

function SunIcon({ className }: { className?: string }) {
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
        d="M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.773-4.227l-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z"
      />
    </svg>
  )
}

function MoonIcon({ className }: { className?: string }) {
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
        d="M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z"
      />
    </svg>
  )
}

export default DashboardLayout
