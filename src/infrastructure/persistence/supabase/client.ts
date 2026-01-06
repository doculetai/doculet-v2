/**
 * Supabase Client Factory
 *
 * Provides typed Supabase clients for infrastructure layer use.
 * Uses generated types from the database schema.
 */

import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { createClient as createSupabaseClient, SupabaseClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'
import type { Database } from '@/lib/supabase/database.types'

// Re-export the Database type for convenience
export type DatabaseSchema = Database

// Export commonly used row types from the generated types
export type ProfileRow = Database['public']['Tables']['profiles']['Row']
export type DocumentRow = Database['public']['Tables']['documents']['Row']
export type VerificationRow = Database['public']['Tables']['verifications']['Row']
export type IdentityVerificationRow = Database['public']['Tables']['identity_verifications']['Row']

// Auth devices type (if exists in schema, otherwise define inline)
export interface AuthDeviceRow {
  id: string
  user_id: string
  fingerprint: string
  user_agent: string | null
  ip_address: string | null
  last_used_at: string
  created_at: string
  updated_at: string
}

export type SupabaseServerClient = SupabaseClient<Database>
export type SupabaseAdminClient = SupabaseClient<Database>

/**
 * Create a Supabase client for server-side use with cookie-based auth
 */
export async function createClient(): Promise<SupabaseServerClient> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('Supabase environment variables are not configured')
  }

  const cookieStore = await cookies()

  return createServerClient<Database>(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet: Array<{ name: string; value: string; options: CookieOptions }>) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options))
        } catch {
          // Called from Server Component - ignore
        }
      },
    },
  })
}

let adminClient: SupabaseAdminClient | null = null

/**
 * Create a Supabase admin client with service role key
 * Bypasses Row Level Security - use with caution!
 */
export function createAdminClient(): SupabaseAdminClient {
  if (adminClient) {
    return adminClient
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error('Supabase admin environment variables not configured')
  }

  adminClient = createSupabaseClient<Database>(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })

  return adminClient
}
