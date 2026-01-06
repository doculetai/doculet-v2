/**
 * Verifications Page (Server Component)
 *
 * Fetches initial verification data on the server for faster First Contentful Paint.
 * Passes data to client component for interactivity (filtering, expanding, actions).
 *
 * Performance benefits:
 * - Statistics fetched on server during SSR
 * - No loading spinner on initial render
 * - Better SEO (content available to crawlers)
 * - Reduced client-side JavaScript execution
 */

import { redirect } from 'next/navigation'
import { getServerUserId } from '@/lib/auth/server-helpers'
import { fetchUserVerifications } from '@/interface/api/server-actions'
import { VerificationsPageClient } from './VerificationsPageClient'

/**
 * Server Component for Verifications Page
 *
 * Fetches initial data and delegates to client component for interactivity.
 */
export default async function VerificationsPage() {
  // Get authenticated user ID
  const userId = await getServerUserId()

  if (!userId) {
    redirect('/login?redirect=/student/verifications')
  }

  // Fetch initial data on the server
  const initialData = await fetchUserVerifications()

  // Pass to client component for interactivity
  return <VerificationsPageClient initialData={initialData} />
}
