/**
 * University Dashboard Page (Server Component)
 *
 * Fetches initial data on the server and passes it to the client component
 * for faster First Contentful Paint and better SEO.
 */

import { getServerUserId } from '@/lib/auth/server-helpers'
import { UniversityDashboardClient, type UniversityDashboardInitialData } from './UniversityDashboardClient'
import { redirect } from 'next/navigation'
import { getMediator } from '@/application/mediator-instance'
import { GetUniversityAnalyticsQuery } from '@/application/university/queries/get-university-analytics'
import { GetApplicationsQuery } from '@/application/university/queries/get-applications'
import { GetVerificationQueueQuery } from '@/application/verification/queries/get-verification-queue'
import { Result } from '@/domain/shared/types'

export default async function UniversityDashboardPage() {
  const userId = await getServerUserId()

  if (!userId) {
    redirect('/sign-in')
  }

  // Await the async getMediator call
  const mediator = await getMediator()

  // Fetch analytics data
  const analyticsResult = await mediator.query(new GetUniversityAnalyticsQuery(userId))

  // Fetch applications data
  const applicationsResult = await mediator.query(new GetApplicationsQuery(userId))

  // Fetch verification queue data
  const verificationQueueResult = await mediator.query(new GetVerificationQueueQuery())

  // Type assertion for initial data, assuming successful fetches for simplicity
  // In a real application, you would handle Result<T> more robustly
  const initialData: UniversityDashboardInitialData = {
    analytics: analyticsResult.isSuccess ? analyticsResult.value : null,
    applications: applicationsResult.isSuccess ? applicationsResult.value : null,
    verificationQueue: verificationQueueResult.isSuccess ? verificationQueueResult.value : null,
  }

  return (
    <UniversityDashboardClient initialData={initialData} />
  )
}