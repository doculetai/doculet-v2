/**
 * Shared Domain Types
 *
 * This module exports core domain types used across all bounded contexts.
 */

export * from './result'

/**
 * Branded type helper for nominal typing
 *
 * @example
 * ```typescript
 * type UserId = Brand<string, 'UserId'>
 * type DocumentId = Brand<string, 'DocumentId'>
 *
 * const userId: UserId = 'user-123' as UserId
 * const docId: DocumentId = 'doc-456' as DocumentId
 *
 * // Type error: UserId is not assignable to DocumentId
 * const wrongId: DocumentId = userId
 * ```
 */
export type Brand<T, TBrand extends string> = T & { readonly __brand: TBrand }

/**
 * Common entity ID types (branded primitives)
 * For class-based IDs, use value objects from ./value-objects
 */
export type UserIdBranded = Brand<string, 'UserId'>
export type DocumentIdBranded = Brand<string, 'DocumentId'>
export type VerificationIdBranded = Brand<string, 'VerificationId'>
export type SponsorshipIdBranded = Brand<string, 'SponsorshipId'>
export type AttestationIdBranded = Brand<string, 'AttestationId'>
export type ShareLinkIdBranded = Brand<string, 'ShareLinkId'>
export type TransactionIdBranded = Brand<string, 'TransactionId'>
export type OrganizationIdBranded = Brand<string, 'OrganizationId'>

/**
 * User roles in the system
 */
export type UserRole = 'student' | 'sponsor' | 'university' | 'admin'

/**
 * Verification status
 */
export type VerificationStatus =
  | 'pending'
  | 'in_progress'
  | 'verified'
  | 'rejected'
  | 'expired'

/**
 * Verification tier levels (primitive type)
 * For class-based tier, use VerificationTier from ./value-objects
 */
export type VerificationTierPrimitive = 'ai_only' | 'bank_confirmed' | 'full'

/**
 * Document types supported by the system
 */
export type DocumentType =
  | 'bank_statement'
  | 'proof_of_funds'
  | 'sponsorship_letter'
  | 'identity_document'
  | 'tax_return'
  | 'other'

/**
 * Risk level classification (primitive type)
 * For class-based risk level, use RiskLevel from ./value-objects
 */
export type RiskLevelPrimitive = 'low' | 'medium' | 'high' | 'critical'

/**
 * Pagination parameters
 */
export interface PaginationParams {
  page: number
  limit: number
}

/**
 * Paginated response
 */
export interface PaginatedResult<T> {
  data: T[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
    hasNext: boolean
    hasPrev: boolean
  }
}

/**
 * Sort direction
 */
export type SortDirection = 'asc' | 'desc'

/**
 * Sort parameter
 */
export interface SortParam<TField extends string = string> {
  field: TField
  direction: SortDirection
}

/**
 * Date range filter
 */
export interface DateRange {
  from: Date
  to: Date
}

/**
 * Nullable type helper
 */
export type Nullable<T> = T | null

/**
 * Optional type helper
 */
export type Optional<T> = T | undefined

/**
 * Make specific properties required
 */
export type RequireFields<T, K extends keyof T> = Omit<T, K> & Required<Pick<T, K>>

/**
 * Make specific properties optional
 */
export type PartialFields<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>
