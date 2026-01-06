/**
 * Student Dashboard Page (Server Component)
 *
 * Fetches initial data on the server and passes it to the client component
 * for faster First Contentful Paint and better SEO.
 */

import { getServerUserId } from '@/lib/auth/server-helpers'
import { getMediator } from '@/application/mediator-instance'
import { GetUserDocumentsQuery } from '@/application/document/queries'
import { GetWalletBalanceQuery, GetRecentTransactionsQuery } from '@/application/payment/queries'
import { GetSponsorSponsorshipsQuery } from '@/application/sponsorship/queries'
import { Result } from '@/domain/shared/types'
import { StudentDashboardClient, type StudentDashboardInitialData } from './StudentDashboardClient'
import { redirect } from 'next/navigation'

/**
 * Fetch dashboard data in parallel on the server
 */
async function fetchDashboardData(userId: string): Promise<StudentDashboardInitialData> {
  const mediator = await getMediator()

  // Fetch all data in parallel
  const [documentsResult, walletResult, sponsorsResult, transactionsResult] = await Promise.all([
    mediator.query(new GetUserDocumentsQuery(userId, { page: 1, limit: 4 })),
    mediator.query(new GetWalletBalanceQuery(userId)),
    mediator.query(new GetSponsorSponsorshipsQuery(userId, undefined, undefined, 1, 10)),
    mediator.query(new GetRecentTransactionsQuery(userId, 5)),
  ])

  // Build initial data object
  const initialData: StudentDashboardInitialData = {}

  if (Result.isOk(documentsResult)) {
    const data = documentsResult.value as { items: Array<{ id: string; fileName: string; type: string; status: string; createdAt: string; updatedAt: string; metadata?: { extractedFields?: { issuer?: string } }; verificationId?: string }>; total: number; hasMore: boolean }
    initialData.documents = {
      items: data.items.map((doc) => ({
        id: doc.id,
        fileName: doc.fileName,
        type: doc.type,
        status: doc.status,
        createdAt: doc.createdAt,
        updatedAt: doc.updatedAt,
        metadata: doc.metadata,
        verificationId: doc.verificationId,
      })),
      total: data.total,
      hasMore: data.hasMore,
    }
  }

  if (Result.isOk(walletResult)) {
    const data = walletResult.value as { available: { credits: number }; reserved: { credits: number }; total: { credits: number } }
    initialData.wallet = {
      available: data.available.credits,
      reserved: data.reserved.credits,
      total: data.total.credits,
    }
  }

  if (Result.isOk(sponsorsResult)) {
    const data = sponsorsResult.value as { sponsorships: Array<{ id: string; sponsorName: string; sponsorType: string; creditsRemaining?: number; creditLimit?: number; status: string }>; total: number }
    initialData.sponsors = {
      items: data.sponsorships.map((sponsorship: { id: string; sponsorName: string; sponsorType: string; creditsRemaining?: number; creditLimit?: number; status: string }) => ({
        id: sponsorship.id,
        sponsor: {
          name: sponsorship.sponsorName,
          organization: sponsorship.sponsorType === 'organization',
        },
        creditsRemaining: sponsorship.creditsRemaining ?? 0,
        creditLimit: sponsorship.creditLimit ?? 0,
        status: sponsorship.status,
      })),
      total: data.total,
    }
  }

  if (Result.isOk(transactionsResult)) {
    const transactions = transactionsResult.value as Array<{ id: string; transactionType: string; amountKobo: number; description?: string; createdAt: string }>
    initialData.transactions = {
      items: transactions.map((tx: { id: string; transactionType: string; amountKobo: number; description?: string; createdAt: string }) => ({
        id: tx.id,
        type: tx.transactionType,
        amount: tx.amountKobo / 100, // Convert kobo to credits
        description: tx.description,
        createdAt: tx.createdAt,
      })),
      total: transactions.length,
    }
  }

  return initialData
}

/**
 * Student Dashboard Page
 * 
 * Server component that fetches initial data and passes it to client component
 */
export default async function StudentDashboardPage() {
  // Get authenticated user ID
  const userId = await getServerUserId()

  if (!userId) {
    redirect('/login?redirect=/student')
  }

  // Fetch initial data on the server
  const initialData = await fetchDashboardData(userId)

  // Pass to client component
  return <StudentDashboardClient initialData={initialData} />
}
