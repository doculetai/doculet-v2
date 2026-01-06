/**
 * Admin Dashboard Types
 */

import type { UserStatisticsDTO } from '@/application/user/dto'
import type { SystemDocumentStatisticsDTO } from '@/application/document/queries'
import type { SystemVerificationStatisticsDTO } from '@/application/verification/queries'
import type { PaymentStatsDTO } from '@/application/payment/queries'

/**
 * Platform stats for the admin dashboard
 */
export interface PlatformStats {
  totalUsers: number
  totalDocuments: number
  totalVerifications: number
  totalRevenue: string
  trends: {
    users: { value: number; type: 'increase' | 'decrease' }
    documents: { value: number; type: 'increase' | 'decrease' }
    verifications: { value: number; type: 'increase' | 'decrease' }
    revenue: { value: number; type: 'increase' | 'decrease' }
  }
}

/**
 * System health status
 */
export interface SystemHealth {
  apiStatus: 'operational' | 'degraded' | 'down'
  databaseStatus: 'operational' | 'degraded' | 'down'
  verificationService: 'operational' | 'degraded' | 'down'
  paymentGateway: 'operational' | 'degraded' | 'down'
  lastChecked: Date
}

/**
 * Recent activity item
 */
export interface RecentActivity {
  id: string
  type: 'user' | 'document' | 'verification' | 'transaction' | 'security'
  title: string
  description: string
  timestamp: Date
  status?: 'success' | 'warning' | 'error'
}

/**
 * Today's summary stats
 */
export interface TodaySummary {
  newUsers: number
  verificationsCompleted: number
  revenueCollected: string
  pendingReviews: number
}

/**
 * Initial data passed from server to client component
 */
export interface AdminDashboardInitialData {
  platformStats?: PlatformStats
  systemHealth?: SystemHealth
  recentActivity?: RecentActivity[]
  todaySummary?: TodaySummary
  userStats?: UserStatisticsDTO
  documentStats?: SystemDocumentStatisticsDTO
  verificationStats?: SystemVerificationStatisticsDTO
  paymentStats?: PaymentStatsDTO
}
