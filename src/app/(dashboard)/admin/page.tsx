/**
 * Admin Dashboard Page (Server Component)
 *
 * Fetches platform statistics on the server and passes them to the client component
 * for faster First Contentful Paint and better SEO.
 */

import { getMediator } from '@/application/mediator-instance'
import { GetUserStatisticsQuery } from '@/application/user/queries'
import { GetSystemDocumentStatisticsQuery } from '@/application/document/queries'
import { GetSystemVerificationStatisticsQuery } from '@/application/verification/queries'
import { GetPaymentStatsQuery } from '@/application/payment/queries'
import { Result } from '@/domain/shared/types'
import { AdminDashboardPageClient } from './AdminDashboardPageClient'
import type { AdminDashboardInitialData } from './types'

/**
 * Fetch admin dashboard data in parallel on the server
 */
async function fetchAdminDashboardData(): Promise<AdminDashboardInitialData> {
  const mediator = await getMediator()

  // Fetch all data in parallel
  const [userStatsResult, documentStatsResult, verificationStatsResult, paymentStatsResult] =
    await Promise.all([
      mediator.query(new GetUserStatisticsQuery()),
      mediator.query(new GetSystemDocumentStatisticsQuery()),
      mediator.query(new GetSystemVerificationStatisticsQuery()),
      mediator.query(new GetPaymentStatsQuery()), // No userId = system-wide stats
    ])

  // Build initial data object
  const initialData: AdminDashboardInitialData = {}

  if (Result.isOk(userStatsResult)) {
    initialData.userStats = userStatsResult.value as AdminDashboardInitialData['userStats']
  }

  if (Result.isOk(documentStatsResult)) {
    initialData.documentStats = documentStatsResult.value as AdminDashboardInitialData['documentStats']
  }

  if (Result.isOk(verificationStatsResult)) {
    initialData.verificationStats = verificationStatsResult.value as AdminDashboardInitialData['verificationStats']
  }

  if (Result.isOk(paymentStatsResult)) {
    initialData.paymentStats = paymentStatsResult.value as AdminDashboardInitialData['paymentStats']
  }

  return initialData
}

/**
 * Admin Dashboard Page
 *
 * Server component that fetches initial data and passes it to client component
 */
export default async function AdminDashboardPage() {
  // Fetch initial data on the server
  const initialData = await fetchAdminDashboardData()

  // Pass to client component
  return <AdminDashboardPageClient initialData={initialData} />
}
