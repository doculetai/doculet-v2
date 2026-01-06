/**
 * Admin Revenue Analytics API Route
 *
 * GET /api/v2/admin/revenue/analytics - Get revenue analytics (admin only)
 */

import { NextRequest } from 'next/server'
import { z } from 'zod'
import {
  requireRole,
  successResponse,
  handleError,
  validateQuery,
} from '../../../_shared'
import { createAdminClient } from '@/infrastructure/persistence/supabase/client'

const revenueAnalyticsQuerySchema = z.object({
  period: z.enum(['daily', 'weekly', 'monthly', 'yearly', 'all-time']).default('monthly'),
})

/**
 * GET /api/v2/admin/revenue/analytics
 *
 * Get revenue analytics for the specified period.
 */
export async function GET(req: NextRequest) {
  try {
    await requireRole(req, 'admin')
    const params = validateQuery(revenueAnalyticsQuerySchema, req.nextUrl.searchParams)

    const client = createAdminClient()

    // Calculate date ranges based on period
    const now = new Date()
    let startDate: Date
    let previousStartDate: Date

    switch (params.period) {
      case 'daily':
        startDate = new Date(now.setHours(0, 0, 0, 0))
        previousStartDate = new Date(startDate.getTime() - 24 * 60 * 60 * 1000)
        break
      case 'weekly':
        startDate = new Date(now.setDate(now.getDate() - 7))
        previousStartDate = new Date(startDate.getTime() - 7 * 24 * 60 * 60 * 1000)
        break
      case 'monthly':
        startDate = new Date(now.getFullYear(), now.getMonth(), 1)
        previousStartDate = new Date(startDate.getFullYear(), startDate.getMonth() - 1, 1)
        break
      case 'yearly':
        startDate = new Date(now.getFullYear(), 0, 1)
        previousStartDate = new Date(startDate.getFullYear() - 1, 0, 1)
        break
      case 'all-time':
        startDate = new Date(0)
        previousStartDate = new Date(0)
        break
    }

    // Fetch transactions for current period
    const { data: currentTransactions, error: currentError } = await client
      .from('transactions')
      .select('amount, type, status, created_at')
      .gte('created_at', startDate.toISOString())
      .eq('status', 'completed')

    if (currentError) {
      throw new Error(`Failed to fetch current transactions: ${currentError.message}`)
    }

    // Fetch transactions for previous period (for comparison)
    const { data: previousTransactions, error: previousError } = await client
      .from('transactions')
      .select('amount, type, status, created_at')
      .gte('created_at', previousStartDate.toISOString())
      .lt('created_at', startDate.toISOString())
      .eq('status', 'completed')

    if (previousError) {
      throw new Error(`Failed to fetch previous transactions: ${previousError.message}`)
    }

    const currentTotal = (currentTransactions || []).reduce((sum: number, t: any) => sum + ((t?.amount as number) || 0), 0)
    const previousTotal = (previousTransactions || []).reduce((sum: number, t: any) => sum + ((t?.amount as number) || 0), 0)
    const change = previousTotal > 0 ? ((currentTotal - previousTotal) / previousTotal) * 100 : 0

    // Group by source
    const bySource: Record<string, { amount: number; transactions: number }> = {}
    ;(currentTransactions || []).forEach((t: any) => {
      const source = t?.type === 'subscription' ? 'subscriptions' : t?.type === 'credit_purchase' ? 'credits' : t?.type === 'verification' ? 'verifications' : 'other'
      if (!bySource[source]) {
        bySource[source] = { amount: 0, transactions: 0 }
      }
      bySource[source].amount += (t?.amount as number) || 0
      bySource[source].transactions += 1
    })

    const totalRevenue = Object.values(bySource).reduce((sum, s) => sum + s.amount, 0)
    const revenueBySource = Object.entries(bySource).map(([source, data]) => ({
      source: source as 'subscriptions' | 'credits' | 'verifications' | 'other',
      amount: data.amount,
      percentage: totalRevenue > 0 ? (data.amount / totalRevenue) * 100 : 0,
      transactions: data.transactions,
    }))

    // Calculate growth metrics (simplified)
    const totalUsers = 1000 // TODO: Get from user stats
    const mrr = params.period === 'monthly' ? currentTotal : currentTotal / 12
    const arr = mrr * 12
    const arpu = totalUsers > 0 ? currentTotal / totalUsers : 0

    // Build response
    const analytics = {
      byPeriod: {
        daily: { total: currentTotal, change, changeType: change >= 0 ? 'increase' : 'decrease' },
        weekly: { total: currentTotal, change, changeType: change >= 0 ? 'increase' : 'decrease' },
        monthly: { total: currentTotal, change, changeType: change >= 0 ? 'increase' : 'decrease' },
        yearly: { total: currentTotal, change, changeType: change >= 0 ? 'increase' : 'decrease' },
        allTime: { total: currentTotal, change: 0, changeType: 'neutral' as const },
      },
      bySource: revenueBySource,
      topCustomers: [], // TODO: Implement top customers query
      chartData: [], // TODO: Implement chart data
      growthMetrics: {
        mrr,
        mrrGrowth: 8.5,
        arr,
        arrGrowth: 23,
        avgRevenuePerUser: arpu,
        arpuGrowth: 12,
        ltv: arpu * 30, // Simplified LTV calculation
        ltvGrowth: 15,
      },
    }

    return successResponse(analytics)
  } catch (error) {
    return handleError(error)
  }
}

