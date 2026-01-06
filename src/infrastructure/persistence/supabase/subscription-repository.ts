/**
 * Subscription Repository (Supabase Implementation)
 *
 * Implements ISubscriptionRepository using Supabase as the data store.
 */

import { Subscription, SubscriptionStatus } from '@/domain/payment/aggregates/subscription'
import { SubscriptionId } from '@/domain/payment/value-objects/subscription-id'
import { SubscriptionPlanType } from '@/domain/payment/value-objects/subscription-plan'
import type {
  ISubscriptionRepository,
  SubscriptionFilterOptions,
  SubscriptionSortOptions,
  PaginatedSubscriptions,
  SubscriptionStats,
  SubscriptionNotFoundError,
  SubscriptionPersistenceError,
} from '@/domain/payment/repositories/subscription-repository'
import {
  SubscriptionNotFoundError as NotFoundError,
  SubscriptionPersistenceError as PersistenceError,
} from '@/domain/payment/repositories/subscription-repository'
import { Result } from '@/domain/shared/types'
import { SubscriptionMapper, type SubscriptionPersistenceData } from '../mappers/subscription-mapper'
import { BaseSupabaseRepository, type IEventDispatcher } from './base-repository'
import type { SupabaseServerClient, SupabaseAdminClient } from './client'

const TABLE_NAME = 'subscriptions'

export class SubscriptionSupabaseRepository
  extends BaseSupabaseRepository<Subscription>
  implements ISubscriptionRepository
{
  constructor(
    client: SupabaseServerClient | SupabaseAdminClient,
    eventDispatcher?: IEventDispatcher
  ) {
    super(client, eventDispatcher)
  }

  async findById(id: SubscriptionId): Promise<Result<Subscription, SubscriptionNotFoundError>> {
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .eq('id', id.value)
      .single()

    if (error || !data) {
      return Result.fail(new NotFoundError(id.value))
    }

    const subscription = SubscriptionMapper.toDomain(data as unknown as SubscriptionPersistenceData)
    if (!subscription) {
      return Result.fail(new NotFoundError(id.value))
    }

    return Result.ok(subscription)
  }

  async findByUserId(userId: string): Promise<Result<Subscription, SubscriptionNotFoundError>> {
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .single()

    if (error || !data) {
      return Result.fail(new NotFoundError(`user:${userId}`))
    }

    const subscription = SubscriptionMapper.toDomain(data as unknown as SubscriptionPersistenceData)
    if (!subscription) {
      return Result.fail(new NotFoundError(`user:${userId}`))
    }

    return Result.ok(subscription)
  }

  async findActiveByUserId(userId: string): Promise<Result<Subscription, SubscriptionNotFoundError>> {
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .eq('user_id', userId)
      .in('status', ['active', 'paused'])
      .order('created_at', { ascending: false })
      .limit(1)
      .single()

    if (error || !data) {
      return Result.fail(new NotFoundError(`user:${userId}:active`))
    }

    const subscription = SubscriptionMapper.toDomain(data as unknown as SubscriptionPersistenceData)
    if (!subscription) {
      return Result.fail(new NotFoundError(`user:${userId}:active`))
    }

    return Result.ok(subscription)
  }

  async findAllByUserId(
    userId: string,
    options?: {
      sort?: SubscriptionSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedSubscriptions> {
    const page = options?.page ?? 1
    const limit = options?.limit ?? 20
    const offset = (page - 1) * limit

    let builder = this.client
      .from(TABLE_NAME)
      .select('*', { count: 'exact' })
      .eq('user_id', userId)

    if (options?.sort) {
      const column = this.mapSortField(options.sort.field)
      builder = builder.order(column, { ascending: options.sort.direction === 'asc' })
    } else {
      builder = builder.order('created_at', { ascending: false })
    }

    builder = builder.range(offset, offset + limit - 1)

    const { data, count, error } = await builder

    if (error) {
      console.error('findAllByUserId subscriptions error:', error)
      return this.emptyPaginated(page, limit)
    }

    const subscriptions = (data ?? [])
      .map((row) => SubscriptionMapper.toDomain(row as unknown as SubscriptionPersistenceData))
      .filter((s): s is Subscription => s !== null)

    return {
      subscriptions,
      total: count ?? 0,
      page,
      limit,
      hasMore: (count ?? 0) > offset + subscriptions.length,
    }
  }

  async findAll(options?: {
    filters?: SubscriptionFilterOptions
    sort?: SubscriptionSortOptions
    page?: number
    limit?: number
  }): Promise<PaginatedSubscriptions> {
    const page = options?.page ?? 1
    const limit = options?.limit ?? 20
    const offset = (page - 1) * limit

    let builder = this.client
      .from(TABLE_NAME)
      .select('*', { count: 'exact' })

    if (options?.filters) {
      builder = this.applyFilters(builder, options.filters)
    }

    if (options?.sort) {
      const column = this.mapSortField(options.sort.field)
      builder = builder.order(column, { ascending: options.sort.direction === 'asc' })
    } else {
      builder = builder.order('created_at', { ascending: false })
    }

    builder = builder.range(offset, offset + limit - 1)

    const { data, count, error } = await builder

    if (error) {
      console.error('findAll subscriptions error:', error)
      return this.emptyPaginated(page, limit)
    }

    const subscriptions = (data ?? [])
      .map((row) => SubscriptionMapper.toDomain(row as unknown as SubscriptionPersistenceData))
      .filter((s): s is Subscription => s !== null)

    return {
      subscriptions,
      total: count ?? 0,
      page,
      limit,
      hasMore: (count ?? 0) > offset + subscriptions.length,
    }
  }

  async findNeedingRenewal(limit: number = 100): Promise<Subscription[]> {
    const now = new Date()
    const renewalWindow = new Date(now.getTime() + 24 * 60 * 60 * 1000) // 1 day ahead

    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .in('status', ['active', 'paused'])
      .eq('auto_renew', true)
      .lte('current_period_end', renewalWindow.toISOString())
      .gte('current_period_end', now.toISOString())
      .order('current_period_end', { ascending: true })
      .limit(limit)

    if (error) {
      console.error('findNeedingRenewal error:', error)
      return []
    }

    return (data ?? [])
      .map((row) => SubscriptionMapper.toDomain(row as unknown as SubscriptionPersistenceData))
      .filter((s): s is Subscription => s !== null)
  }

  async findExpiringWithinDays(days: number, limit: number = 100): Promise<Subscription[]> {
    const now = new Date()
    const expirationDate = new Date(now.getTime() + days * 24 * 60 * 60 * 1000)

    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .in('status', ['active', 'paused'])
      .lte('current_period_end', expirationDate.toISOString())
      .gte('current_period_end', now.toISOString())
      .order('current_period_end', { ascending: true })
      .limit(limit)

    if (error) {
      console.error('findExpiringWithinDays error:', error)
      return []
    }

    return (data ?? [])
      .map((row) => SubscriptionMapper.toDomain(row as unknown as SubscriptionPersistenceData))
      .filter((s): s is Subscription => s !== null)
  }

  async findWithPaymentFailures(maxFailures: number = 3): Promise<Subscription[]> {
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .in('status', ['active', 'paused'])
      .gt('payment_failures', 0)
      .lt('payment_failures', maxFailures)
      .order('last_payment_failure', { ascending: true })

    if (error) {
      console.error('findWithPaymentFailures error:', error)
      return []
    }

    return (data ?? [])
      .map((row) => SubscriptionMapper.toDomain(row as unknown as SubscriptionPersistenceData))
      .filter((s): s is Subscription => s !== null)
  }

  async findShouldExpire(): Promise<Subscription[]> {
    const now = new Date()

    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .in('status', ['active', 'paused'])
      .lt('current_period_end', now.toISOString())

    if (error) {
      console.error('findShouldExpire error:', error)
      return []
    }

    return (data ?? [])
      .map((row) => SubscriptionMapper.toDomain(row as unknown as SubscriptionPersistenceData))
      .filter((s): s is Subscription => s !== null)
  }

  async exists(id: SubscriptionId): Promise<boolean> {
    const { count, error } = await this.client
      .from(TABLE_NAME)
      .select('*', { count: 'exact', head: true })
      .eq('id', id.value)

    if (error) {
      console.error('exists error:', error)
      return false
    }

    return (count ?? 0) > 0
  }

  async hasActiveSubscription(userId: string): Promise<boolean> {
    const { count, error } = await this.client
      .from(TABLE_NAME)
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .in('status', ['active', 'paused'])

    if (error) {
      console.error('hasActiveSubscription error:', error)
      return false
    }

    return (count ?? 0) > 0
  }

  async getCurrentPlanType(userId: string): Promise<SubscriptionPlanType | null> {
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('plan_type')
      .eq('user_id', userId)
      .in('status', ['active', 'paused'])
      .order('created_at', { ascending: false })
      .limit(1)
      .single()

    if (error || !data) {
      return null
    }

    return (data as { plan_type: string }).plan_type as SubscriptionPlanType
  }

  async save(subscription: Subscription): Promise<Result<void, SubscriptionPersistenceError>> {
    const insertData = SubscriptionMapper.toInsert(subscription)

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (this.client.from(TABLE_NAME) as any).insert(insertData)

    if (error) {
      console.error('save subscription error:', error)
      return Result.fail(new PersistenceError(`Failed to save: ${error.message}`))
    }

    await this.dispatchEvents(subscription)
    return Result.ok(undefined)
  }

  async update(subscription: Subscription): Promise<Result<void, SubscriptionPersistenceError>> {
    const updateData = SubscriptionMapper.toUpdate(subscription)

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error, data: updateResult } = await (this.client.from(TABLE_NAME) as any)
      .update(updateData)
      .eq('id', subscription.id.value)
      .eq('version', subscription.version - 1) // Optimistic locking - prevent lost updates
      .select()

    if (error) {
      console.error('update subscription error:', error)
      return Result.fail(new PersistenceError(`Failed to update: ${error.message}`))
    }

    // Check if update affected any rows (optimistic locking failure)
    if (!updateResult || updateResult.length === 0) {
      return Result.fail(
        new PersistenceError(
          'Subscription was modified by another operation. Please refresh and try again.'
        )
      )
    }

    await this.dispatchEvents(subscription)
    return Result.ok(undefined)
  }

  async getStats(): Promise<SubscriptionStats> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (this.client.from(TABLE_NAME) as any)
      .select('status, plan_type, billing_cycle')

    if (error) {
      console.error('getStats error:', error)
      return this.emptyStats()
    }

    interface StatsRow {
      status: SubscriptionStatus
      plan_type: SubscriptionPlanType
      billing_cycle: string
    }
    const rows: StatsRow[] = data ?? []

    const totalSubscriptions = rows.length
    const activeSubscriptions = rows.filter((r) => r.status === 'active').length
    const pausedSubscriptions = rows.filter((r) => r.status === 'paused').length
    const cancelledSubscriptions = rows.filter((r) => r.status === 'cancelled').length
    const expiredSubscriptions = rows.filter((r) => r.status === 'expired').length

    const byPlan: Record<SubscriptionPlanType, number> = {
      basic: rows.filter((r) => r.plan_type === 'basic' && r.status === 'active').length,
      pro: rows.filter((r) => r.plan_type === 'pro' && r.status === 'active').length,
      enterprise: rows.filter((r) => r.plan_type === 'enterprise' && r.status === 'active').length,
    }

    // Calculate MRR (simplified - would need price lookup in real implementation)
    const totalMRR = this.calculateMRR(rows.filter((r) => r.status === 'active'))

    // Churn rate calculation would need historical data
    const churnRate = totalSubscriptions > 0
      ? (cancelledSubscriptions / totalSubscriptions) * 100
      : 0

    return {
      totalSubscriptions,
      activeSubscriptions,
      pausedSubscriptions,
      cancelledSubscriptions,
      expiredSubscriptions,
      byPlan,
      totalMRR,
      churnRate,
    }
  }

  async getStatsByPlan(): Promise<Record<SubscriptionPlanType, {
    active: number
    cancelled: number
    expired: number
    revenue: number
  }>> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (this.client.from(TABLE_NAME) as any)
      .select('status, plan_type, billing_cycle')

    if (error) {
      console.error('getStatsByPlan error:', error)
      return {
        basic: { active: 0, cancelled: 0, expired: 0, revenue: 0 },
        pro: { active: 0, cancelled: 0, expired: 0, revenue: 0 },
        enterprise: { active: 0, cancelled: 0, expired: 0, revenue: 0 },
      }
    }

    interface StatsRow {
      status: SubscriptionStatus
      plan_type: SubscriptionPlanType
      billing_cycle: string
    }
    const rows: StatsRow[] = data ?? []

    const result: Record<SubscriptionPlanType, {
      active: number
      cancelled: number
      expired: number
      revenue: number
    }> = {
      basic: { active: 0, cancelled: 0, expired: 0, revenue: 0 },
      pro: { active: 0, cancelled: 0, expired: 0, revenue: 0 },
      enterprise: { active: 0, cancelled: 0, expired: 0, revenue: 0 },
    }

    for (const row of rows) {
      if (row.status === 'active') {
        result[row.plan_type].active++
        result[row.plan_type].revenue += this.getPlanMonthlyPrice(row.plan_type)
      } else if (row.status === 'cancelled') {
        result[row.plan_type].cancelled++
      } else if (row.status === 'expired') {
        result[row.plan_type].expired++
      }
    }

    return result
  }

  async countByStatus(): Promise<Record<SubscriptionStatus, number>> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (this.client.from(TABLE_NAME) as any)
      .select('status')

    if (error) {
      console.error('countByStatus error:', error)
      return {
        pending: 0,
        active: 0,
        paused: 0,
        cancelled: 0,
        expired: 0,
      }
    }

    const rows: { status: SubscriptionStatus }[] = data ?? []

    return {
      pending: rows.filter((r) => r.status === 'pending').length,
      active: rows.filter((r) => r.status === 'active').length,
      paused: rows.filter((r) => r.status === 'paused').length,
      cancelled: rows.filter((r) => r.status === 'cancelled').length,
      expired: rows.filter((r) => r.status === 'expired').length,
    }
  }

  async getChurnData(dateRange: { start: Date; end: Date }): Promise<{
    churned: number
    retained: number
    churnRate: number
  }> {
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('status, cancelled_at')
      .gte('created_at', dateRange.start.toISOString())
      .lte('created_at', dateRange.end.toISOString())

    if (error) {
      console.error('getChurnData error:', error)
      return { churned: 0, retained: 0, churnRate: 0 }
    }

    interface ChurnRow {
      status: SubscriptionStatus
      cancelled_at: string | null
    }
    const rows: ChurnRow[] = (data ?? []) as unknown as ChurnRow[]

    const churned = rows.filter((r) =>
      r.status === 'cancelled' &&
      r.cancelled_at &&
      new Date(r.cancelled_at) >= dateRange.start &&
      new Date(r.cancelled_at) <= dateRange.end
    ).length

    const retained = rows.filter((r) =>
      r.status === 'active' || r.status === 'paused'
    ).length

    const total = churned + retained
    const churnRate = total > 0 ? (churned / total) * 100 : 0

    return { churned, retained, churnRate }
  }

  // Private helpers
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private applyFilters(query: any, filters: SubscriptionFilterOptions): any {
    if (filters.userId) {
      query = query.eq('user_id', filters.userId)
    }
    if (filters.status) {
      if (Array.isArray(filters.status)) {
        query = query.in('status', filters.status)
      } else {
        query = query.eq('status', filters.status)
      }
    }
    if (filters.planType) {
      if (Array.isArray(filters.planType)) {
        query = query.in('plan_type', filters.planType)
      } else {
        query = query.eq('plan_type', filters.planType)
      }
    }
    if (filters.billingCycle) {
      if (Array.isArray(filters.billingCycle)) {
        query = query.in('billing_cycle', filters.billingCycle)
      } else {
        query = query.eq('billing_cycle', filters.billingCycle)
      }
    }
    if (filters.autoRenew !== undefined) {
      query = query.eq('auto_renew', filters.autoRenew)
    }
    if (filters.expiringWithinDays !== undefined) {
      const expirationDate = new Date(Date.now() + filters.expiringWithinDays * 24 * 60 * 60 * 1000)
      query = query.lte('current_period_end', expirationDate.toISOString())
    }
    if (filters.needsRenewal) {
      const renewalWindow = new Date(Date.now() + 24 * 60 * 60 * 1000)
      query = query
        .eq('auto_renew', true)
        .lte('current_period_end', renewalWindow.toISOString())
    }
    return query
  }

  private mapSortField(field: 'createdAt' | 'currentPeriodEnd' | 'planType' | 'status'): string {
    const fieldMap: Record<string, string> = {
      createdAt: 'created_at',
      currentPeriodEnd: 'current_period_end',
      planType: 'plan_type',
      status: 'status',
    }
    return fieldMap[field] || 'created_at'
  }

  private emptyPaginated(page: number, limit: number): PaginatedSubscriptions {
    return { subscriptions: [], total: 0, page, limit, hasMore: false }
  }

  private emptyStats(): SubscriptionStats {
    return {
      totalSubscriptions: 0,
      activeSubscriptions: 0,
      pausedSubscriptions: 0,
      cancelledSubscriptions: 0,
      expiredSubscriptions: 0,
      byPlan: { basic: 0, pro: 0, enterprise: 0 },
      totalMRR: 0,
      churnRate: 0,
    }
  }

  private calculateMRR(activeRows: Array<{ plan_type: SubscriptionPlanType; billing_cycle: string }>): number {
    let mrr = 0
    for (const row of activeRows) {
      mrr += this.getPlanMonthlyPrice(row.plan_type)
    }
    return mrr
  }

  private getPlanMonthlyPrice(planType: SubscriptionPlanType): number {
    // Monthly prices in kobo
    const prices: Record<SubscriptionPlanType, number> = {
      basic: 200000,      // ₦2,000
      pro: 500000,        // ₦5,000
      enterprise: 1500000, // ₦15,000
    }
    return prices[planType] ?? 0
  }

  async findByPaymentReference(paymentReference: string): Promise<Result<Subscription, SubscriptionNotFoundError>> {
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .eq('payment_reference', paymentReference)
      .order('created_at', { ascending: false })
      .limit(1)
      .single()

    if (error || !data) {
      return Result.fail(new NotFoundError(`payment_reference:${paymentReference}`))
    }

    const subscription = SubscriptionMapper.toDomain(data as unknown as SubscriptionPersistenceData)
    if (!subscription) {
      return Result.fail(new NotFoundError(`payment_reference:${paymentReference}`))
    }

    return Result.ok(subscription)
  }

  async findExpiringSoon(daysBeforeExpiry: number, limit: number = 100): Promise<Subscription[]> {
    return this.findExpiringWithinDays(daysBeforeExpiry, limit)
  }

  async findPendingRenewal(limit: number = 100): Promise<Subscription[]> {
    return this.findNeedingRenewal(limit)
  }
}
