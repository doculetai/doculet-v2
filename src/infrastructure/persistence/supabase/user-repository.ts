/**
 * User Repository (Supabase Implementation)
 *
 * Implements IUserRepository using Supabase as the data store.
 * Uses the UserMapper for aggregate ↔ row conversion.
 */

import { Result } from '@/domain/shared/types'
import { User } from '@/domain/user'
import { UserId, Email } from '@/domain/user/value-objects'
import type { UserRoleType } from '@/domain/user/value-objects/user-role'
import type { ProfileStatusType } from '@/domain/user/value-objects/profile-status'
import {
  type IUserRepository,
  type UserFilterOptions,
  type UserSortOptions,
  type PaginatedUsers,
  UserNotFoundError,
  UserPersistenceError,
} from '@/domain/user/repositories'
import { UserMapper, type UserPersistenceData } from '../mappers/user-mapper'
import { BaseSupabaseRepository, type IEventDispatcher } from './base-repository'
import type { SupabaseServerClient, SupabaseAdminClient } from './client'

const TABLE_NAME = 'profiles'

/**
 * Supabase implementation of User Repository
 */
export class UserSupabaseRepository
  extends BaseSupabaseRepository<User>
  implements IUserRepository
{
  constructor(
    client: SupabaseServerClient | SupabaseAdminClient,
    eventDispatcher?: IEventDispatcher
  ) {
    super(client, eventDispatcher)
  }

  async findById(id: UserId): Promise<Result<User, UserNotFoundError>> {
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .eq('id', id.value)
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        return Result.fail(new UserNotFoundError(id.value))
      }
      this.handleError(error, 'findById')
    }

    if (!data) {
      return Result.fail(new UserNotFoundError(id.value))
    }

    const user = UserMapper.toDomain(data as UserPersistenceData)
    if (!user) {
      return Result.fail(new UserNotFoundError(id.value))
    }

    return Result.ok(user)
  }

  async findByEmail(email: Email): Promise<Result<User, UserNotFoundError>> {
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .eq('email', email.value)
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        return Result.fail(new UserNotFoundError(email.value))
      }
      this.handleError(error, 'findByEmail')
    }

    if (!data) {
      return Result.fail(new UserNotFoundError(email.value))
    }

    const user = UserMapper.toDomain(data as UserPersistenceData)
    if (!user) {
      return Result.fail(new UserNotFoundError(email.value))
    }

    return Result.ok(user)
  }

  async findByAuthId(authId: string): Promise<Result<User, UserNotFoundError>> {
    // In Supabase, the auth ID is the same as the profile ID
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .eq('id', authId)
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        return Result.fail(new UserNotFoundError(authId))
      }
      this.handleError(error, 'findByAuthId')
    }

    if (!data) {
      return Result.fail(new UserNotFoundError(authId))
    }

    const user = UserMapper.toDomain(data as UserPersistenceData)
    if (!user) {
      return Result.fail(new UserNotFoundError(authId))
    }

    return Result.ok(user)
  }

  async findMany(options?: {
    filters?: UserFilterOptions
    sort?: UserSortOptions
    page?: number
    limit?: number
  }): Promise<PaginatedUsers> {
    const page = options?.page ?? 1
    const limit = options?.limit ?? 20
    const offset = (page - 1) * limit

    let builder = this.client.from(TABLE_NAME).select('*', { count: 'exact' })

    // Apply filters
    if (options?.filters) {
      builder = this.applyFilters(builder, options.filters)
    }

    // Apply sorting
    if (options?.sort) {
      const column = this.mapSortField(options.sort.field)
      builder = builder.order(column, { ascending: options.sort.direction === 'asc' })
    } else {
      builder = builder.order('created_at', { ascending: false })
    }

    // Apply pagination
    builder = builder.range(offset, offset + limit - 1)

    const { data, count, error } = await builder

    if (error) {
      console.error('findMany error:', error)
      return { users: [], total: 0, page, limit, hasMore: false }
    }

    const users = ((data ?? []) as UserPersistenceData[])
      .map((row) => UserMapper.toDomain(row))
      .filter((u): u is User => u !== null)

    const total = count ?? 0

    return {
      users,
      total,
      page,
      limit,
      hasMore: offset + users.length < total,
    }
  }

  async findByRole(
    role: UserRoleType,
    options?: {
      sort?: UserSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedUsers> {
    return this.findMany({
      filters: { role },
      sort: options?.sort,
      page: options?.page,
      limit: options?.limit,
    })
  }

  async existsByEmail(email: Email): Promise<boolean> {
    const { count, error } = await this.client
      .from(TABLE_NAME)
      .select('*', { count: 'exact', head: true })
      .eq('email', email.value)

    if (error) {
      console.error('existsByEmail error:', error)
      return false
    }

    return (count ?? 0) > 0
  }

  async exists(id: UserId): Promise<boolean> {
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

  async save(user: User): Promise<Result<void, UserPersistenceError>> {
    try {
      const insertData = UserMapper.toInsert(user)

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error } = await (this.client.from(TABLE_NAME) as any).insert(insertData)

      if (error) {
        return Result.fail(new UserPersistenceError(`Failed to save user: ${error.message}`))
      }

      // Dispatch domain events
      await this.dispatchEvents(user)

      return Result.ok(undefined)
    } catch (error) {
      return Result.fail(
        new UserPersistenceError(
          `Failed to save user: ${error instanceof Error ? error.message : 'Unknown error'}`
        )
      )
    }
  }

  async update(user: User): Promise<Result<void, UserPersistenceError>> {
    try {
      const updateData = UserMapper.toUpdate(user)

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error, data: updateResult } = await (this.client.from(TABLE_NAME) as any)
        .update(updateData)
        .eq('id', user.id.value)
        .eq('version', user.version - 1) // Optimistic locking - prevent lost updates
        .select()

      if (error) {
        return Result.fail(new UserPersistenceError(`Failed to update user: ${error.message}`))
      }

      // Check if update affected any rows (optimistic locking failure)
      if (!updateResult || updateResult.length === 0) {
        return Result.fail(
          new UserPersistenceError(
            'User was modified by another operation. Please refresh and try again.'
          )
        )
      }

      // Dispatch domain events
      await this.dispatchEvents(user)

      return Result.ok(undefined)
    } catch (error) {
      return Result.fail(
        new UserPersistenceError(
          `Failed to update user: ${error instanceof Error ? error.message : 'Unknown error'}`
        )
      )
    }
  }

  async delete(id: UserId): Promise<Result<void, UserPersistenceError>> {
    try {
      // Soft delete - update status to 'deleted'
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error } = await (this.client.from(TABLE_NAME) as any)
        .update({
          status: 'deleted',
          updated_at: new Date().toISOString(),
        })
        .eq('id', id.value)

      if (error) {
        return Result.fail(new UserPersistenceError(`Failed to delete user: ${error.message}`))
      }

      return Result.ok(undefined)
    } catch (error) {
      return Result.fail(
        new UserPersistenceError(
          `Failed to delete user: ${error instanceof Error ? error.message : 'Unknown error'}`
        )
      )
    }
  }

  async hardDelete(id: UserId): Promise<Result<void, UserPersistenceError>> {
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error } = await (this.client.from(TABLE_NAME) as any)
        .delete()
        .eq('id', id.value)

      if (error) {
        return Result.fail(new UserPersistenceError(`Failed to hard delete user: ${error.message}`))
      }

      return Result.ok(undefined)
    } catch (error) {
      return Result.fail(
        new UserPersistenceError(
          `Failed to hard delete user: ${error instanceof Error ? error.message : 'Unknown error'}`
        )
      )
    }
  }

  async countByRole(role: UserRoleType): Promise<number> {
    const { count, error } = await this.client
      .from(TABLE_NAME)
      .select('*', { count: 'exact', head: true })
      .eq('role', role)

    if (error) {
      console.error('countByRole error:', error)
      return 0
    }

    return count ?? 0
  }

  async countByStatus(status: ProfileStatusType): Promise<number> {
    const { count, error } = await this.client
      .from(TABLE_NAME)
      .select('*', { count: 'exact', head: true })
      .eq('status', status)

    if (error) {
      console.error('countByStatus error:', error)
      return 0
    }

    return count ?? 0
  }

  async getStats(): Promise<{
    total: number
    byRole: Record<UserRoleType, number>
    byStatus: Record<ProfileStatusType, number>
    activeToday: number
    newThisWeek: number
  }> {
    // Get total count
    const { count: total } = await this.client
      .from(TABLE_NAME)
      .select('*', { count: 'exact', head: true })

    // Get counts by role
    const roles: UserRoleType[] = ['student', 'sponsor', 'university', 'admin']
    const byRole: Record<string, number> = {}
    for (const role of roles) {
      byRole[role] = await this.countByRole(role)
    }

    // Get counts by status
    const statuses: ProfileStatusType[] = [
      'pending',
      'onboarding',
      'active',
      'suspended',
      'deactivated',
      'deleted',
    ]
    const byStatus: Record<string, number> = {}
    for (const status of statuses) {
      byStatus[status] = await this.countByStatus(status)
    }

    // Get active today
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const { count: activeToday } = await this.client
      .from(TABLE_NAME)
      .select('*', { count: 'exact', head: true })
      .gte('last_login_at', today.toISOString())

    // Get new this week
    const weekAgo = new Date()
    weekAgo.setDate(weekAgo.getDate() - 7)
    const { count: newThisWeek } = await this.client
      .from(TABLE_NAME)
      .select('*', { count: 'exact', head: true })
      .gte('created_at', weekAgo.toISOString())

    return {
      total: total ?? 0,
      byRole: byRole as Record<UserRoleType, number>,
      byStatus: byStatus as Record<ProfileStatusType, number>,
      activeToday: activeToday ?? 0,
      newThisWeek: newThisWeek ?? 0,
    }
  }

  async findPendingDeletion(retentionDays: number): Promise<User[]> {
    const cutoffDate = new Date()
    cutoffDate.setDate(cutoffDate.getDate() - retentionDays)

    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .eq('status', 'deleted')
      .lt('updated_at', cutoffDate.toISOString())

    if (error) {
      console.error('findPendingDeletion error:', error)
      return []
    }

    return ((data ?? []) as UserPersistenceData[])
      .map((row) => UserMapper.toDomain(row))
      .filter((u): u is User => u !== null)
  }

  // ============ Private Helpers ============

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private applyFilters(query: any, filters: UserFilterOptions): any {
    if (filters.role) {
      if (Array.isArray(filters.role)) {
        query = query.in('role', filters.role)
      } else {
        query = query.eq('role', filters.role)
      }
    }

    if (filters.status) {
      if (Array.isArray(filters.status)) {
        query = query.in('status', filters.status)
      } else {
        query = query.eq('status', filters.status)
      }
    }

    if (filters.identityVerified !== undefined) {
      query = query.eq('bvn_verified', filters.identityVerified)
    }

    if (filters.onboardingCompleted !== undefined) {
      query = query.eq('onboarding_completed', filters.onboardingCompleted)
    }

    if (filters.createdAfter) {
      query = query.gte('created_at', filters.createdAfter.toISOString())
    }

    if (filters.createdBefore) {
      query = query.lte('created_at', filters.createdBefore.toISOString())
    }

    if (filters.searchTerm) {
      // Search in email, first_name, last_name
      query = query.or(
        `email.ilike.%${filters.searchTerm}%,first_name.ilike.%${filters.searchTerm}%,last_name.ilike.%${filters.searchTerm}%`
      )
    }

    return query
  }

  private mapSortField(field: 'createdAt' | 'updatedAt' | 'email' | 'lastName'): string {
    const fieldMap: Record<string, string> = {
      createdAt: 'created_at',
      updatedAt: 'updated_at',
      email: 'email',
      lastName: 'last_name',
    }
    return fieldMap[field] || 'created_at'
  }
}
