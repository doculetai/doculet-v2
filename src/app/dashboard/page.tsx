/**
 * Dashboard Redirect Page
 *
 * Redirects authenticated users to their role-specific dashboard.
 * This page handles the /dashboard route and sends users to:
 * - /student (for students)
 * - /sponsor (for sponsors)
 * - /university (for university users)
 * - /admin (for administrators)
 * - /partner (for partners)
 */

// Force dynamic rendering - this page requires authentication and cannot be statically generated
export const dynamic = 'force-dynamic'

import { redirect } from 'next/navigation'
import { requireAuth, getUserRole } from '@/lib/auth/actions'

/** Role to dashboard path mapping */
const ROLE_DASHBOARD_PATHS: Record<string, string> = {
  student: '/student',
  sponsor: '/sponsor',
  university: '/university',
  admin: '/admin',
  partner: '/partner',
}

/** Default dashboard if role is not found */
const DEFAULT_DASHBOARD = '/student'

export default async function DashboardPage() {
  // Ensure user is authenticated (redirects to login if not)
  await requireAuth('/dashboard')

  // Get the user's role
  const role = await getUserRole()

  // Redirect to role-specific dashboard
  const dashboardPath = role ? ROLE_DASHBOARD_PATHS[role] ?? DEFAULT_DASHBOARD : DEFAULT_DASHBOARD

  redirect(dashboardPath)
}
