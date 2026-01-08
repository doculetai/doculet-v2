/**
 * Disbursement Event Types
 *
 * Shared type definitions for disbursement events to avoid duplication.
 */

export type DisbursementPurposeType =
  | 'tuition'
  | 'accommodation'
  | 'living_expenses'
  | 'books'
  | 'travel'
  | 'other'

export type DisbursementRecipientType = 'student' | 'university' | 'vendor'

export interface DisbursementEventProps {
  aggregateId: string
  aggregateType: string
  version: number
}
