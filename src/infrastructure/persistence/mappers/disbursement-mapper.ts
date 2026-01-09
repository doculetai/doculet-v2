/**
 * Disbursement Mapper
 *
 * Maps between Disbursement aggregate and Supabase disbursements table.
 * Handles the complexity of value objects and audit information.
 */

import { Disbursement } from '@/domain/sponsorship/aggregates/disbursement'
import { DisbursementId } from '@/domain/sponsorship/value-objects/disbursement-id'
import { DisbursementStatus } from '@/domain/sponsorship/value-objects/disbursement-status'
import { SponsorshipId } from '@/domain/sponsorship/value-objects/sponsorship-id'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { Result } from '@/domain/shared/types'
import type { AuditInfo } from '@/domain/shared/entities/aggregate-root'
import type {
  DisbursementPurposeType,
  DisbursementRecipientType,
} from '@/domain/sponsorship/repositories/disbursement-repository'

/**
 * Database row structure for disbursements table
 */
export interface DisbursementPersistenceData {
  id: string
  sponsor_id: string
  recipient_id: string
  sponsorship_id: string | null
  amount_kobo: number
  currency: string
  purpose: DisbursementPurposeType
  purpose_description: string | null
  recipient_type: DisbursementRecipientType
  status: string
  requires_approval: boolean
  approved_at: string | null
  approved_by: string | null
  rejection_reason: string | null
  payment_method: string | null
  payment_reference: string | null
  transaction_id: string | null
  bank_account_id: string | null
  bank_name: string | null
  account_number_last4: string | null
  scheduled_for: string | null
  processed_at: string | null
  completed_at: string | null
  failed_at: string | null
  failure_reason: string | null
  supporting_documents: string[] | null
  notes: string | null
  version: number
  created_at: string
  updated_at: string
  created_by: string | null
  updated_by: string | null
}

/**
 * Mapper for Disbursement aggregate
 */
export class DisbursementMapper {
  /**
   * Convert database row to domain aggregate
   */
  static toDomain(row: DisbursementPersistenceData): Disbursement | null {
    // Parse disbursement ID
    const disbursementId = DisbursementId.fromTrusted(row.id)

    // Parse user IDs
    const sponsorId = UserId.fromTrusted(row.sponsor_id)
    const recipientId = UserId.fromTrusted(row.recipient_id)

    // Parse sponsorship ID if present
    let sponsorshipId: SponsorshipId | null = null
    if (row.sponsorship_id) {
      sponsorshipId = SponsorshipId.fromTrusted(row.sponsorship_id)
    }

    // Parse status
    const statusResult = DisbursementStatus.create(row.status)
    if (!Result.isOk(statusResult)) {
      console.error('Failed to parse DisbursementStatus:', statusResult.error.message)
      return null
    }

    // Build audit info
    const auditInfo: AuditInfo = {
      createdAt: new Date(row.created_at),
      createdBy: row.created_by ?? undefined,
      updatedAt: new Date(row.updated_at),
      updatedBy: row.updated_by ?? undefined,
    }

    // Reconstitute the disbursement aggregate
    return Disbursement.reconstitute({
      id: disbursementId,
      sponsorId,
      recipientId,
      sponsorshipId,
      amountKobo: row.amount_kobo,
      currency: row.currency,
      purpose: row.purpose,
      purposeDescription: row.purpose_description,
      recipientType: row.recipient_type,
      status: statusResult.value,
      requiresApproval: row.requires_approval,
      approvedAt: row.approved_at ? new Date(row.approved_at) : null,
      approvedBy: row.approved_by,
      rejectionReason: row.rejection_reason,
      paymentMethod: row.payment_method,
      paymentReference: row.payment_reference,
      transactionId: row.transaction_id,
      bankAccountId: row.bank_account_id,
      bankName: row.bank_name,
      accountNumberLast4: row.account_number_last4,
      scheduledFor: row.scheduled_for ? new Date(row.scheduled_for) : null,
      processedAt: row.processed_at ? new Date(row.processed_at) : null,
      completedAt: row.completed_at ? new Date(row.completed_at) : null,
      failedAt: row.failed_at ? new Date(row.failed_at) : null,
      failureReason: row.failure_reason,
      supportingDocuments: row.supporting_documents,
      notes: row.notes,
      auditInfo,
      version: row.version || 0,
    })
  }

  /**
   * Convert domain aggregate to database row for insert
   */
  static toInsert(disbursement: Disbursement): Omit<DisbursementPersistenceData, 'created_at' | 'updated_at' | 'version'> {
    return {
      id: disbursement.id.value,
      sponsor_id: disbursement.sponsorId.value,
      recipient_id: disbursement.recipientId.value,
      sponsorship_id: disbursement.sponsorshipId?.value ?? null,
      amount_kobo: disbursement.amountKobo,
      currency: disbursement.currency,
      purpose: disbursement.purpose,
      purpose_description: disbursement.purposeDescription,
      recipient_type: disbursement.recipientType,
      status: disbursement.status.value,
      requires_approval: disbursement.requiresApproval,
      approved_at: disbursement.approvedAt?.toISOString() ?? null,
      approved_by: disbursement.approvedBy,
      rejection_reason: disbursement.rejectionReason,
      payment_method: disbursement.paymentMethod,
      payment_reference: disbursement.paymentReference,
      transaction_id: disbursement.transactionId,
      bank_account_id: disbursement.bankAccountId,
      bank_name: disbursement.bankName,
      account_number_last4: disbursement.accountNumberLast4,
      scheduled_for: disbursement.scheduledFor?.toISOString() ?? null,
      processed_at: disbursement.processedAt?.toISOString() ?? null,
      completed_at: disbursement.completedAt?.toISOString() ?? null,
      failed_at: disbursement.failedAt?.toISOString() ?? null,
      failure_reason: disbursement.failureReason,
      supporting_documents: disbursement.supportingDocuments,
      notes: disbursement.notes,
      created_by: disbursement.auditInfo.createdBy ?? null,
      updated_by: disbursement.auditInfo.updatedBy ?? null,
    }
  }

  /**
   * Convert domain aggregate to database row for update
   */
  static toUpdate(disbursement: Disbursement): Partial<DisbursementPersistenceData> {
    return {
      status: disbursement.status.value,
      approved_at: disbursement.approvedAt?.toISOString() ?? null,
      approved_by: disbursement.approvedBy,
      rejection_reason: disbursement.rejectionReason,
      payment_method: disbursement.paymentMethod,
      payment_reference: disbursement.paymentReference,
      transaction_id: disbursement.transactionId,
      bank_account_id: disbursement.bankAccountId,
      bank_name: disbursement.bankName,
      account_number_last4: disbursement.accountNumberLast4,
      processed_at: disbursement.processedAt?.toISOString() ?? null,
      completed_at: disbursement.completedAt?.toISOString() ?? null,
      failed_at: disbursement.failedAt?.toISOString() ?? null,
      failure_reason: disbursement.failureReason,
      notes: disbursement.notes,
      updated_by: disbursement.auditInfo.updatedBy ?? null,
    }
  }
}
