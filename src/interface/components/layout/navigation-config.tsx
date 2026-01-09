/**
 * Redesigned Navigation Configuration
 *
 * A simplified, task-oriented navigation structure for all user roles.
 * This aligns with the new, focused UX/UI direction.
 */

import type { NavSection } from './Sidebar';
import {
  DashboardIcon, DocumentIcon, WalletIcon, SettingsIcon, UsersIcon,
  InviteIcon, VerifyIcon, ApplicationsIcon, StudentsIcon, ProgramsIcon,
  ChartIcon, ShieldIcon, HelpIcon
} from './navigation-icons'; // Assuming icons are moved to a separate file for cleanliness

// ============================================================================
// Student Navigation (Redesigned)
// ============================================================================
export const studentNavigation: NavSection[] = [
  {
    items: [
      { label: 'Dashboard', href: '/student', icon: <DashboardIcon /> },
      { label: 'Documents', href: '/student/documents', icon: <DocumentIcon /> },
      { label: 'Wallet', href: '/student/wallet', icon: <WalletIcon /> },
    ],
  },
  {
    title: 'Account',
    items: [
      { label: 'Settings', href: '/settings', icon: <SettingsIcon /> },
      { label: 'Help & Support', href: '/help', icon: <HelpIcon /> },
    ],
  },
];

// ============================================================================
// Sponsor Navigation (Redesigned)
// ============================================================================
export const sponsorNavigation: NavSection[] = [
  {
    items: [
      { label: 'Dashboard', href: '/sponsor', icon: <DashboardIcon /> },
      { label: 'Students', href: '/sponsor/students', icon: <UsersIcon /> },
      { label: 'Invite', href: '/sponsor/invitations', icon: <InviteIcon /> },
      { label: 'Wallet', href: '/sponsor/wallet', icon: <WalletIcon /> },
    ],
  },
  {
    title: 'Account',
    items: [
      { label: 'Settings', href: '/settings', icon: <SettingsIcon /> },
      { label: 'Help & Support', href: '/help', icon: <HelpIcon /> },
    ],
  },
];

// ============================================================================
// University Navigation (Redesigned)
// ============================================================================
export const universityNavigation: NavSection[] = [
  {
    items: [
      { label: 'Dashboard', href: '/university', icon: <DashboardIcon /> },
      { label: 'Applications', href: '/university/applications', icon: <ApplicationsIcon /> },
      { label: 'Verifications', href: '/university/verify', icon: <VerifyIcon /> },
      { label: 'Students', href: '/university/students', icon: <StudentsIcon /> },
      { label: 'Programs', href: '/university/programs', icon: <ProgramsIcon /> },
    ],
  },
  {
    title: 'Account',
    items: [
      { label: 'Settings', href: '/settings', icon: <SettingsIcon /> },
      { label: 'Help & Support', href: '/help', icon: <HelpIcon /> },
    ],
  },
];

// ============================================================================
// Admin Navigation (Redesigned)
// ============================================================================
export const adminNavigation: NavSection[] = [
  {
    title: 'Management',
    items: [
      { label: 'Dashboard', href: '/admin', icon: <DashboardIcon /> },
      { label: 'Universities', href: '/admin/universities', icon: <StudentsIcon /> },
      { label: 'Users', href: '/admin/users', icon: <UsersIcon /> },
      { label: 'Verifications', href: '/admin/verifications', icon: <VerifyIcon /> },
    ],
  },
  {
    title: 'System',
    items: [
      { label: 'Analytics', href: '/admin/analytics', icon: <ChartIcon /> },
      { label: 'Security', href: '/admin/security', icon: <ShieldIcon /> },
      { label: 'Settings', href: '/admin/settings', icon: <SettingsIcon /> },
    ],
  },
];

// NOTE: Partner navigation is kept as is for now, can be refactored if needed.
export { partnerNavigation } from './navigation-config-original'; // Assuming original content is moved

// ============================================================================
// Helper to get navigation by role
// ============================================================================
export type UserRole = 'student' | 'sponsor' | 'university' | 'admin' | 'partner';

export function getNavigationForRole(role: UserRole): NavSection[] {
  switch (role) {
    case 'student': return studentNavigation;
    case 'sponsor': return sponsorNavigation;
    case 'university': return universityNavigation;
    case 'admin': return adminNavigation;
    // case 'partner': return partnerNavigation; // Would be added if partner is redesigned
    default: return studentNavigation;
  }
}