/**
 * Sponsor Dashboard Page (Server Component)
 *
 * Fetches initial data on the server and passes it to the client component
 * for faster First Contentful Paint and better SEO.
 */

import { getServerUserId } from '@/lib/auth/server-helpers'
import { getMediator } from '@/application/mediator-instance'
import { GetSponsorSponsorshipsQuery, GetSponsorshipStatisticsQuery } from '@/application/sponsorship/queries'
import { GetWalletBalanceQuery } from '@/application/payment/queries'
import { GetRecentTransactionsQuery } from '@/application/payment/queries'
import { Result } from '@/domain/shared/types'
import { SponsorDashboardClient, type SponsorDashboardInitialData } from './SponsorDashboardClient'
import { redirect } from 'next/navigation'

/**
 * Fetch dashboard data in parallel on the server
 */
async function fetchDashboardData(userId: string): Promise<SponsorDashboardInitialData> {
  const mediator = await getMediator()

  // Fetch all data in parallel
  const [sponsorshipsResult, statisticsResult, walletResult, transactionsResult] = await Promise.all([
    mediator.query(new GetSponsorSponsorshipsQuery(userId, undefined, undefined, 1, 4)),
    mediator.query(new GetSponsorshipStatisticsQuery(userId, 'sponsor')),
    mediator.query(new GetWalletBalanceQuery(userId)),
    mediator.query(new GetRecentTransactionsQuery(userId, 5)),
  ])

  // Build initial data object
  const initialData: SponsorDashboardInitialData = {}

  if (Result.isOk(sponsorshipsResult)) {
    const data = sponsorshipsResult.value as { sponsorships: Array<{
      id: string
      studentId: string
      sponsorId: string
      status: string
      statusLabel?: string
      commitment?: { amountCents: number; currency: string; period: string; formatted?: string }
      createdAt: string
    }>
    total: number
    hasMore: boolean
    }
    initialData.sponsorships = {
      items: data.sponsorships.map((sponsorship) => ({
        id: sponsorship.id,
        studentId: sponsorship.studentId,
        sponsorId: sponsorship.sponsorId,
        status: sponsorship.status,
        statusLabel: sponsorship.statusLabel,
        creditLimit: sponsorship.commitment?.amountCents,
        creditsUsed: 0, // Will be enriched by API
        creditsRemaining: sponsorship.commitment?.amountCents ?? 0,
        commitment: sponsorship.commitment ? {
          amountCents: sponsorship.commitment.amountCents,
          currency: sponsorship.commitment.currency,
          period: sponsorship.commitment.period,
          formatted: sponsorship.commitment.formatted,
        } : undefined,
        createdAt: sponsorship.createdAt,
        // Student data will be enriched by the API
        student: undefined,
      })),
      total: data.total,
      hasMore: data.hasMore,
    }
  }

  if (Result.isOk(statisticsResult)) {
    const data = statisticsResult.value as { sponsorships: { total: number; active: number; totalCommitmentCents?: number } }
    // Map to match the hook's expected structure
    // The API returns SponsorshipStatsResponse, but the hook expects SponsorshipStatistics
    // We'll map the commitment cents to credits (1 cent = 1 credit in this context)
    const totalCommitmentCents = data.sponsorships.totalCommitmentCents ?? 0
    initialData.statistics = {
      totalSponsorships: data.sponsorships.total,
      activeSponsorships: data.sponsorships.active,
      totalCreditsUsed: totalCommitmentCents, // Using commitment as proxy for credits used
      totalCreditsAllocated: totalCommitmentCents,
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

  if (Result.isOk(transactionsResult)) {
    const transactions = transactionsResult.value as Array<{
      id: string
      transactionType: string
      amountKobo: number
      description?: string
      createdAt: string
    }>
    initialData.transactions = {
      items: transactions.map((tx) => ({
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
 * Sponsor Dashboard Page
 * 
 * Server component that fetches initial data and passes it to client component
 */
export default async function SponsorDashboardPage() {
  // Get authenticated user ID
  const userId = await getServerUserId()

  if (!userId) {
    redirect('/login?redirect=/sponsor')
  }

  // Fetch initial data on the server
  const initialData = await fetchDashboardData(userId)

  // Pass to client component
  return <SponsorDashboardClient initialData={initialData} />
}
