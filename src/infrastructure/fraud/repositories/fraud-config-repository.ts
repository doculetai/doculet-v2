/**
 * Fraud Config Repository
 *
 * Repository for managing fraud detection rule configurations
 * and related fraud detection data.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError, NotFoundError } from '@/domain/shared/errors'
import { createAdminClient } from '@/infrastructure/persistence/supabase/client'

// Type definitions for tables not yet in generated Supabase types
interface FraudRuleConfigRow {
  rule_name: string
  enabled: boolean
  weight: string
  thresholds: Record<string, unknown> | null
  description: string | null
  category: string | null
  updated_at: string
  updated_by: string | null
}

interface UserFraudHistoryRow {
  user_id: string
  previous_flags: number
  last_flag_date: string | null
  total_detections: number
  blocked_count: number
  cleared_count: number
  risk_multiplier: string
}

interface FraudAnalyticsDailyRow {
  date: string
  rule_name: string
  trigger_count: number
  avg_score: string | null
  true_positives: number
  false_positives: number
  total_detections: number
}

interface FraudDetectionResultRow {
  id: string
  user_id: string
  total_score: string
  risk_level: string
  created_at: string
  requires_review: boolean
}

interface VelocityCheckResponse {
  hourly_count: number
  daily_count: number
  hourly_exceeded: boolean
  daily_exceeded: boolean
  velocity_score: number
}

interface DuplicateCheckResponse {
  exact_matches: number
  similar_matches: number
  cross_user_matches: number
  duplicate_detected: boolean
  duplicate_score: number
}

/**
 * Fraud rule configuration DTO
 */
export interface FraudRuleConfigDTO {
  ruleName: string
  enabled: boolean
  weight: number
  thresholds: Record<string, unknown>
  description?: string
  category?: string
  updatedAt: Date
  updatedBy?: string
}

/**
 * Update rule config input
 */
export interface UpdateRuleConfigInput {
  enabled?: boolean
  weight?: number
  thresholds?: Record<string, unknown>
}

/**
 * Velocity check result
 */
export interface VelocityCheckResult {
  hourlyCount: number
  dailyCount: number
  hourlyExceeded: boolean
  dailyExceeded: boolean
  velocityScore: number
}

/**
 * Duplicate check result
 */
export interface DuplicateCheckResult {
  exactMatches: number
  similarMatches: number
  crossUserMatches: number
  duplicateDetected: boolean
  duplicateScore: number
}

/**
 * User fraud history
 */
export interface UserFraudHistory {
  userId: string
  previousFlags: number
  lastFlagDate?: Date
  totalDetections: number
  blockedCount: number
  clearedCount: number
  riskMultiplier: number
}

/**
 * Fraud analytics entry
 */
export interface FraudAnalyticsEntry {
  date: Date
  ruleName: string
  triggerCount: number
  avgScore: number
  truePositives: number
  falsePositives: number
  totalDetections: number
}

/**
 * Score distribution bucket
 */
export interface ScoreDistributionBucket {
  bucket: string
  count: number
  percentage: number
}

/**
 * Fraud Config Repository Implementation
 */
export class FraudConfigRepository {
  /**
   * Get all rule configurations
   */
  async getAllRuleConfigs(): Promise<Result<FraudRuleConfigDTO[], ValidationError>> {
    try {
      const client = createAdminClient()
      const { data, error } = await client
        .from('fraud_rule_configs' as never)
        .select('*')
        .order('rule_name')

      if (error) {
        console.error('Error fetching fraud rule configs:', error)
        return Result.fail(new ValidationError('Failed to fetch rule configurations', 'database'))
      }

      const rows = (data ?? []) as unknown as FraudRuleConfigRow[]
      const configs: FraudRuleConfigDTO[] = rows.map((row) => ({
        ruleName: row.rule_name,
        enabled: row.enabled,
        weight: parseFloat(row.weight),
        thresholds: row.thresholds ?? {},
        description: row.description ?? undefined,
        category: row.category ?? undefined,
        updatedAt: new Date(row.updated_at),
        updatedBy: row.updated_by ?? undefined,
      }))

      return Result.ok(configs)
    } catch (error) {
      console.error('Exception fetching fraud rule configs:', error)
      return Result.fail(new ValidationError('Failed to fetch rule configurations', 'database'))
    }
  }

  /**
   * Get a single rule configuration
   */
  async getRuleConfig(ruleName: string): Promise<Result<FraudRuleConfigDTO, NotFoundError>> {
    try {
      const client = createAdminClient()
      const { data, error } = await client
        .from('fraud_rule_configs' as never)
        .select('*')
        .eq('rule_name', ruleName)
        .single()

      if (error || !data) {
        return Result.fail(new NotFoundError(`Rule config not found: ${ruleName}`))
      }

      const row = data as unknown as FraudRuleConfigRow
      return Result.ok({
        ruleName: row.rule_name,
        enabled: row.enabled,
        weight: parseFloat(row.weight),
        thresholds: row.thresholds ?? {},
        description: row.description ?? undefined,
        category: row.category ?? undefined,
        updatedAt: new Date(row.updated_at),
        updatedBy: row.updated_by ?? undefined,
      })
    } catch (error) {
      console.error('Exception fetching rule config:', error)
      return Result.fail(new NotFoundError(`Rule config not found: ${ruleName}`))
    }
  }

  /**
   * Update a rule configuration
   */
  async updateRuleConfig(
    ruleName: string,
    input: UpdateRuleConfigInput,
    updatedBy: string
  ): Promise<Result<FraudRuleConfigDTO, ValidationError>> {
    try {
      const client = createAdminClient()

      const updateData: Record<string, unknown> = {
        updated_by: updatedBy,
        updated_at: new Date().toISOString(),
      }

      if (input.enabled !== undefined) {
        updateData.enabled = input.enabled
      }

      if (input.weight !== undefined) {
        if (input.weight < 0.1 || input.weight > 3.0) {
          return Result.fail(new ValidationError('Weight must be between 0.1 and 3.0', 'weight'))
        }
        updateData.weight = input.weight
      }

      if (input.thresholds !== undefined) {
        updateData.thresholds = input.thresholds
      }

      const { data, error } = await client
        .from('fraud_rule_configs' as never)
        .update(updateData as never)
        .eq('rule_name', ruleName)
        .select()
        .single()

      if (error || !data) {
        console.error('Error updating rule config:', error)
        return Result.fail(new ValidationError('Failed to update rule configuration', 'database'))
      }

      const row = data as unknown as FraudRuleConfigRow
      return Result.ok({
        ruleName: row.rule_name,
        enabled: row.enabled,
        weight: parseFloat(row.weight),
        thresholds: row.thresholds ?? {},
        description: row.description ?? undefined,
        category: row.category ?? undefined,
        updatedAt: new Date(row.updated_at),
        updatedBy: row.updated_by ?? undefined,
      })
    } catch (error) {
      console.error('Exception updating rule config:', error)
      return Result.fail(new ValidationError('Failed to update rule configuration', 'database'))
    }
  }

  /**
   * Enable/disable a rule
   */
  async setRuleEnabled(
    ruleName: string,
    enabled: boolean,
    updatedBy: string
  ): Promise<Result<FraudRuleConfigDTO, ValidationError>> {
    return this.updateRuleConfig(ruleName, { enabled }, updatedBy)
  }

  /**
   * Check velocity limits for a user
   */
  async checkVelocityLimit(
    userId: string,
    actionType: string,
    maxPerHour: number,
    maxPerDay: number
  ): Promise<Result<VelocityCheckResult, ValidationError>> {
    try {
      const client = createAdminClient()

      // Call the database function
      const { data, error } = await client.rpc('check_velocity_limit' as never, {
        p_user_id: userId,
        p_action_type: actionType,
        p_max_per_hour: maxPerHour,
        p_max_per_day: maxPerDay,
      } as never)

      if (error) {
        console.error('Error checking velocity:', error)
        // Return default values if function fails
        return Result.ok({
          hourlyCount: 0,
          dailyCount: 0,
          hourlyExceeded: false,
          dailyExceeded: false,
          velocityScore: 0,
        })
      }

      const response = data as unknown as VelocityCheckResponse
      return Result.ok({
        hourlyCount: response?.hourly_count ?? 0,
        dailyCount: response?.daily_count ?? 0,
        hourlyExceeded: response?.hourly_exceeded ?? false,
        dailyExceeded: response?.daily_exceeded ?? false,
        velocityScore: response?.velocity_score ?? 0,
      })
    } catch (error) {
      console.error('Exception checking velocity:', error)
      return Result.ok({
        hourlyCount: 0,
        dailyCount: 0,
        hourlyExceeded: false,
        dailyExceeded: false,
        velocityScore: 0,
      })
    }
  }

  /**
   * Find similar documents by hash
   */
  async findSimilarDocuments(
    exactHash: string,
    perceptualHash: string,
    userId: string
  ): Promise<Result<DuplicateCheckResult, ValidationError>> {
    try {
      const client = createAdminClient()

      // Call the database function
      const { data, error } = await client.rpc('find_similar_documents' as never, {
        p_exact_hash: exactHash,
        p_perceptual_hash: perceptualHash,
        p_user_id: userId,
      } as never)

      if (error) {
        console.error('Error finding similar documents:', error)
        return Result.ok({
          exactMatches: 0,
          similarMatches: 0,
          crossUserMatches: 0,
          duplicateDetected: false,
          duplicateScore: 0,
        })
      }

      const response = data as unknown as DuplicateCheckResponse
      return Result.ok({
        exactMatches: response?.exact_matches ?? 0,
        similarMatches: response?.similar_matches ?? 0,
        crossUserMatches: response?.cross_user_matches ?? 0,
        duplicateDetected: response?.duplicate_detected ?? false,
        duplicateScore: response?.duplicate_score ?? 0,
      })
    } catch (error) {
      console.error('Exception finding similar documents:', error)
      return Result.ok({
        exactMatches: 0,
        similarMatches: 0,
        crossUserMatches: 0,
        duplicateDetected: false,
        duplicateScore: 0,
      })
    }
  }

  /**
   * Get user fraud history
   */
  async getUserFraudHistory(userId: string): Promise<Result<UserFraudHistory | null, ValidationError>> {
    try {
      const client = createAdminClient()
      const { data, error } = await client
        .from('user_fraud_history' as never)
        .select('*')
        .eq('user_id', userId)
        .single()

      if (error || !data) {
        // No history yet is not an error
        return Result.ok(null)
      }

      const row = data as unknown as UserFraudHistoryRow
      return Result.ok({
        userId: row.user_id,
        previousFlags: row.previous_flags ?? 0,
        lastFlagDate: row.last_flag_date ? new Date(row.last_flag_date) : undefined,
        totalDetections: row.total_detections ?? 0,
        blockedCount: row.blocked_count ?? 0,
        clearedCount: row.cleared_count ?? 0,
        riskMultiplier: parseFloat(row.risk_multiplier ?? '1.0'),
      })
    } catch (error) {
      console.error('Exception fetching user fraud history:', error)
      return Result.ok(null)
    }
  }

  /**
   * Update user fraud history after a detection
   */
  async updateUserFraudHistory(
    userId: string,
    flagged: boolean,
    decision?: 'cleared' | 'blocked'
  ): Promise<Result<void, ValidationError>> {
    try {
      const client = createAdminClient()

      // Upsert user fraud history
      const { error } = await client.rpc('upsert_user_fraud_history' as never, {
        p_user_id: userId,
        p_flagged: flagged,
        p_decision: decision,
      } as never)

      if (error) {
        // Fallback to manual upsert if RPC doesn't exist
        const existingResult = await this.getUserFraudHistory(userId)
        const existing = Result.isOk(existingResult) ? existingResult.value : null

        if (existing) {
          await client
            .from('user_fraud_history' as never)
            .update({
              previous_flags: flagged ? existing.previousFlags + 1 : existing.previousFlags,
              last_flag_date: flagged ? new Date().toISOString() : existing.lastFlagDate?.toISOString(),
              total_detections: existing.totalDetections + 1,
              blocked_count: decision === 'blocked' ? existing.blockedCount + 1 : existing.blockedCount,
              cleared_count: decision === 'cleared' ? existing.clearedCount + 1 : existing.clearedCount,
              risk_multiplier: this.calculateNewRiskMultiplier(existing, flagged, decision),
              updated_at: new Date().toISOString(),
            } as never)
            .eq('user_id', userId)
        } else {
          await client.from('user_fraud_history' as never).insert({
            user_id: userId,
            previous_flags: flagged ? 1 : 0,
            last_flag_date: flagged ? new Date().toISOString() : null,
            total_detections: 1,
            blocked_count: decision === 'blocked' ? 1 : 0,
            cleared_count: decision === 'cleared' ? 1 : 0,
            risk_multiplier: 1.0,
          } as never)
        }
      }

      return Result.ok(undefined)
    } catch (error) {
      console.error('Exception updating user fraud history:', error)
      return Result.fail(new ValidationError('Failed to update user fraud history', 'database'))
    }
  }

  /**
   * Calculate new risk multiplier based on history
   */
  private calculateNewRiskMultiplier(
    existing: UserFraudHistory,
    flagged: boolean,
    decision?: 'cleared' | 'blocked'
  ): number {
    let multiplier = existing.riskMultiplier

    if (decision === 'blocked') {
      // Increase multiplier for confirmed fraud
      multiplier = Math.min(3.0, multiplier + 0.2)
    } else if (decision === 'cleared') {
      // Decrease multiplier for false positive
      multiplier = Math.max(0.5, multiplier - 0.1)
    } else if (flagged) {
      // Slight increase for flag without decision yet
      multiplier = Math.min(3.0, multiplier + 0.05)
    }

    return multiplier
  }

  /**
   * Log velocity event
   */
  async logVelocityEvent(
    userId: string,
    actionType: string,
    documentType?: string,
    ipAddress?: string,
    userAgent?: string,
    metadata?: Record<string, unknown>
  ): Promise<Result<void, ValidationError>> {
    try {
      const client = createAdminClient()

      const { error } = await client.from('velocity_logs' as never).insert({
        user_id: userId,
        action_type: actionType,
        document_type: documentType,
        ip_address: ipAddress,
        user_agent: userAgent,
        metadata: metadata ?? {},
      } as never)

      if (error) {
        console.error('Error logging velocity event:', error)
        return Result.fail(new ValidationError('Failed to log velocity event', 'database'))
      }

      return Result.ok(undefined)
    } catch (error) {
      console.error('Exception logging velocity event:', error)
      return Result.fail(new ValidationError('Failed to log velocity event', 'database'))
    }
  }

  /**
   * Store document hash for duplicate detection
   */
  async storeDocumentHash(
    documentId: string,
    userId: string,
    exactHash: string,
    perceptualHash?: string,
    documentType?: string
  ): Promise<Result<void, ValidationError>> {
    try {
      const client = createAdminClient()

      const { error } = await client.from('document_hashes' as never).insert({
        document_id: documentId,
        user_id: userId,
        exact_hash: exactHash,
        perceptual_hash: perceptualHash,
        document_type: documentType,
      } as never)

      if (error) {
        // Duplicate hash is expected sometimes
        if (error.code === '23505') {
          console.warn('Duplicate document hash detected:', exactHash)
          return Result.ok(undefined)
        }
        console.error('Error storing document hash:', error)
        return Result.fail(new ValidationError('Failed to store document hash', 'database'))
      }

      return Result.ok(undefined)
    } catch (error) {
      console.error('Exception storing document hash:', error)
      return Result.fail(new ValidationError('Failed to store document hash', 'database'))
    }
  }

  /**
   * Get fraud analytics for date range
   */
  async getAnalytics(
    startDate: Date,
    endDate: Date
  ): Promise<Result<FraudAnalyticsEntry[], ValidationError>> {
    try {
      const client = createAdminClient()

      const { data, error } = await client
        .from('fraud_analytics_daily' as never)
        .select('*')
        .gte('date', startDate.toISOString().split('T')[0])
        .lte('date', endDate.toISOString().split('T')[0])
        .order('date', { ascending: false })

      if (error) {
        console.error('Error fetching fraud analytics:', error)
        return Result.fail(new ValidationError('Failed to fetch analytics', 'database'))
      }

      const rows = (data ?? []) as unknown as FraudAnalyticsDailyRow[]
      const analytics: FraudAnalyticsEntry[] = rows.map((row) => ({
        date: new Date(row.date),
        ruleName: row.rule_name,
        triggerCount: row.trigger_count ?? 0,
        avgScore: parseFloat(row.avg_score ?? '0'),
        truePositives: row.true_positives ?? 0,
        falsePositives: row.false_positives ?? 0,
        totalDetections: row.total_detections ?? 0,
      }))

      return Result.ok(analytics)
    } catch (error) {
      console.error('Exception fetching fraud analytics:', error)
      return Result.fail(new ValidationError('Failed to fetch analytics', 'database'))
    }
  }

  /**
   * Get recent high-risk detections
   */
  async getRecentHighRiskDetections(
    limit: number = 10
  ): Promise<Result<Array<{
    id: string
    userId: string
    totalScore: number
    riskLevel: string
    createdAt: Date
    requiresReview: boolean
  }>, ValidationError>> {
    try {
      const client = createAdminClient()

      const { data, error } = await client
        .from('fraud_detection_results' as never)
        .select('id, user_id, total_score, risk_level, created_at, requires_review')
        .in('risk_level', ['high', 'critical'])
        .order('created_at', { ascending: false })
        .limit(limit)

      if (error) {
        console.error('Error fetching high-risk detections:', error)
        return Result.fail(new ValidationError('Failed to fetch high-risk detections', 'database'))
      }

      const rows = (data ?? []) as unknown as FraudDetectionResultRow[]
      return Result.ok(
        rows.map((row) => ({
          id: row.id,
          userId: row.user_id,
          totalScore: parseFloat(row.total_score),
          riskLevel: row.risk_level,
          createdAt: new Date(row.created_at),
          requiresReview: row.requires_review,
        }))
      )
    } catch (error) {
      console.error('Exception fetching high-risk detections:', error)
      return Result.fail(new ValidationError('Failed to fetch high-risk detections', 'database'))
    }
  }

  /**
   * Get score distribution for analytics
   */
  async getScoreDistribution(
    startDate: Date,
    endDate: Date
  ): Promise<Result<ScoreDistributionBucket[], ValidationError>> {
    try {
      const client = createAdminClient()

      const { data, error } = await client
        .from('fraud_detection_results' as never)
        .select('total_score')
        .gte('created_at', startDate.toISOString())
        .lte('created_at', endDate.toISOString())

      if (error) {
        console.error('Error fetching score distribution:', error)
        return Result.fail(new ValidationError('Failed to fetch score distribution', 'database'))
      }

      // Create buckets
      const buckets = {
        '0-20': 0,
        '21-40': 0,
        '41-60': 0,
        '61-80': 0,
        '81-100': 0,
      }

      const scores = (data ?? []) as unknown as Array<{ total_score: string }>
      for (const row of scores) {
        const score = parseFloat(row.total_score ?? '0')
        if (score <= 20) buckets['0-20']++
        else if (score <= 40) buckets['21-40']++
        else if (score <= 60) buckets['41-60']++
        else if (score <= 80) buckets['61-80']++
        else buckets['81-100']++
      }

      const total = scores.length || 1
      const distribution: ScoreDistributionBucket[] = Object.entries(buckets).map(
        ([bucket, count]) => ({
          bucket,
          count,
          percentage: (count / total) * 100,
        })
      )

      return Result.ok(distribution)
    } catch (error) {
      console.error('Exception fetching score distribution:', error)
      return Result.fail(new ValidationError('Failed to fetch score distribution', 'database'))
    }
  }

  /**
   * Get rules triggered per day for analytics
   */
  async getRulesTriggeredPerDay(
    startDate: Date,
    endDate: Date
  ): Promise<Result<Array<{ date: string; ruleName: string; count: number }>, ValidationError>> {
    try {
      const client = createAdminClient()

      const { data, error } = await client
        .from('fraud_analytics_daily' as never)
        .select('date, rule_name, trigger_count')
        .gte('date', startDate.toISOString().split('T')[0])
        .lte('date', endDate.toISOString().split('T')[0])
        .order('date', { ascending: true })

      if (error) {
        console.error('Error fetching rules triggered per day:', error)
        return Result.fail(new ValidationError('Failed to fetch analytics', 'database'))
      }

      const rows = (data ?? []) as unknown as Array<{ date: string; rule_name: string; trigger_count: number }>
      return Result.ok(
        rows.map((row) => ({
          date: row.date,
          ruleName: row.rule_name,
          count: row.trigger_count ?? 0,
        }))
      )
    } catch (error) {
      console.error('Exception fetching rules triggered per day:', error)
      return Result.fail(new ValidationError('Failed to fetch analytics', 'database'))
    }
  }

  /**
   * Get detection rate by rule
   */
  async getDetectionRateByRule(): Promise<Result<Array<{
    ruleName: string
    totalTriggers: number
    truePositiveRate: number
    falsePositiveRate: number
  }>, ValidationError>> {
    try {
      const client = createAdminClient()

      // Aggregate analytics data by rule
      const { data, error } = await client
        .from('fraud_analytics_daily' as never)
        .select('rule_name, trigger_count, true_positives, false_positives')

      if (error) {
        console.error('Error fetching detection rates:', error)
        return Result.fail(new ValidationError('Failed to fetch detection rates', 'database'))
      }

      // Aggregate by rule name
      const ruleStats = new Map<string, { triggers: number; tp: number; fp: number }>()

      const rows = (data ?? []) as unknown as Array<{
        rule_name: string
        trigger_count: number
        true_positives: number
        false_positives: number
      }>
      for (const row of rows) {
        const existing = ruleStats.get(row.rule_name) ?? { triggers: 0, tp: 0, fp: 0 }
        existing.triggers += row.trigger_count ?? 0
        existing.tp += row.true_positives ?? 0
        existing.fp += row.false_positives ?? 0
        ruleStats.set(row.rule_name, existing)
      }

      const results = Array.from(ruleStats.entries()).map(([ruleName, stats]) => {
        const reviewed = stats.tp + stats.fp
        return {
          ruleName,
          totalTriggers: stats.triggers,
          truePositiveRate: reviewed > 0 ? (stats.tp / reviewed) * 100 : 0,
          falsePositiveRate: reviewed > 0 ? (stats.fp / reviewed) * 100 : 0,
        }
      })

      return Result.ok(results)
    } catch (error) {
      console.error('Exception fetching detection rates:', error)
      return Result.fail(new ValidationError('Failed to fetch detection rates', 'database'))
    }
  }
}

/**
 * Factory function to create repository instance
 */
export function createFraudConfigRepository(): FraudConfigRepository {
  return new FraudConfigRepository()
}
