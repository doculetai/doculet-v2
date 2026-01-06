/**
 * User Repository Interface
 *
 * Defines the contract for User persistence operations.
 * Implementations will be provided by the infrastructure layer.
 */

import { Result } from '@/domain/shared/types'
import { User } from '../aggregates/user'
import { UserId, Email } from '../value-objects'
import type { UserRoleType } from '../value-objects/user-role'
import type { ProfileStatusType } from '../value-objects/profile-status'
import { UserNotFoundError, UserPersistenceError } from '../errors'

// Re-export errors for backward compatibility
export { UserNotFoundError, UserPersistenceError }

/**
 * User filter options
 */
export interface UserFilterOptions {
  role?: UserRoleType | UserRoleType[]
  status?: ProfileStatusType | ProfileStatusType[]
  emailVerified?: boolean
  identityVerified?: boolean
  onboardingCompleted?: boolean
  createdAfter?: Date
  createdBefore?: Date
  searchTerm?: string // Search in email, name
}

/**
 * User sort options
 */
export interface UserSortOptions {
  field: 'createdAt' | 'updatedAt' | 'email' | 'lastName'
  direction: 'asc' | 'desc'
}

/**
 * Paginated result
 */
export interface PaginatedUsers {
  users: User[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

/**
 * User Repository Interface
 */
export interface IUserRepository {
  /**
   * Find a user by their ID
   */
  findById(id: UserId): Promise<Result<User, UserNotFoundError>>

  /**
   * Find a user by their email
   */
  findByEmail(email: Email): Promise<Result<User, UserNotFoundError>>

  /**
   * Find a user by Supabase Auth ID
   */
  findByAuthId(authId: string): Promise<Result<User, UserNotFoundError>>

  /**
   * Find users with optional filters
   */
  findMany(options?: {
    filters?: UserFilterOptions
    sort?: UserSortOptions
    page?: number
    limit?: number
  }): Promise<PaginatedUsers>

  /**
   * Find users by role
   */
  findByRole(
    role: UserRoleType,
    options?: {
      sort?: UserSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedUsers>

  /**
   * Check if a user exists by email
   */
  existsByEmail(email: Email): Promise<boolean>

  /**
   * Check if a user exists by ID
   */
  exists(id: UserId): Promise<boolean>

  /**
   * Save a new user
   */
  save(user: User): Promise<Result<void, UserPersistenceError>>

  /**
   * Update an existing user
   */
  update(user: User): Promise<Result<void, UserPersistenceError>>

  /**
   * Delete a user (soft delete)
   */
  delete(id: UserId): Promise<Result<void, UserPersistenceError>>

  /**
   * Hard delete a user (permanent - for GDPR compliance)
   */
  hardDelete(id: UserId): Promise<Result<void, UserPersistenceError>>

  /**
   * Count users by role
   */
  countByRole(role: UserRoleType): Promise<number>

  /**
   * Count users by status
   */
  countByStatus(status: ProfileStatusType): Promise<number>

  /**
   * Get user statistics
   */
  getStats(): Promise<{
    total: number
    byRole: Record<UserRoleType, number>
    byStatus: Record<ProfileStatusType, number>
    activeToday: number
    newThisWeek: number
  }>

  /**
   * Find users pending deletion (for cleanup jobs)
   */
  findPendingDeletion(retentionDays: number): Promise<User[]>
}
