/**
 * Layout Components
 *
 * Dashboard layout system with responsive sidebar, top bar,
 * breadcrumbs, command palette, and activity feed.
 */

// Core layout
export { DashboardLayout, useDashboard } from './DashboardLayout'
export type { DashboardLayoutProps } from './DashboardLayout'

// Navigation
export { Sidebar, useSidebar } from './Sidebar'
export type { NavItem, NavSection, SidebarProps } from './Sidebar'

export { TopBar } from './TopBar'
export type { UserInfo, TopBarProps } from './TopBar'

export { Breadcrumbs } from './Breadcrumbs'
export type { BreadcrumbItem, BreadcrumbsProps } from './Breadcrumbs'

export { MobileNav } from './MobileNav'
export type { MobileNavItem, MobileNavProps } from './MobileNav'

// Overlays
export { CommandPalette } from './CommandPalette'
export type { CommandItem, CommandPaletteProps } from './CommandPalette'

export { ActivityFeed } from './ActivityFeed'
export type { ActivityItem, ActivityFeedProps } from './ActivityFeed'

// Dashboard widgets
export { StatsGrid } from './StatsGrid'
export type { StatItem, StatsGridProps } from './StatsGrid'

// Navigation configurations
export {
  studentNavigation,
  sponsorNavigation,
  universityNavigation,
  adminNavigation,
  getNavigationForRole,
} from './navigation-config'
export type { UserRole } from './navigation-config'
