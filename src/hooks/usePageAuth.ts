'use client'

/**
 * usePageAuth Hook
 *
 * Page-level authentication hook that redirects unauthorized users.
 * Use this in client components to ensure proper authentication.
 */

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth, type UserRole } from './useAuth'

export function usePageAuth(requiredRole?: UserRole[]) {
  const { user, loading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (loading) return

    if (!user) {
      router.push('/login')
      return
    }

    if (requiredRole && user.role && !requiredRole.includes(user.role)) {
      router.push('/forbidden')
      return
    }
  }, [user, loading, requiredRole, router])

  return {
    user,
    loading,
    isAuthorized: !!user && (!requiredRole || (user.role && requiredRole.includes(user.role))),
  }
}

