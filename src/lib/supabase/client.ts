/**
 * Supabase Client-Side Client
 *
 * Provides a typed Supabase client for use in client components.
 * Uses browser cookies for authentication.
 */

import { createBrowserClient } from '@supabase/ssr'
import type { Database } from '@/lib/supabase/database.types'

/**
 * Create a Supabase client for client-side use with cookie-based auth
 */
export function createClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('Supabase environment variables are not configured')
  }

  return createBrowserClient<Database>(supabaseUrl, supabaseAnonKey)
}

