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
import { type UniversityAnalyticsDTO, type PaginatedApplicationsDTO } from '@/application/university/dto'
import { type PaginatedResult } from '@/application/shared/cqrs'
import { type PendingReviewDTO } from '@/application/verification/dto'

export default async function UniversityDashboardPage() {
  const userId = await getServerUserId()

  if (!userId) {
    redirect('/sign-in')
  }

  // Await the async getMediator call
  const mediator = await getMediator()

  // Fetch analytics data
  const analyticsResult = await mediator.query<UniversityAnalyticsDTO>(new GetUniversityAnalyticsQuery(userId))

  // Fetch applications data
  const applicationsResult = await mediator.query<PaginatedApplicationsDTO>(new GetApplicationsQuery(userId))

  // Fetch verification queue data
  const verificationQueueResult = await mediator.query<PaginatedResult<PendingReviewDTO>>(new GetVerificationQueueQuery())

  // Transform results to match expected structure
  const initialData: UniversityDashboardInitialData = {
    analytics: Result.isOk(analyticsResult)
      ? { overview: analyticsResult.value.overview }
      : undefined,
    applications: Result.isOk(applicationsResult)
      ? {
          items: applicationsResult.value.applications.map((app) => ({
            id: app.id,
            studentName: `Student ${app.studentId.slice(0, 8)}`,
            program: `Program ${app.programId.slice(0, 8)}`,
            status: app.status,
            documents: [],
            submittedAt: app.submittedAt || app.createdAt,
          })),
          total: applicationsResult.value.total,
        }
      : undefined,
    verifications: Result.isOk(verificationQueueResult)
      ? {
          items: verificationQueueResult.value.items.map((item) => ({
            id: item.verificationId,
            studentName: undefined,
            documentType: undefined,
            status: item.riskLevel,
            createdAt: item.createdAt,
          })),
          total: verificationQueueResult.value.total,
        }
      : undefined,
  }

  return (
    <UniversityDashboardClient initialData={initialData} />
  )
}