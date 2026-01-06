/**
 * Supabase Server Client
 *
 * Re-exports the infrastructure layer Supabase client for use
 * in API routes and server components.
 */

export {
  createClient,
  createAdminClient,
  type SupabaseServerClient,
  type SupabaseAdminClient,
  type DatabaseSchema,
  type ProfileRow,
  type DocumentRow,
  type VerificationRow,
  type IdentityVerificationRow,
  type AuthDeviceRow,
} from '@/infrastructure/persistence/supabase/client'
