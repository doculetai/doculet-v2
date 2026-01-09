/**
 * Original Navigation Configuration
 *
 * This file contains the original, more complex navigation structures
 * for each user role, preserved for reference or fallback.
 */

import type { NavSection } from './Sidebar';
import {
  DashboardIcon, DocumentIcon, SettingsIcon, UsersIcon,
  ChartIcon, ShieldIcon, HelpIcon, ShareIcon,
} from './navigation-icons';

// Original Student Navigation
export const studentNavigationOriginal: NavSection[] = [
  // ... (Paste original studentNavigation array here)
];

// ... (and so on for sponsor, university, admin, partner)
export const partnerNavigation: NavSection[] = [
    {
    title: 'Main',
    items: [
      {
        label: 'Dashboard',
        href: '/partner',
        icon: <DashboardIcon />,
      },
      {
        label: 'Analytics',
        href: '/partner/analytics',
        icon: <ChartIcon />,
      },
    ],
  },
  {
    title: 'API',
    items: [
      {
        label: 'API Keys',
        href: '/partner/api-keys',
        icon: <DocumentIcon />, // Placeholder, needs specific icon
      },
      {
        label: 'Webhooks',
        href: '/partner/webhooks',
        icon: <ShareIcon />, // Placeholder
      },
      {
        label: 'Sandbox',
        href: '/partner/sandbox',
        icon: <ShieldIcon />, // Placeholder
      },
    ],
  },
  {
    title: 'Account',
    items: [
      {
        label: 'Team',
        href: '/partner/team',
        icon: <UsersIcon />,
      },
      {
        label: 'Settings',
        href: '/partner/settings',
        icon: <SettingsIcon />,
      },
      {
        label: 'Help',
        href: '/help',
        icon: <HelpIcon />,
      },
    ],
  },
]
