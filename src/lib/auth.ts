import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
// NextResponse removed - not currently used

export async function isAuthenticated() {
  const cookieStore = cookies()

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('Missing Supabase environment variables')
  }

  const supabase = createServerClient(
    supabaseUrl,
    supabaseAnonKey,
    {
      cookies: {
        getAll() {
          const allCookies = []
          for (const [name, value] of cookieStore.entries()) {
            allCookies.push({ name, value })
          }
          return allCookies
        },
      },
    }
  )

  const {
    data: { session },
  } = await supabase.auth.getSession()

  // Debug logging removed for production

  return session
}
