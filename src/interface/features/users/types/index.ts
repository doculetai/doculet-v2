/**
 * User Feature Types
 *
 * Type definitions for the users feature module.
 * Re-exports domain types and defines API-specific types.
 */

// Re-export domain DTOs
export type {
  UserDTO,
  UserProfileDTO,
  UserSummaryDTO,
} from '@/application/dto'

// ============================================================================
// API Request/Response Types
// ============================================================================

/**
 * Filters for user list queries (admin)
 */
export interface UserFilters {
  role?: string
  status?: string
  search?: string
}

/**
 * Response type for paginated user list
 */
export interface UserListResponse {
  items: import('@/application/dto').UserSummaryDTO[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

/**
 * Request data for updating user profile
 */
export interface UpdateProfileData {
  firstName?: string
  lastName?: string
  dateOfBirth?: string
  nationality?: string
  phone?: string
  address?: {
    street?: string
    city?: string
    state?: string
    postalCode?: string
    country?: string
  }
}

/**
 * Response type for admin user detail
 */
export interface AdminUserDetailResponse {
  user: import('@/application/dto').UserDTO
  documents: unknown[]
  verifications: unknown[]
  transactions: unknown[]
}
