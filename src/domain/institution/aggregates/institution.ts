/**
 * Institution Aggregate Root
 *
 * Manages the lifecycle of educational institutions on the platform.
 *
 * Invariants:
 * - Name must not be empty
 * - Email must be valid
 * - Status transitions must follow the state machine
 * - Cannot modify rejected institutions
 */

import { AggregateRoot, createAuditInfo, updateAuditInfo, type AuditInfo } from '@/domain/shared/entities/aggregate-root'
import { Result } from '@/domain/shared/types'
import { ValidationError, InvalidStateTransitionError, GenericDomainError } from '@/domain/shared/errors'
import { InstitutionId } from '../value-objects/institution-id'
import { Theme } from '../value-objects/theme'
import {
  InstitutionRegisteredEvent,
  InstitutionVerifiedEvent,
  InstitutionSuspendedEvent,
  InstitutionRejectedEvent,
  InstitutionReactivatedEvent,
  InstitutionThemeUpdatedEvent,
  InstitutionProfileUpdatedEvent,
  InstitutionStatusChangedEvent,
} from '../events/institution-events'

// ============================================================================
// Types
// ============================================================================

export type InstitutionStatus = 'pending' | 'active' | 'suspended' | 'rejected'

export type InstitutionType = 'university' | 'college' | 'polytechnic' | 'partner' | 'other'

const VALID_STATUS_TRANSITIONS: Record<InstitutionStatus, InstitutionStatus[]> = {
  pending: ['active', 'rejected'],
  active: ['suspended'],
  suspended: ['active', 'rejected'],
  rejected: [], // Terminal state
}

interface CreateInstitutionProps {
  name: string
  shortName?: string
  type: InstitutionType
  country: string
  state?: string
  city?: string
  email: string
  phone?: string
  website?: string
  logoUrl?: string
  hostname?: string
  theme?: Theme
  createdBy?: string
}

interface ReconstitutedInstitutionProps {
  id: InstitutionId
  name: string
  shortName: string | null
  type: InstitutionType
  country: string
  state: string | null
  city: string | null
  email: string
  phone: string | null
  website: string | null
  logoUrl: string | null
  hostname: string | null
  status: InstitutionStatus
  theme: Theme
  suspensionReason: string | null
  rejectionReason: string | null
  auditInfo: AuditInfo
  version: number
}

// ============================================================================
// Institution Aggregate
// ============================================================================

export class Institution extends AggregateRoot<InstitutionId> {
  private _name: string
  private _shortName: string | null
  private _type: InstitutionType
  private _country: string
  private _state: string | null
  private _city: string | null
  private _email: string
  private _phone: string | null
  private _website: string | null
  private _logoUrl: string | null
  private _hostname: string | null
  private _status: InstitutionStatus
  private _theme: Theme
  private _suspensionReason: string | null
  private _rejectionReason: string | null
  private _auditInfo: AuditInfo

  protected get aggregateType(): string {
    return 'Institution'
  }

  private constructor(
    id: InstitutionId,
    props: {
      name: string
      shortName: string | null
      type: InstitutionType
      country: string
      state: string | null
      city: string | null
      email: string
      phone: string | null
      website: string | null
      logoUrl: string | null
      hostname: string | null
      status: InstitutionStatus
      theme: Theme
      suspensionReason: string | null
      rejectionReason: string | null
      auditInfo: AuditInfo
    },
    version: number = 0
  ) {
    super(id, version)
    this._name = props.name
    this._shortName = props.shortName
    this._type = props.type
    this._country = props.country
    this._state = props.state
    this._city = props.city
    this._email = props.email
    this._phone = props.phone
    this._website = props.website
    this._logoUrl = props.logoUrl
    this._hostname = props.hostname
    this._status = props.status
    this._theme = props.theme
    this._suspensionReason = props.suspensionReason
    this._rejectionReason = props.rejectionReason
    this._auditInfo = props.auditInfo
  }

  // ============================================================================
  // Getters
  // ============================================================================

  get name(): string {
    return this._name
  }

  get shortName(): string | null {
    return this._shortName
  }

  get type(): InstitutionType {
    return this._type
  }

  get country(): string {
    return this._country
  }

  get state(): string | null {
    return this._state
  }

  get city(): string | null {
    return this._city
  }

  get email(): string {
    return this._email
  }

  get phone(): string | null {
    return this._phone
  }

  get website(): string | null {
    return this._website
  }

  get logoUrl(): string | null {
    return this._logoUrl
  }

  get hostname(): string | null {
    return this._hostname
  }

  get status(): InstitutionStatus {
    return this._status
  }

  get theme(): Theme {
    return this._theme
  }

  get suspensionReason(): string | null {
    return this._suspensionReason
  }

  get rejectionReason(): string | null {
    return this._rejectionReason
  }

  get auditInfo(): AuditInfo {
    return { ...this._auditInfo }
  }

  get isActive(): boolean {
    return this._status === 'active'
  }

  get isPending(): boolean {
    return this._status === 'pending'
  }

  get isSuspended(): boolean {
    return this._status === 'suspended'
  }

  get isRejected(): boolean {
    return this._status === 'rejected'
  }

  get canBeModified(): boolean {
    return this._status !== 'rejected'
  }

  // ============================================================================
  // Factory Methods
  // ============================================================================

  static create(props: CreateInstitutionProps): Result<Institution, ValidationError> {
    // Validate required fields
    if (!props.name || props.name.trim().length === 0) {
      return Result.fail(new ValidationError('Institution name is required', 'name'))
    }

    if (!props.email || props.email.trim().length === 0) {
      return Result.fail(new ValidationError('Email is required', 'email'))
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(props.email)) {
      return Result.fail(new ValidationError('Invalid email format', 'email'))
    }

    if (!props.country || props.country.trim().length === 0) {
      return Result.fail(new ValidationError('Country is required', 'country'))
    }

    if (!props.type) {
      return Result.fail(new ValidationError('Institution type is required', 'type'))
    }

    const id = InstitutionId.generate()
    const auditInfo = createAuditInfo(props.createdBy)

    const institution = new Institution(id, {
      name: props.name.trim(),
      shortName: props.shortName?.trim() ?? null,
      type: props.type,
      country: props.country.trim(),
      state: props.state?.trim() ?? null,
      city: props.city?.trim() ?? null,
      email: props.email.trim().toLowerCase(),
      phone: props.phone?.trim() ?? null,
      website: props.website?.trim() ?? null,
      logoUrl: props.logoUrl?.trim() ?? null,
      hostname: props.hostname?.trim() ?? null,
      status: 'pending',
      theme: props.theme ?? Theme.createDefault(),
      suspensionReason: null,
      rejectionReason: null,
      auditInfo,
    })

    institution.addDomainEvent(
      new InstitutionRegisteredEvent({
        aggregateId: id.value,
        aggregateType: 'Institution',
        version: 0,
        name: institution._name,
        type: institution._type,
        country: institution._country,
        email: institution._email,
      })
    )

    return Result.ok(institution)
  }

  static reconstitute(props: ReconstitutedInstitutionProps): Institution {
    return new Institution(
      props.id,
      {
        name: props.name,
        shortName: props.shortName,
        type: props.type,
        country: props.country,
        state: props.state,
        city: props.city,
        email: props.email,
        phone: props.phone,
        website: props.website,
        logoUrl: props.logoUrl,
        hostname: props.hostname,
        status: props.status,
        theme: props.theme,
        suspensionReason: props.suspensionReason,
        rejectionReason: props.rejectionReason,
        auditInfo: props.auditInfo,
      },
      props.version
    )
  }

  // ============================================================================
  // Commands - Status Management
  // ============================================================================

  /**
   * Verify/activate the institution
   */
  verify(verifiedBy?: string): Result<void, InvalidStateTransitionError | GenericDomainError> {
    if (!this.canTransitionTo('active')) {
      return Result.fail(
        new InvalidStateTransitionError(
          this._status,
          'active',
          `Cannot verify institution from ${this._status} status`
        )
      )
    }

    const previousStatus = this._status
    this._status = 'active'
    this._auditInfo = updateAuditInfo(this._auditInfo, verifiedBy)

    this.addDomainEvent(
      new InstitutionStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Institution',
        version: this.version,
        previousStatus,
        newStatus: this._status,
        changedBy: verifiedBy,
      })
    )

    this.addDomainEvent(
      new InstitutionVerifiedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Institution',
        version: this.version,
        verifiedBy,
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Alias for verify() to match original API
   */
  activate(activatedBy?: string): Result<void, InvalidStateTransitionError | GenericDomainError> {
    return this.verify(activatedBy)
  }

  /**
   * Suspend the institution
   */
  suspend(reason: string, suspendedBy?: string): Result<void, InvalidStateTransitionError | GenericDomainError> {
    if (!this.canTransitionTo('suspended')) {
      return Result.fail(
        new InvalidStateTransitionError(
          this._status,
          'suspended',
          `Cannot suspend institution from ${this._status} status`
        )
      )
    }

    if (!reason || reason.trim().length === 0) {
      return Result.fail(
        new GenericDomainError('Institution', 'Suspension reason is required')
      )
    }

    const previousStatus = this._status
    this._status = 'suspended'
    this._suspensionReason = reason.trim()
    this._auditInfo = updateAuditInfo(this._auditInfo, suspendedBy)

    this.addDomainEvent(
      new InstitutionStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Institution',
        version: this.version,
        previousStatus,
        newStatus: this._status,
        changedBy: suspendedBy,
      })
    )

    this.addDomainEvent(
      new InstitutionSuspendedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Institution',
        version: this.version,
        reason: this._suspensionReason,
        suspendedBy,
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Reject the institution (terminal state)
   */
  reject(reason: string, rejectedBy?: string): Result<void, InvalidStateTransitionError | GenericDomainError> {
    if (!this.canTransitionTo('rejected')) {
      return Result.fail(
        new InvalidStateTransitionError(
          this._status,
          'rejected',
          `Cannot reject institution from ${this._status} status`
        )
      )
    }

    if (!reason || reason.trim().length === 0) {
      return Result.fail(
        new GenericDomainError('Institution', 'Rejection reason is required')
      )
    }

    const previousStatus = this._status
    this._status = 'rejected'
    this._rejectionReason = reason.trim()
    this._auditInfo = updateAuditInfo(this._auditInfo, rejectedBy)

    this.addDomainEvent(
      new InstitutionStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Institution',
        version: this.version,
        previousStatus,
        newStatus: this._status,
        changedBy: rejectedBy,
      })
    )

    this.addDomainEvent(
      new InstitutionRejectedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Institution',
        version: this.version,
        reason: this._rejectionReason,
        rejectedBy,
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Reactivate a suspended institution
   */
  reactivate(reactivatedBy?: string): Result<void, InvalidStateTransitionError | GenericDomainError> {
    if (this._status !== 'suspended') {
      return Result.fail(
        new InvalidStateTransitionError(
          this._status,
          'active',
          'Only suspended institutions can be reactivated'
        )
      )
    }

    const previousStatus = this._status
    this._status = 'active'
    this._suspensionReason = null
    this._auditInfo = updateAuditInfo(this._auditInfo, reactivatedBy)

    this.addDomainEvent(
      new InstitutionStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Institution',
        version: this.version,
        previousStatus,
        newStatus: this._status,
        changedBy: reactivatedBy,
      })
    )

    this.addDomainEvent(
      new InstitutionReactivatedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Institution',
        version: this.version,
        reactivatedBy,
      })
    )

    return Result.ok(undefined)
  }

  // ============================================================================
  // Commands - Profile Updates
  // ============================================================================

  /**
   * Update institution theme
   */
  updateTheme(newTheme: Theme, updatedBy?: string): Result<void, GenericDomainError> {
    if (!this.canBeModified) {
      return Result.fail(
        new GenericDomainError('Institution', 'Cannot modify rejected institution')
      )
    }

    this._theme = newTheme
    this._auditInfo = updateAuditInfo(this._auditInfo, updatedBy)

    this.addDomainEvent(
      new InstitutionThemeUpdatedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Institution',
        version: this.version,
        updatedBy,
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Update institution profile
   */
  updateProfile(
    updates: {
      name?: string
      shortName?: string
      email?: string
      phone?: string
      website?: string
      logoUrl?: string
      hostname?: string
      state?: string
      city?: string
    },
    updatedBy?: string
  ): Result<void, ValidationError | GenericDomainError> {
    if (!this.canBeModified) {
      return Result.fail(
        new GenericDomainError('Institution', 'Cannot modify rejected institution')
      )
    }

    const updatedFields: string[] = []

    if (updates.name !== undefined) {
      if (!updates.name || updates.name.trim().length === 0) {
        return Result.fail(new ValidationError('Institution name cannot be empty', 'name'))
      }
      this._name = updates.name.trim()
      updatedFields.push('name')
    }

    if (updates.shortName !== undefined) {
      this._shortName = updates.shortName?.trim() ?? null
      updatedFields.push('shortName')
    }

    if (updates.email !== undefined) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (!emailRegex.test(updates.email)) {
        return Result.fail(new ValidationError('Invalid email format', 'email'))
      }
      this._email = updates.email.trim().toLowerCase()
      updatedFields.push('email')
    }

    if (updates.phone !== undefined) {
      this._phone = updates.phone?.trim() ?? null
      updatedFields.push('phone')
    }

    if (updates.website !== undefined) {
      this._website = updates.website?.trim() ?? null
      updatedFields.push('website')
    }

    if (updates.logoUrl !== undefined) {
      this._logoUrl = updates.logoUrl?.trim() ?? null
      updatedFields.push('logoUrl')
    }

    if (updates.hostname !== undefined) {
      this._hostname = updates.hostname?.trim() ?? null
      updatedFields.push('hostname')
    }

    if (updates.state !== undefined) {
      this._state = updates.state?.trim() ?? null
      updatedFields.push('state')
    }

    if (updates.city !== undefined) {
      this._city = updates.city?.trim() ?? null
      updatedFields.push('city')
    }

    if (updatedFields.length > 0) {
      this._auditInfo = updateAuditInfo(this._auditInfo, updatedBy)

      this.addDomainEvent(
        new InstitutionProfileUpdatedEvent({
          aggregateId: this._id.value,
          aggregateType: 'Institution',
          version: this.version,
          updatedFields,
          updatedBy,
        })
      )
    }

    return Result.ok(undefined)
  }

  // ============================================================================
  // Private Helpers
  // ============================================================================

  private canTransitionTo(newStatus: InstitutionStatus): boolean {
    return VALID_STATUS_TRANSITIONS[this._status].includes(newStatus)
  }

  // ============================================================================
  // Serialization
  // ============================================================================

  toJSON(): Record<string, unknown> {
    return {
      id: this._id.value,
      name: this._name,
      shortName: this._shortName,
      type: this._type,
      country: this._country,
      state: this._state,
      city: this._city,
      email: this._email,
      phone: this._phone,
      website: this._website,
      logoUrl: this._logoUrl,
      hostname: this._hostname,
      status: this._status,
      theme: {
        brandName: this._theme.brandName,
        logoUrl: this._theme.logoUrl,
        countryCode: this._theme.countryCode,
        currency: this._theme.currency,
        identityMethods: this._theme.identityMethods,
        colors: this._theme.colors,
      },
      suspensionReason: this._suspensionReason,
      rejectionReason: this._rejectionReason,
      isActive: this.isActive,
      isPending: this.isPending,
      isSuspended: this.isSuspended,
      isRejected: this.isRejected,
      auditInfo: {
        createdAt: this._auditInfo.createdAt.toISOString(),
        createdBy: this._auditInfo.createdBy,
        updatedAt: this._auditInfo.updatedAt.toISOString(),
        updatedBy: this._auditInfo.updatedBy,
      },
    }
  }
}
