/**
 * Credit Reservation Entity
 *
 * Represents a hold on credits for a pending operation.
 * Prevents double-spending during async processes like verifications.
 */

import { Entity, EntityId } from '@/domain/shared/entities'
import { CreditAmount } from '../value-objects/credit-amount'

const DEFAULT_EXPIRY_MINUTES = 30

interface CreditReservationProps {
  reservationId: string
  amount: CreditAmount
  reason: string
  operationType: CreditReservationOperationType
  referenceId?: string
  createdAt: Date
  expiresAt: Date
}

interface ReconstitutedReservationProps extends CreditReservationProps {
  id: string
}

/**
 * Types of operations that can reserve credits.
 */
export type CreditReservationOperationType =
  | 'verification'
  | 'document_analysis'
  | 'certificate_generation'
  | 'bank_verification'
  | 'sponsor_attestation'
  | 'other'

export class CreditReservation extends Entity<EntityId> {
  private readonly _reservationId: string
  private readonly _amount: CreditAmount
  private readonly _reason: string
  private readonly _operationType: CreditReservationOperationType
  private readonly _referenceId: string | undefined
  private readonly _createdAt: Date
  private readonly _expiresAt: Date

  private constructor(id: EntityId, props: CreditReservationProps) {
    super(id)
    this._reservationId = props.reservationId
    this._amount = props.amount
    this._reason = props.reason
    this._operationType = props.operationType
    this._referenceId = props.referenceId
    this._createdAt = props.createdAt
    this._expiresAt = props.expiresAt
  }

  // Getters
  get reservationId(): string {
    return this._reservationId
  }

  get amount(): CreditAmount {
    return this._amount
  }

  get reason(): string {
    return this._reason
  }

  get operationType(): CreditReservationOperationType {
    return this._operationType
  }

  get referenceId(): string | undefined {
    return this._referenceId
  }

  get createdAt(): Date {
    return this._createdAt
  }

  get expiresAt(): Date {
    return this._expiresAt
  }

  // Factory Methods

  /**
   * Create a new credit reservation.
   */
  static create(props: {
    amount: CreditAmount
    reason: string
    operationType: CreditReservationOperationType
    referenceId?: string
    expiryMinutes?: number
  }): CreditReservation {
    const now = new Date()
    const expiryMinutes = props.expiryMinutes ?? DEFAULT_EXPIRY_MINUTES
    const expiresAt = new Date(now.getTime() + expiryMinutes * 60 * 1000)

    return new CreditReservation(EntityId.generate(), {
      reservationId: crypto.randomUUID(),
      amount: props.amount,
      reason: props.reason,
      operationType: props.operationType,
      referenceId: props.referenceId,
      createdAt: now,
      expiresAt,
    })
  }

  /**
   * Create a reservation for a verification operation.
   */
  static forVerification(
    amount: CreditAmount,
    verificationId: string
  ): CreditReservation {
    return CreditReservation.create({
      amount,
      reason: `Verification ${verificationId}`,
      operationType: 'verification',
      referenceId: verificationId,
      expiryMinutes: 60, // Verifications can take longer
    })
  }

  /**
   * Reconstitute from persistence.
   */
  static reconstitute(props: ReconstitutedReservationProps): CreditReservation {
    return new CreditReservation(EntityId.fromString(props.id), {
      reservationId: props.reservationId,
      amount: props.amount,
      reason: props.reason,
      operationType: props.operationType,
      referenceId: props.referenceId,
      createdAt: props.createdAt,
      expiresAt: props.expiresAt,
    })
  }

  // Queries

  /**
   * Check if the reservation has expired.
   */
  isExpired(): boolean {
    return new Date() > this._expiresAt
  }

  /**
   * Check if the reservation is still active.
   */
  isActive(): boolean {
    return !this.isExpired()
  }

  /**
   * Get remaining time in milliseconds.
   */
  getRemainingTimeMs(): number {
    const remaining = this._expiresAt.getTime() - Date.now()
    return Math.max(0, remaining)
  }

  /**
   * Get remaining time in minutes.
   */
  getRemainingTimeMinutes(): number {
    return Math.ceil(this.getRemainingTimeMs() / (1000 * 60))
  }

  /**
   * Get age of reservation in milliseconds.
   */
  getAgeMs(): number {
    return Date.now() - this._createdAt.getTime()
  }

  /**
   * Check if this reservation matches a given reservation ID.
   */
  matchesReservationId(reservationId: string): boolean {
    return this._reservationId === reservationId
  }

  /**
   * Check if this reservation matches a given reference ID.
   */
  matchesReferenceId(referenceId: string): boolean {
    return this._referenceId === referenceId
  }

  equals(other: CreditReservation): boolean {
    return this._reservationId === other._reservationId
  }

  toJSON(): Record<string, unknown> {
    return {
      id: this._id.value,
      reservationId: this._reservationId,
      amount: this._amount.toJSON(),
      reason: this._reason,
      operationType: this._operationType,
      referenceId: this._referenceId,
      createdAt: this._createdAt.toISOString(),
      expiresAt: this._expiresAt.toISOString(),
      isExpired: this.isExpired(),
      remainingMinutes: this.getRemainingTimeMinutes(),
    }
  }
}

export { DEFAULT_EXPIRY_MINUTES }
