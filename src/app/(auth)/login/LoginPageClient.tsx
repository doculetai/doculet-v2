'use client'

/**
 * Login Page Client Component
 *
 * Handles client-side redirect after successful login.
 * Since the login page is a server component, we need a client component
 * to handle the redirect logic.
 */

import { LoginForm } from '@/interface/components/auth/LoginForm'
import type { AuthActionResult } from '@/interface/components/auth/types'

interface LoginPageClientProps {
  redirectTo?: string
}

/**
 * Get the dashboard path based on user role
 */
function getDashboardPath(role?: string, defaultPath = '/dashboard'): string {
  const rolePaths: Record<string, string> = {
    student: '/student',
    sponsor: '/sponsor',
    university: '/university',
    admin: '/admin',
    partner: '/partner',
  }

  return role ? rolePaths[role] || defaultPath : defaultPath
}

export function LoginPageClient({ redirectTo = '/student' }: LoginPageClientProps) {
  const handleSuccess = (result: AuthActionResult) => {
    // The API returns: { success: true, data: { user: {...}, session: {...} } }
    // AuthActionResult has both nested (data.user) and direct (user) structures
    // Check both possible structures
    const userRole =
      result.data?.user?.role ||  // API response structure (nested)
      result.user?.role           // Direct user property

    // Determine the redirect path based on user role
    const finalPath = userRole ? getDashboardPath(userRole, redirectTo) : redirectTo

    // Use window.location for a full page reload to ensure session cookies are picked up
    // This is important because Supabase sets session cookies server-side
    // Small delay to ensure cookies are set before redirect
    setTimeout(() => {
      window.location.href = finalPath
    }, 100)
  }

  return <LoginForm redirectTo={redirectTo} onSuccess={handleSuccess} />
}
