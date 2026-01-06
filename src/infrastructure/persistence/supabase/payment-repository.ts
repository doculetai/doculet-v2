/**
 * Payment Repository (Supabase Implementation)
 *
 * Implements IPaymentRepository using Supabase as the data store.
 */

import { Result } from '@/domain/shared/types'
import { Payment } from '@/domain/payment/aggregates/payment'
import { PaymentReference } from '@/domain/payment/value-objects/payment-reference'
import type {
  IPaymentRepository,
  PaymentFilterOptions,
  PaymentSortOptions,
  PaginatedPayments,
} from '@/domain/payment/repositories/payment-repository'
import { PaymentNotFoundError, PaymentPersistenceError } from '@/domain/payment/repositories/payment-repository'
import {
  PaymentMapper,
  type PaymentPersistenceData,
} from '../mappers/payment-mapper'
import { BaseSupabaseRepository, type IEventDispatcher } from './base-repository'
import type { SupabaseServerClient, SupabaseAdminClient } from './client'

const PAYMENTS_TABLE = 'payment_transactions'

/**
 * Supabase implementation of Payment Repository
 */
export class PaymentSupabaseRepository
  extends BaseSupabaseRepository<Payment>
  implements IPaymentRepository
{
  constructor(
    client: SupabaseServerClient | SupabaseAdminClient,
    eventDispatcher?: IEventDispatcher
  ) {
    super(client, eventDispatcher)
  }

  async findByReference(
    reference: PaymentReference
  ): Promise<Result<Payment, PaymentNotFoundError>> {
    const { data, error } = await this.client
      .from(PAYMENTS_TABLE)
      .select('*')
      .eq('reference', reference.value)
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        return Result.fail(new PaymentNotFoundError(reference.value))
      }
      this.handleError(error, 'findByReference')
    }

    if (!data) {
      return Result.fail(new PaymentNotFoundError(reference.value))
    }

    const payment = PaymentMapper.toDomain(data as unknown as PaymentPersistenceData)
    if (!payment) {
      return Result.fail(new PaymentNotFoundError(reference.value))
    }

    return Result.ok(payment)
  }

  async findByProviderReference(
    providerReference: string
  ): Promise<Result<Payment, PaymentNotFoundError>> {
    const { data, error } = await this.client
      .from(PAYMENTS_TABLE)
      .select('*')
      .eq('provider_reference', providerReference)
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        return Result.fail(new PaymentNotFoundError(`Provider ref: ${providerReference}`))
      }
      this.handleError(error, 'findByProviderReference')
    }

    if (!data) {
      return Result.fail(new PaymentNotFoundError(`Provider ref: ${providerReference}`))
    }

    const payment = PaymentMapper.toDomain(data as unknown as PaymentPersistenceData)
    if (!payment) {
      return Result.fail(new PaymentNotFoundError(`Provider ref: ${providerReference}`))
    }

    return Result.ok(payment)
  }

  async findByUserId(
    userId: string,
    options?: {
      filters?: PaymentFilterOptions
      sort?: PaymentSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedPayments> {
    const page = options?.page ?? 1
    const limit = Math.min(options?.limit ?? 20, 100)
    const offset = (page - 1) * limit

    let query = this.client
      .from(PAYMENTS_TABLE)
      .select('*', { count: 'exact' })
      .eq('user_id', userId)

    // Apply filters
    if (options?.filters) {
      const filters = options.filters
      if (filters.status) {
        if (Array.isArray(filters.status)) {
          query = query.in('status', filters.status)
        } else {
          query = query.eq('status', filters.status)
        }
      }
      if (filters.email) {
        query = query.eq('email', filters.email)
      }
      if (filters.minAmountKobo !== undefined) {
        query = query.gte('amount_kobo', filters.minAmountKobo)
      }
      if (filters.maxAmountKobo !== undefined) {
        query = query.lte('amount_kobo', filters.maxAmountKobo)
      }
      if (filters.startDate) {
        query = query.gte('initiated_at', filters.startDate.toISOString())
      }
      if (filters.endDate) {
        query = query.lte('initiated_at', filters.endDate.toISOString())
      }
      if (filters.providerReference) {
        query = query.eq('provider_reference', filters.providerReference)
      }
    }

    // Apply sorting
    const sortField = options?.sort?.field ?? 'initiatedAt'
    const sortDirection = options?.sort?.direction ?? 'desc'
    const sortColumn = this.mapSortField(sortField)
    query = query.order(sortColumn, { ascending: sortDirection === 'asc' })

    // Apply pagination
    query = query.range(offset, offset + limit - 1)

    const { data, error, count } = await query

    if (error) {
      this.handleError(error, 'findByUserId')
    }

    const payments = (data || [])
      .map((row) => PaymentMapper.toDomain(row as unknown as PaymentPersistenceData))
      .filter((p): p is Payment => p !== null)

    const total = count ?? 0

    return {
      payments,
      total,
      page,
      limit,
      hasMore: offset + payments.length < total,
    }
  }

  async findAll(options?: {
    filters?: PaymentFilterOptions
    sort?: PaymentSortOptions
    page?: number
    limit?: number
  }): Promise<PaginatedPayments> {
    const page = options?.page ?? 1
    const limit = Math.min(options?.limit ?? 20, 100)
    const offset = (page - 1) * limit

    let query = this.client
      .from(PAYMENTS_TABLE)
      .select('*', { count: 'exact' })

    // Apply filters
    if (options?.filters) {
      const filters = options.filters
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
      if (filters.email) {
        query = query.eq('email', filters.email)
      }
      if (filters.minAmountKobo !== undefined) {
        query = query.gte('amount_kobo', filters.minAmountKobo)
      }
      if (filters.maxAmountKobo !== undefined) {
        query = query.lte('amount_kobo', filters.maxAmountKobo)
      }
      if (filters.startDate) {
        query = query.gte('initiated_at', filters.startDate.toISOString())
      }
      if (filters.endDate) {
        query = query.lte('initiated_at', filters.endDate.toISOString())
      }
      if (filters.providerReference) {
        query = query.eq('provider_reference', filters.providerReference)
      }
    }

    // Apply sorting
    const sortField = options?.sort?.field ?? 'initiatedAt'
    const sortDirection = options?.sort?.direction ?? 'desc'
    const sortColumn = this.mapSortField(sortField)
    query = query.order(sortColumn, { ascending: sortDirection === 'asc' })

    // Apply pagination
    query = query.range(offset, offset + limit - 1)

    const { data, error, count } = await query

    if (error) {
      this.handleError(error, 'findAll')
    }

    const payments = (data || [])
      .map((row) => PaymentMapper.toDomain(row as unknown as PaymentPersistenceData))
      .filter((p): p is Payment => p !== null)

    const total = count ?? 0

    return {
      payments,
      total,
      page,
      limit,
      hasMore: offset + payments.length < total,
    }
  }

  async findExpired(): Promise<Payment[]> {
    const now = new Date().toISOString()

    const { data, error } = await this.client
      .from(PAYMENTS_TABLE)
      .select('*')
      .eq('status', 'pending')
      .lt('expires_at', now)

    if (error) {
      this.handleError(error, 'findExpired')
    }

    return (data || [])
      .map((row) => PaymentMapper.toDomain(row as unknown as PaymentPersistenceData))
      .filter((p): p is Payment => p !== null)
  }

  async exists(reference: PaymentReference): Promise<boolean> {
    const { data, error } = await this.client
      .from(PAYMENTS_TABLE)
      .select('reference')
      .eq('reference', reference.value)
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        return false
      }
      this.handleError(error, 'exists')
    }

    return data !== null
  }

  async existsByProviderReference(providerReference: string): Promise<boolean> {
    const { data, error } = await this.client
      .from(PAYMENTS_TABLE)
      .select('provider_reference')
      .eq('provider_reference', providerReference)
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        return false
      }
      this.handleError(error, 'existsByProviderReference')
    }

    return data !== null
  }

  async save(payment: Payment): Promise<Result<void, PaymentPersistenceError>> {
    try {
      const data = PaymentMapper.toPersistence(payment)

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error } = await this.client
        .from(PAYMENTS_TABLE)
        .insert(data as any)

      if (error) {
        return Result.fail(
          new PaymentPersistenceError(
            `Failed to save payment: ${error.message}`,
            error
          )
        )
      }

      await this.dispatchEvents(payment)

      return Result.ok(undefined)
    } catch (error) {
      return Result.fail(
        new PaymentPersistenceError(
          `Failed to save payment: ${error instanceof Error ? error.message : 'Unknown error'}`,
          error
        )
      )
    }
  }

  async update(payment: Payment): Promise<Result<void, PaymentPersistenceError>> {
    try {
      const data = PaymentMapper.toPersistence(payment)

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error, data: updateResult } = await this.client
        .from(PAYMENTS_TABLE)
        .update(data as any)
        .eq('reference', payment.id.value)
        .eq('version', payment.version - 1) // Optimistic locking - prevent lost updates
        .select()

      if (error) {
        return Result.fail(
          new PaymentPersistenceError(
            `Failed to update payment: ${error.message}`,
            error
          )
        )
      }

      // Check if update affected any rows (optimistic locking failure)
      if (!updateResult || updateResult.length === 0) {
        return Result.fail(
          new PaymentPersistenceError(
            'Payment was modified by another operation. Please refresh and try again.'
          )
        )
      }

      await this.dispatchEvents(payment)

      return Result.ok(undefined)
    } catch (error) {
      return Result.fail(
        new PaymentPersistenceError(
          `Failed to update payment: ${error instanceof Error ? error.message : 'Unknown error'}`,
          error
        )
      )
    }
  }

  /**
   * Map sort field to database column
   */
  private mapSortField(field: PaymentSortOptions['field']): string {
    const mapping: Record<PaymentSortOptions['field'], string> = {
      initiatedAt: 'initiated_at',
      completedAt: 'completed_at',
      amount: 'amount_kobo',
      status: 'status',
    }
    return mapping[field] ?? 'initiated_at'
  }
}

