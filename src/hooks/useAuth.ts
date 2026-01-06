'use client'

/**
 * useAuth Hook
 *
 * Client-side authentication hook that provides current user state and role.
 * Listens to auth state changes and automatically updates.
 */

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

export type UserRole = 'student' | 'sponsor' | 'university' | 'admin' | 'partner'

export interface AuthUser {
  id: string
  email: string
  role: UserRole | null
}

export function useAuth() {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const supabase = createClient()

    // Get initial session
    supabase.auth.getUser().then(({ data: { user: authUser }, error }) => {
      if (error || !authUser) {
        setUser(null)
        setLoading(false)
        return
      }

      // Fetch profile for role
      supabase
        .from('profiles')
        .select('id, role')
        .eq('email', authUser.email ?? '')
        .single()
        .then(({ data: profile, error: profileError }) => {
          if (profileError || !profile) {
            setUser({
              id: authUser.id,
              email: authUser.email ?? '',
              role: null,
            })
            setLoading(false)
            return
          }

          setUser({
            id: profile.id ?? authUser.id,
            email: authUser.email ?? '',
            role: (profile.role as UserRole) ?? null,
          })
          setLoading(false)
        })
    })

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session?.user) {
        setUser(null)
        setLoading(false)
        return
      }

      // Re-fetch profile on auth change
      supabase
        .from('profiles')
        .select('id, role')
        .eq('email', session.user.email ?? '')
        .single()
        .then(({ data: profile, error: profileError }) => {
          if (profileError || !profile) {
            setUser({
              id: session.user.id,
              email: session.user.email ?? '',
              role: null,
            })
            return
          }

          setUser({
            id: profile.id ?? session.user.id,
            email: session.user.email ?? '',
            role: (profile.role as UserRole) ?? null,
          })
        })
    })

    return () => {
      subscription.unsubscribe()
    }
  }, [])

  return { user, loading }
}

