/**
 * Disbursement Types
 *
 * Shared type definitions for disbursements to avoid circular dependencies.
 */

export type DisbursementPurposeType =
  | 'tuition'
  | 'accommodation'
  | 'living_expenses'
  | 'books'
  | 'travel'
  | 'other'

export type DisbursementRecipientType = 'student' | 'university' | 'vendor'

export type DisbursementStatusType =
  | 'pending'
  | 'approved'
  | 'processing'
  | 'completed'
  | 'failed'
  | 'cancelled'
  | 'refunded'
