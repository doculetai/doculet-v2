/**
 * Documents List Page (Server Component)
 *
 * Fetches initial document data on the server for faster First Contentful Paint.
 * Passes data to client component for interactivity (filtering, search, pagination).
 *
 * Performance benefits:
 * - Data fetched on server during SSR
 * - No loading spinner on initial render
 * - Better SEO (content available to crawlers)
 * - Reduced client-side JavaScript execution
 */

import { redirect } from 'next/navigation'
import { getServerUserId } from '@/lib/auth/server-helpers'
import { fetchUserDocuments } from '@/interface/api/server-actions'
import { DocumentsPageClient } from './DocumentsPageClient'

/**
 * Server Component for Documents Page
 *
 * Fetches initial data and delegates to client component for interactivity.
 */
export default async function DocumentsPage() {
  // Get authenticated user ID
  const userId = await getServerUserId()

  if (!userId) {
    redirect('/login?redirect=/student/documents')
  }

  // Fetch initial data on the server
  const initialData = await fetchUserDocuments()

  // Pass to client component for interactivity
  return <DocumentsPageClient initialData={initialData} />
}
