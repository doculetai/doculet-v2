/**
 * AuditSeverity Value Object
 *
 * Represents the severity level of an audit log entry.
 * Determines retention period and alerting behavior.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

export const AUDIT_SEVERITIES = ['info', 'warning', 'critical'] as const

export type AuditSeverityType = (typeof AUDIT_SEVERITIES)[number]

interface SeverityMetadata {
  readonly label: string
  readonly description: string
  readonly retentionYears: number
  readonly alertable: boolean
  readonly color: 'blue' | 'yellow' | 'red'
}

const SEVERITY_METADATA: Record<AuditSeverityType, SeverityMetadata> = {
  info: {
    label: 'Info',
    description: 'Informational event',
    retentionYears: 7,
    alertable: false,
    color: 'blue',
  },
  warning: {
    label: 'Warning',
    description: 'Event requiring attention',
    retentionYears: 7,
    alertable: true,
    color: 'yellow',
  },
  critical: {
    label: 'Critical',
    description: 'Critical security or compliance event',
    retentionYears: -1, // Permanent retention
    alertable: true,
    color: 'red',
  },
}

export class AuditSeverity {
  private readonly _value: AuditSeverityType

  private constructor(value: AuditSeverityType) {
    this._value = value
  }

  get value(): AuditSeverityType {
    return this._value
  }

  get metadata(): SeverityMetadata {
    return SEVERITY_METADATA[this._value]
  }

  get label(): string {
    return this.metadata.label
  }

  get description(): string {
    return this.metadata.description
  }

  get retentionYears(): number {
    return this.metadata.retentionYears
  }

  get isPermanent(): boolean {
    return this.metadata.retentionYears === -1
  }

  get alertable(): boolean {
    return this.metadata.alertable
  }

  get color(): SeverityMetadata['color'] {
    return this.metadata.color
  }

  /**
   * Calculate the expiration date based on retention policy
   * Returns null for permanent retention
   */
  getExpirationDate(fromDate: Date = new Date()): Date | null {
    if (this.isPermanent) {
      return null
    }
    const expirationDate = new Date(fromDate)
    expirationDate.setFullYear(expirationDate.getFullYear() + this.retentionYears)
    return expirationDate
  }

  static create(value: string): Result<AuditSeverity, ValidationError> {
    if (!value || typeof value !== 'string') {
      return Result.fail(new ValidationError('Severity is required', 'severity'))
    }

    const normalized = value.toLowerCase().trim() as AuditSeverityType

    if (!AUDIT_SEVERITIES.includes(normalized)) {
      return Result.fail(
        new ValidationError(
          `Invalid severity: ${value}. Valid severities: ${AUDIT_SEVERITIES.join(', ')}`,
          'severity'
        )
      )
    }

    return Result.ok(new AuditSeverity(normalized))
  }

  static fromString(value: string): AuditSeverity {
    const normalized = value.toLowerCase().trim() as AuditSeverityType
    if (!AUDIT_SEVERITIES.includes(normalized)) {
      throw new Error(`Invalid severity: ${value}`)
    }
    return new AuditSeverity(normalized)
  }

  // Factory methods
  static info(): AuditSeverity {
    return new AuditSeverity('info')
  }

  static warning(): AuditSeverity {
    return new AuditSeverity('warning')
  }

  static critical(): AuditSeverity {
    return new AuditSeverity('critical')
  }

  // Predicates
  isInfo(): boolean {
    return this._value === 'info'
  }

  isWarning(): boolean {
    return this._value === 'warning'
  }

  isCritical(): boolean {
    return this._value === 'critical'
  }

  isHigherThan(other: AuditSeverity): boolean {
    const order: Record<AuditSeverityType, number> = {
      info: 0,
      warning: 1,
      critical: 2,
    }
    return order[this._value] > order[other._value]
  }

  equals(other: AuditSeverity): boolean {
    return this._value === other._value
  }

  toString(): string {
    return this._value
  }

  toJSON(): string {
    return this._value
  }
}
