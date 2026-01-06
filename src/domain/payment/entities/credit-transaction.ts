/**
 * Credit Transaction Entity
 *
 * Tracks individual credit consumption events for audit trail.
 * This is an entity (not an aggregate) because it doesn't have its own lifecycle.
 */

import { Entity, EntityId } from '@/domain/shared/entities/entity'
import { CreditId } from '../value-objects/credit-id'
import { CreditAmount } from '../value-objects/credit-amount'
import { VerificationId } from '@/domain/verification/value-objects/verification-id'

interface CreateCreditTransactionProps {
  creditId: CreditId
  amount: CreditAmount
  purpose: string
  verificationId?: VerificationId
}

interface ReconstitutedCreditTransactionProps {
  id: EntityId
  creditId: CreditId
  amount: CreditAmount
  purpose: string
  verificationId?: VerificationId
  createdAt: Date
}

export class CreditTransaction extends Entity<EntityId> {
  private constructor(
    id: EntityId,
    private readonly _creditId: CreditId,
    private readonly _amount: CreditAmount,
    private readonly _purpose: string,
    private readonly _verificationId: VerificationId | undefined,
    private readonly _createdAt: Date
  ) {
    super(id)
  }

  get creditId(): CreditId {
    return this._creditId
  }

  get amount(): CreditAmount {
    return this._amount
  }

  get purpose(): string {
    return this._purpose
  }

  get verificationId(): VerificationId | undefined {
    return this._verificationId
  }

  get createdAt(): Date {
    return this._createdAt
  }

  static create(props: CreateCreditTransactionProps): CreditTransaction {
    const id = EntityId.generate()
    return new CreditTransaction(
      id,
      props.creditId,
      props.amount,
      props.purpose,
      props.verificationId,
      new Date()
    )
  }

  static reconstitute(props: ReconstitutedCreditTransactionProps): CreditTransaction {
    return new CreditTransaction(
      props.id,
      props.creditId,
      props.amount,
      props.purpose,
      props.verificationId,
      props.createdAt
    )
  }
}

