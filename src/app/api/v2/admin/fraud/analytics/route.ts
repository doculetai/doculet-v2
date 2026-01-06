/**
 * Fraud Analytics API Route
 *
 * GET /api/v2/admin/fraud/analytics - Get fraud analytics data
 */

import { NextRequest } from 'next/server'
import { z } from 'zod'
import {
  requireRole,
  successResponse,
  handleError,
  validateQuery,
} from '../../../_shared'
import { FraudConfigRepository } from '@/infrastructure/fraud/repositories/fraud-config-repository'
import { Result } from '@/domain/shared/types'

// Query schema for analytics
const analyticsQuerySchema = z.object({
  range: z.enum(['7d', '30d', '90d']).default('30d'),
})

/**
 * GET /api/v2/admin/fraud/analytics
 *
 * Get comprehensive fraud analytics data including:
 * - Rules triggered per day
 * - Detection rates by rule
 * - Score distribution
 * - Recent high-risk detections
 * - Summary statistics
 *
 * Admin only.
 */
export async function GET(req: NextRequest) {
  try {
    await requireRole(req, 'admin')
    const params = validateQuery(analyticsQuerySchema, req.nextUrl.searchParams)

    // Calculate date range
    const endDate = new Date()
    const startDate = new Date()
    switch (params.range) {
      case '7d':
        startDate.setDate(startDate.getDate() - 7)
        break
      case '30d':
        startDate.setDate(startDate.getDate() - 30)
        break
      case '90d':
        startDate.setDate(startDate.getDate() - 90)
        break
    }

    const repository = new FraudConfigRepository()

    // Fetch all analytics data in parallel
    const [
      rulesTriggeredResult,
      detectionRatesResult,
      scoreDistributionResult,
      recentHighRiskResult,
    ] = await Promise.all([
      repository.getRulesTriggeredPerDay(startDate, endDate),
      repository.getDetectionRateByRule(),
      repository.getScoreDistribution(startDate, endDate),
      repository.getRecentHighRiskDetections(10),
    ])

    // Extract data or use defaults
    const rulesTriggeredPerDay = Result.isOk(rulesTriggeredResult)
      ? rulesTriggeredResult.value
      : []

    const detectionRates = Result.isOk(detectionRatesResult)
      ? detectionRatesResult.value
      : []

    const scoreDistribution = Result.isOk(scoreDistributionResult)
      ? scoreDistributionResult.value
      : getDefaultScoreDistribution()

    const recentHighRisk = Result.isOk(recentHighRiskResult)
      ? recentHighRiskResult.value.map((item) => ({
          ...item,
          createdAt: item.createdAt.toISOString(),
        }))
      : []

    // Calculate summary statistics
    const totalDetections = rulesTriggeredPerDay.reduce((sum, r) => sum + r.count, 0)
    const totalHighRisk = recentHighRisk.length

    // Calculate average score from distribution
    let avgScore = 0
    let totalScoreCount = 0
    for (const bucket of scoreDistribution) {
      const midpoint = getBucketMidpoint(bucket.bucket)
      avgScore += midpoint * bucket.count
      totalScoreCount += bucket.count
    }
    avgScore = totalScoreCount > 0 ? avgScore / totalScoreCount : 0

    // Calculate overall true positive rate
    let totalTP = 0
    let totalReviewed = 0
    for (const rate of detectionRates) {
      const reviewed = rate.totalTriggers * (rate.truePositiveRate + rate.falsePositiveRate) / 100
      totalTP += rate.totalTriggers * rate.truePositiveRate / 100
      totalReviewed += reviewed
    }
    const truePositiveRate = totalReviewed > 0 ? (totalTP / totalReviewed) * 100 : 0

    const analyticsData = {
      rulesTriggeredPerDay,
      detectionRates,
      scoreDistribution,
      recentHighRisk,
      summary: {
        totalDetections,
        totalHighRisk,
        avgScore,
        truePositiveRate,
      },
    }

    return successResponse(analyticsData)
  } catch (error) {
    return handleError(error)
  }
}

/**
 * Get default score distribution when no data available
 */
function getDefaultScoreDistribution() {
  return [
    { bucket: '0-20', count: 0, percentage: 0 },
    { bucket: '21-40', count: 0, percentage: 0 },
    { bucket: '41-60', count: 0, percentage: 0 },
    { bucket: '61-80', count: 0, percentage: 0 },
    { bucket: '81-100', count: 0, percentage: 0 },
  ]
}

/**
 * Get midpoint of a score bucket for average calculation
 */
function getBucketMidpoint(bucket: string): number {
  switch (bucket) {
    case '0-20':
      return 10
    case '21-40':
      return 30.5
    case '41-60':
      return 50.5
    case '61-80':
      return 70.5
    case '81-100':
      return 90.5
    default:
      return 50
  }
}
