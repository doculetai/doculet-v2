/**
 * AuditAction Value Object
 *
 * Enumerated action types for audit logging.
 * Provides categorization and default severity mapping.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'
import type { AuditSeverityType } from './audit-severity'

export const AUDIT_ACTIONS = [
  // User context
  'user.registered',
  'user.email_verified',
  'user.role_changed',
  'user.suspended',
  'user.reactivated',
  'user.deleted',
  'user.logged_in',
  'user.logged_out',
  'user.password_changed',
  'user.password_reset_requested',
  'user.2fa_enabled',
  'user.2fa_disabled',
  'user.profile_updated',

  // Document context
  'document.uploaded',
  'document.analyzed',
  'document.verified',
  'document.rejected',
  'document.archived',
  'document.deleted',
  'document.share_link_created',
  'document.share_link_accessed',
  'document.share_link_revoked',
  'document.downloaded',

  // Verification context
  'verification.started',
  'verification.completed',
  'verification.failed',
  'verification.fraud_detected',
  'verification.manual_review_requested',
  'verification.manual_review_completed',

  // Identity context
  'identity.bvn_verified',
  'identity.nin_verified',
  'identity.bank_account_verified',
  'identity.selfie_verified',
  'identity.verification_failed',

  // Sponsorship context
  'sponsorship.created',
  'sponsorship.accepted',
  'sponsorship.declined',
  'sponsorship.revoked',
  'sponsorship.commitment_updated',

  // Banking context
  'banking.account_linked',
  'banking.account_disconnected',
  'banking.statement_retrieved',
  'banking.transaction_synced',

  // Payment context
  'payment.initiated',
  'payment.completed',
  'payment.failed',
  'payment.refunded',

  // Admin context
  'admin.impersonation_started',
  'admin.impersonation_ended',
  'admin.settings_changed',
  'admin.user_role_modified',
  'admin.system_config_changed',

  // System context
  'system.error_occurred',
  'system.maintenance_started',
  'system.maintenance_ended',
  'system.data_export_requested',
  'system.data_deletion_requested',
] as const

export type AuditActionType = (typeof AUDIT_ACTIONS)[number]

// Map actions to their default severity
const ACTION_SEVERITY_MAP: Record<AuditActionType, AuditSeverityType> = {
  // User context
  'user.registered': 'info',
  'user.email_verified': 'info',
  'user.role_changed': 'critical',
  'user.suspended': 'critical',
  'user.reactivated': 'warning',
  'user.deleted': 'critical',
  'user.logged_in': 'info',
  'user.logged_out': 'info',
  'user.password_changed': 'warning',
  'user.password_reset_requested': 'warning',
  'user.2fa_enabled': 'info',
  'user.2fa_disabled': 'warning',
  'user.profile_updated': 'info',

  // Document context
  'document.uploaded': 'info',
  'document.analyzed': 'info',
  'document.verified': 'info',
  'document.rejected': 'warning',
  'document.archived': 'info',
  'document.deleted': 'warning',
  'document.share_link_created': 'info',
  'document.share_link_accessed': 'info',
  'document.share_link_revoked': 'info',
  'document.downloaded': 'info',

  // Verification context
  'verification.started': 'info',
  'verification.completed': 'info',
  'verification.failed': 'warning',
  'verification.fraud_detected': 'critical',
  'verification.manual_review_requested': 'warning',
  'verification.manual_review_completed': 'info',

  // Identity context
  'identity.bvn_verified': 'info',
  'identity.nin_verified': 'info',
  'identity.bank_account_verified': 'info',
  'identity.selfie_verified': 'info',
  'identity.verification_failed': 'warning',

  // Sponsorship context
  'sponsorship.created': 'info',
  'sponsorship.accepted': 'info',
  'sponsorship.declined': 'info',
  'sponsorship.revoked': 'warning',
  'sponsorship.commitment_updated': 'info',

  // Banking context
  'banking.account_linked': 'info',
  'banking.account_disconnected': 'warning',
  'banking.statement_retrieved': 'info',
  'banking.transaction_synced': 'info',

  // Payment context
  'payment.initiated': 'info',
  'payment.completed': 'info',
  'payment.failed': 'warning',
  'payment.refunded': 'warning',

  // Admin context
  'admin.impersonation_started': 'critical',
  'admin.impersonation_ended': 'critical',
  'admin.settings_changed': 'warning',
  'admin.user_role_modified': 'critical',
  'admin.system_config_changed': 'critical',

  // System context
  'system.error_occurred': 'warning',
  'system.maintenance_started': 'info',
  'system.maintenance_ended': 'info',
  'system.data_export_requested': 'warning',
  'system.data_deletion_requested': 'critical',
}

interface ActionMetadata {
  readonly category: string
  readonly label: string
  readonly description: string
  readonly defaultSeverity: AuditSeverityType
}

function getActionMetadata(action: AuditActionType): ActionMetadata {
  const parts = action.split('.')
  const category = parts[0] ?? 'unknown'
  const actionName = parts[1] ?? 'action'
  const label = actionName
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')

  return {
    category: category.charAt(0).toUpperCase() + category.slice(1),
    label,
    description: `${category.charAt(0).toUpperCase() + category.slice(1)} ${label.toLowerCase()}`,
    defaultSeverity: ACTION_SEVERITY_MAP[action],
  }
}

export class AuditAction {
  private readonly _value: AuditActionType

  private constructor(value: AuditActionType) {
    this._value = value
  }

  get value(): AuditActionType {
    return this._value
  }

  get category(): string {
    return getActionMetadata(this._value).category
  }

  get label(): string {
    return getActionMetadata(this._value).label
  }

  get description(): string {
    return getActionMetadata(this._value).description
  }

  get defaultSeverity(): AuditSeverityType {
    return getActionMetadata(this._value).defaultSeverity
  }

  static create(value: string): Result<AuditAction, ValidationError> {
    if (!value || typeof value !== 'string') {
      return Result.fail(new ValidationError('Action is required', 'action'))
    }

    const normalized = value.toLowerCase().trim() as AuditActionType

    if (!AUDIT_ACTIONS.includes(normalized)) {
      return Result.fail(
        new ValidationError(
          `Invalid audit action: ${value}`,
          'action'
        )
      )
    }

    return Result.ok(new AuditAction(normalized))
  }

  static fromString(value: string): AuditAction {
    if (!AUDIT_ACTIONS.includes(value as AuditActionType)) {
      throw new Error(`Invalid audit action: ${value}`)
    }
    return new AuditAction(value as AuditActionType)
  }

  // Factory methods for common actions
  static userRegistered(): AuditAction {
    return new AuditAction('user.registered')
  }

  static userDeleted(): AuditAction {
    return new AuditAction('user.deleted')
  }

  static userRoleChanged(): AuditAction {
    return new AuditAction('user.role_changed')
  }

  static documentUploaded(): AuditAction {
    return new AuditAction('document.uploaded')
  }

  static documentVerified(): AuditAction {
    return new AuditAction('document.verified')
  }

  static verificationFraudDetected(): AuditAction {
    return new AuditAction('verification.fraud_detected')
  }

  static adminImpersonationStarted(): AuditAction {
    return new AuditAction('admin.impersonation_started')
  }

  isCritical(): boolean {
    return this.defaultSeverity === 'critical'
  }

  equals(other: AuditAction): boolean {
    return this._value === other._value
  }

  toString(): string {
    return this._value
  }

  toJSON(): string {
    return this._value
  }
}
