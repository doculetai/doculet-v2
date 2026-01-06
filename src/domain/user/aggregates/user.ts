/**
 * User Aggregate Root
 *
 * Central aggregate for user management, identity, and profile.
 * Coordinates all user-related operations and enforces invariants.
 */

import { AggregateRoot } from '@/domain/shared/entities'
import { Result } from '@/domain/shared/types'
import { ValidationError, GenericDomainError, ErrorCodes } from '@/domain/shared/errors'
import { UserId, Email, PhoneNumber, UserRole, ProfileStatus } from '../value-objects'
import type { UserRoleType } from '../value-objects/user-role'
import type { ProfileStatusType } from '../value-objects/profile-status'
import {
  UserRegisteredEvent,
  UserEmailVerifiedEvent,
  UserOnboardingCompletedEvent,
  UserProfileUpdatedEvent,
  UserRoleChangedEvent,
  UserSuspendedEvent,
  UserReactivatedEvent,
  UserDeactivatedEvent,
  UserDeletedEvent,
  UserLoggedInEvent,
  UserLoggedOutEvent,
  User2FAEnabledEvent,
  User2FADisabledEvent,
} from '../events'

/**
 * User profile data
 */
export interface UserProfile {
  firstName?: string
  lastName?: string
  dateOfBirth?: Date
  nationality?: string
  address?: {
    street?: string
    city?: string
    state?: string
    postalCode?: string
    country?: string
  }
  avatar?: string
  timezone?: string
  language?: string
}

/**
 * User preferences
 */
export interface UserPreferences {
  emailNotifications: boolean
  smsNotifications: boolean
  marketingEmails: boolean
  twoFactorEnabled: boolean
  twoFactorMethod?: 'totp' | 'sms' | 'email'
}

/**
 * Student-specific data
 */
export interface StudentData {
  universityTarget?: string
  programOfStudy?: string
  intendedEnrollmentYear?: number
  referralCode?: string
  referredBy?: string
}

/**
 * Sponsor-specific data
 */
export interface SponsorData {
  relationshipToStudent?: string
  kycStatus: 'pending' | 'submitted' | 'verified' | 'rejected'
  kycVerifiedAt?: Date
  organizationName?: string
  organizationType?: 'individual' | 'company' | 'trust'
}

/**
 * University-specific data
 */
export interface UniversityData {
  institutionName: string
  institutionId?: string
  department?: string
  apiAccessEnabled: boolean
  verifiedAt?: Date
}

/**
 * Onboarding progress
 */
export interface OnboardingProgress {
  emailVerified: boolean
  profileCompleted: boolean
  phoneVerified: boolean
  identityVerified: boolean
  roleSpecificCompleted: boolean
  completedAt?: Date
}

/**
 * User state for persistence
 */
export interface UserState {
  id: string
  version: number
  createdAt: Date
  updatedAt: Date
  email: string
  phone?: string
  role: UserRoleType
  status: ProfileStatusType
  profile: UserProfile
  preferences: UserPreferences
  onboarding: OnboardingProgress
  studentData?: StudentData
  sponsorData?: SponsorData
  universityData?: UniversityData
  lastLoginAt?: Date
  suspendedUntil?: Date
  suspensionReason?: string
  deletedAt?: Date
  deletionReason?: string
}

/**
 * Props for creating a new User
 */
interface CreateUserProps {
  id?: UserId
  email: Email
  role: UserRole
  referralCode?: string
}

/**
 * User Aggregate Root
 */
export class User extends AggregateRoot<UserId> {
  private _email: Email
  private _phone?: PhoneNumber
  private _role: UserRole
  private _status: ProfileStatus
  private _profile: UserProfile
  private _preferences: UserPreferences
  private _onboarding: OnboardingProgress
  private _studentData?: StudentData
  private _sponsorData?: SponsorData
  private _universityData?: UniversityData
  private _lastLoginAt?: Date
  private _suspendedUntil?: Date
  private _suspensionReason?: string
  private _deletedAt?: Date
  private _deletionReason?: string
  private _createdAt: Date
  private _updatedAt: Date

  private constructor(
    id: UserId,
    email: Email,
    role: UserRole,
    status: ProfileStatus,
    profile: UserProfile,
    preferences: UserPreferences,
    onboarding: OnboardingProgress,
    version: number,
    createdAt: Date,
    updatedAt: Date,
    options?: {
      phone?: PhoneNumber
      studentData?: StudentData
      sponsorData?: SponsorData
      universityData?: UniversityData
      lastLoginAt?: Date
      suspendedUntil?: Date
      suspensionReason?: string
      deletedAt?: Date
      deletionReason?: string
    }
  ) {
    super(id, version)
    this._email = email
    this._role = role
    this._status = status
    this._profile = profile
    this._preferences = preferences
    this._onboarding = onboarding
    this._createdAt = createdAt
    this._updatedAt = updatedAt
    this._phone = options?.phone
    this._studentData = options?.studentData
    this._sponsorData = options?.sponsorData
    this._universityData = options?.universityData
    this._lastLoginAt = options?.lastLoginAt
    this._suspendedUntil = options?.suspendedUntil
    this._suspensionReason = options?.suspensionReason
    this._deletedAt = options?.deletedAt
    this._deletionReason = options?.deletionReason
  }

  // ============ Aggregate Type ============

  protected get aggregateType(): string {
    return 'User'
  }

  // ============ Getters ============

  get email(): Email {
    return this._email
  }

  get phone(): PhoneNumber | undefined {
    return this._phone
  }

  get role(): UserRole {
    return this._role
  }

  get status(): ProfileStatus {
    return this._status
  }

  get profile(): UserProfile {
    return { ...this._profile }
  }

  get preferences(): UserPreferences {
    return { ...this._preferences }
  }

  get onboarding(): OnboardingProgress {
    return { ...this._onboarding }
  }

  get studentData(): StudentData | undefined {
    return this._studentData ? { ...this._studentData } : undefined
  }

  get sponsorData(): SponsorData | undefined {
    return this._sponsorData ? { ...this._sponsorData } : undefined
  }

  get universityData(): UniversityData | undefined {
    return this._universityData ? { ...this._universityData } : undefined
  }

  get lastLoginAt(): Date | undefined {
    return this._lastLoginAt
  }

  get createdAt(): Date {
    return this._createdAt
  }

  get updatedAt(): Date {
    return this._updatedAt
  }

  get fullName(): string {
    const { firstName, lastName } = this._profile
    if (firstName && lastName) return `${firstName} ${lastName}`
    if (firstName) return firstName
    if (lastName) return lastName
    return this._email.localPart
  }

  get isOnboardingComplete(): boolean {
    return this._onboarding.completedAt !== undefined
  }

  get isActive(): boolean {
    return this._status.isActive()
  }

  get isSuspended(): boolean {
    return this._status.isSuspended()
  }

  get has2FA(): boolean {
    return this._preferences.twoFactorEnabled
  }

  // ============ Factory Methods ============

  /**
   * Register a new user
   */
  static register(props: CreateUserProps): Result<User, ValidationError> {
    const id = props.id ?? UserId.fromTrusted(crypto.randomUUID())
    const now = new Date()

    const defaultPreferences: UserPreferences = {
      emailNotifications: true,
      smsNotifications: false,
      marketingEmails: true,
      twoFactorEnabled: false,
    }

    const defaultOnboarding: OnboardingProgress = {
      emailVerified: false,
      profileCompleted: false,
      phoneVerified: false,
      identityVerified: false,
      roleSpecificCompleted: false,
    }

    // Initialize role-specific data
    let studentData: StudentData | undefined
    let sponsorData: SponsorData | undefined

    if (props.role.isStudent()) {
      studentData = {
        referralCode: props.referralCode,
      }
    } else if (props.role.isSponsor()) {
      sponsorData = {
        kycStatus: 'pending',
      }
    }

    const user = new User(
      id,
      props.email,
      props.role,
      ProfileStatus.pending(),
      {},
      defaultPreferences,
      defaultOnboarding,
      1,
      now,
      now,
      {
        studentData,
        sponsorData,
      }
    )

    // Raise registration event
    user.addDomainEvent(
      new UserRegisteredEvent({
        aggregateId: id.value,
        aggregateType: 'User',
        version: user.version,
        email: props.email.value,
        role: props.role.value,
        referralCode: props.referralCode,
      })
    )

    return Result.ok(user)
  }

  /**
   * Reconstitute from persistence
   */
  static fromState(state: UserState): Result<User, ValidationError> {
    const emailResult = Email.create(state.email)
    if (!Result.isOk(emailResult)) {
      return Result.fail(emailResult.error)
    }

    const roleResult = UserRole.create(state.role)
    if (!Result.isOk(roleResult)) {
      return Result.fail(roleResult.error)
    }

    const statusResult = ProfileStatus.create(state.status)
    if (!Result.isOk(statusResult)) {
      return Result.fail(statusResult.error)
    }

    // Parse optional phone
    let phone: PhoneNumber | undefined
    if (state.phone) {
      const phoneResult = PhoneNumber.create(state.phone)
      if (Result.isOk(phoneResult)) {
        phone = phoneResult.value
      }
    }

    const user = new User(
      UserId.fromTrusted(state.id),
      emailResult.value,
      roleResult.value,
      statusResult.value,
      state.profile,
      state.preferences,
      state.onboarding,
      state.version,
      state.createdAt,
      state.updatedAt,
      {
        phone,
        studentData: state.studentData,
        sponsorData: state.sponsorData,
        universityData: state.universityData,
        lastLoginAt: state.lastLoginAt,
        suspendedUntil: state.suspendedUntil,
        suspensionReason: state.suspensionReason,
        deletedAt: state.deletedAt,
        deletionReason: state.deletionReason,
      }
    )

    return Result.ok(user)
  }

  // ============ Commands ============

  /**
   * Verify email address
   */
  verifyEmail(): Result<void, GenericDomainError> {
    if (this._onboarding.emailVerified) {
      return Result.fail(
        new GenericDomainError('User', 'Email already verified', ErrorCodes.CONFLICT)
      )
    }

    this._onboarding = {
      ...this._onboarding,
      emailVerified: true,
    }

    // Transition to onboarding status
    if (this._status.isPending()) {
      this._status = ProfileStatus.onboarding()
    }

    this.touch()
    this.addDomainEvent(
      new UserEmailVerifiedEvent({
        aggregateId: this._id.value,
        aggregateType: this.aggregateType,
        version: this.version,
        email: this._email.value,
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Update profile information
   */
  updateProfile(updates: Partial<UserProfile>): Result<void, GenericDomainError> {
    if (!this._status.canPerformActions && !this._status.isOnboarding()) {
      return Result.fail(
        new GenericDomainError(
          'User',
          'Cannot update profile in current status',
          ErrorCodes.FORBIDDEN
        )
      )
    }

    const previousProfile = { ...this._profile }
    const updatedFields: string[] = []

    for (const [key, value] of Object.entries(updates)) {
      if (value !== undefined) {
        (this._profile as Record<string, unknown>)[key] = value
        updatedFields.push(key)
      }
    }

    // Check if profile is now complete
    if (!this._onboarding.profileCompleted && this.isProfileComplete()) {
      this._onboarding = {
        ...this._onboarding,
        profileCompleted: true,
      }
    }

    this.touch()
    this.addDomainEvent(
      new UserProfileUpdatedEvent({
        aggregateId: this._id.value,
        aggregateType: this.aggregateType,
        version: this.version,
        updatedFields,
        previousValues: previousProfile,
      })
    )

    // Check if onboarding is complete
    this.checkOnboardingComplete()

    return Result.ok(undefined)
  }

  /**
   * Update phone number
   */
  updatePhone(phone: PhoneNumber): Result<void, GenericDomainError> {
    if (!this._status.canPerformActions && !this._status.isOnboarding()) {
      return Result.fail(
        new GenericDomainError(
          'User',
          'Cannot update phone in current status',
          ErrorCodes.FORBIDDEN
        )
      )
    }

    this._phone = phone
    this.touch()

    this.addDomainEvent(
      new UserProfileUpdatedEvent({
        aggregateId: this._id.value,
        aggregateType: this.aggregateType,
        version: this.version,
        updatedFields: ['phone'],
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Verify phone number
   */
  verifyPhone(): Result<void, GenericDomainError> {
    if (!this._phone) {
      return Result.fail(
        new GenericDomainError('User', 'No phone number to verify', ErrorCodes.VALIDATION_ERROR)
      )
    }

    if (this._onboarding.phoneVerified) {
      return Result.fail(
        new GenericDomainError('User', 'Phone already verified', ErrorCodes.CONFLICT)
      )
    }

    this._onboarding = {
      ...this._onboarding,
      phoneVerified: true,
    }

    this.touch()
    this.checkOnboardingComplete()

    return Result.ok(undefined)
  }

  /**
   * Mark identity as verified (via Dojah BVN/NIN)
   */
  markIdentityVerified(): Result<void, GenericDomainError> {
    if (this._onboarding.identityVerified) {
      return Result.fail(
        new GenericDomainError('User', 'Identity already verified', ErrorCodes.CONFLICT)
      )
    }

    this._onboarding = {
      ...this._onboarding,
      identityVerified: true,
    }

    this.touch()
    this.checkOnboardingComplete()

    return Result.ok(undefined)
  }

  /**
   * Update preferences
   */
  updatePreferences(
    updates: Partial<UserPreferences>
  ): Result<void, GenericDomainError> {
    if (!this._status.canPerformActions) {
      return Result.fail(
        new GenericDomainError(
          'User',
          'Cannot update preferences in current status',
          ErrorCodes.FORBIDDEN
        )
      )
    }

    const previousPrefs = { ...this._preferences }

    this._preferences = {
      ...this._preferences,
      ...updates,
    }

    this.touch()

    // Handle 2FA changes
    if (updates.twoFactorEnabled !== undefined) {
      if (updates.twoFactorEnabled && !previousPrefs.twoFactorEnabled) {
        this.addDomainEvent(
          new User2FAEnabledEvent({
            aggregateId: this._id.value,
            aggregateType: this.aggregateType,
            version: this.version,
            method: updates.twoFactorMethod ?? 'totp',
          })
        )
      } else if (!updates.twoFactorEnabled && previousPrefs.twoFactorEnabled) {
        this.addDomainEvent(
          new User2FADisabledEvent({
            aggregateId: this._id.value,
            aggregateType: this.aggregateType,
            version: this.version,
            disabledBy: this._id.value,
          })
        )
      }
    }

    return Result.ok(undefined)
  }

  /**
   * Change user role (admin action)
   */
  changeRole(
    newRole: UserRole,
    _changedBy: string,
    reason?: string
  ): Result<void, GenericDomainError> {
    if (this._role.equals(newRole)) {
      return Result.fail(
        new GenericDomainError('User', 'Already has this role', ErrorCodes.CONFLICT)
      )
    }

    const previousRole = this._role

    this._role = newRole

    // Reset role-specific data
    if (newRole.isStudent()) {
      this._studentData = {}
      this._sponsorData = undefined
      this._universityData = undefined
    } else if (newRole.isSponsor()) {
      this._studentData = undefined
      this._sponsorData = { kycStatus: 'pending' }
      this._universityData = undefined
    } else if (newRole.isUniversity()) {
      this._studentData = undefined
      this._sponsorData = undefined
      this._universityData = {
        institutionName: '',
        apiAccessEnabled: false,
      }
    }

    this.touch()
    this.addDomainEvent(
      new UserRoleChangedEvent({
        aggregateId: this._id.value,
        aggregateType: this.aggregateType,
        version: this.version,
        previousRole: previousRole.value,
        newRole: newRole.value,
        reason,
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Suspend user account
   */
  suspend(
    suspendedBy: string,
    reason: string,
    until?: Date
  ): Result<void, GenericDomainError> {
    const transitionResult = this._status.transitionTo(ProfileStatus.suspended())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(
        new GenericDomainError(
          'User',
          `Cannot suspend: ${transitionResult.error.message}`,
          ErrorCodes.INVALID_STATE_TRANSITION
        )
      )
    }

    this._status = transitionResult.value
    this._suspensionReason = reason
    this._suspendedUntil = until

    this.touch()
    this.addDomainEvent(
      new UserSuspendedEvent({
        aggregateId: this._id.value,
        aggregateType: this.aggregateType,
        version: this.version,
        reason,
        suspendedBy,
        suspendedUntil: until,
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Reactivate suspended account
   */
  reactivate(reactivatedBy: string, reason?: string): Result<void, GenericDomainError> {
    const transitionResult = this._status.transitionTo(ProfileStatus.active())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(
        new GenericDomainError(
          'User',
          `Cannot reactivate: ${transitionResult.error.message}`,
          ErrorCodes.INVALID_STATE_TRANSITION
        )
      )
    }

    this._status = transitionResult.value
    this._suspensionReason = undefined
    this._suspendedUntil = undefined

    this.touch()
    this.addDomainEvent(
      new UserReactivatedEvent({
        aggregateId: this._id.value,
        aggregateType: this.aggregateType,
        version: this.version,
        reactivatedBy,
        reason,
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Deactivate account (user-initiated)
   */
  deactivate(reason?: string, feedbackCategory?: string): Result<void, GenericDomainError> {
    const transitionResult = this._status.transitionTo(ProfileStatus.deactivated())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(
        new GenericDomainError(
          'User',
          `Cannot deactivate: ${transitionResult.error.message}`,
          ErrorCodes.INVALID_STATE_TRANSITION
        )
      )
    }

    this._status = transitionResult.value

    this.touch()
    this.addDomainEvent(
      new UserDeactivatedEvent({
        aggregateId: this._id.value,
        aggregateType: this.aggregateType,
        version: this.version,
        reason,
        feedbackCategory,
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Delete account (soft delete)
   */
  delete(
    deletedBy: string,
    reason?: string,
    dataRetentionDays: number = 30
  ): Result<void, GenericDomainError> {
    const transitionResult = this._status.transitionTo(ProfileStatus.deleted())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(
        new GenericDomainError(
          'User',
          `Cannot delete: ${transitionResult.error.message}`,
          ErrorCodes.INVALID_STATE_TRANSITION
        )
      )
    }

    this._status = transitionResult.value
    this._deletedAt = new Date()
    this._deletionReason = reason

    this.touch()
    this.addDomainEvent(
      new UserDeletedEvent({
        aggregateId: this._id.value,
        aggregateType: this.aggregateType,
        version: this.version,
        deletedBy,
        reason,
        dataRetentionDays,
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Record login event
   */
  recordLogin(metadata?: {
    ipAddress?: string
    userAgent?: string
    deviceId?: string
    location?: string
  }): Result<void, GenericDomainError> {
    if (!this._status.canLogin) {
      return Result.fail(
        new GenericDomainError('User', 'Account cannot login', ErrorCodes.FORBIDDEN)
      )
    }

    this._lastLoginAt = new Date()
    this.touch()

    this.addDomainEvent(
      new UserLoggedInEvent({
        aggregateId: this._id.value,
        aggregateType: this.aggregateType,
        version: this.version,
        ...metadata,
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Record logout event
   */
  recordLogout(sessionId?: string, reason?: 'manual' | 'timeout' | 'forced'): void {
    this.addDomainEvent(
      new UserLoggedOutEvent({
        aggregateId: this._id.value,
        aggregateType: this.aggregateType,
        version: this.version,
        sessionId,
        reason,
      })
    )
  }

  /**
   * Update student-specific data
   */
  updateStudentData(updates: Partial<StudentData>): Result<void, GenericDomainError> {
    if (!this._role.isStudent()) {
      return Result.fail(
        new GenericDomainError('User', 'Not a student account', ErrorCodes.FORBIDDEN)
      )
    }

    this._studentData = {
      ...this._studentData,
      ...updates,
    }

    this.touch()
    this.checkOnboardingComplete()

    return Result.ok(undefined)
  }

  /**
   * Update sponsor-specific data
   */
  updateSponsorData(updates: Partial<SponsorData>): Result<void, GenericDomainError> {
    if (!this._role.isSponsor()) {
      return Result.fail(
        new GenericDomainError('User', 'Not a sponsor account', ErrorCodes.FORBIDDEN)
      )
    }

    this._sponsorData = {
      kycStatus: 'pending',
      ...this._sponsorData,
      ...updates,
    }

    this.touch()
    this.checkOnboardingComplete()

    return Result.ok(undefined)
  }

  /**
   * Update university-specific data
   */
  updateUniversityData(updates: Partial<UniversityData>): Result<void, GenericDomainError> {
    if (!this._role.isUniversity()) {
      return Result.fail(
        new GenericDomainError('User', 'Not a university account', ErrorCodes.FORBIDDEN)
      )
    }

    this._universityData = {
      institutionName: '',
      apiAccessEnabled: false,
      ...this._universityData,
      ...updates,
    }

    this.touch()
    this.checkOnboardingComplete()

    return Result.ok(undefined)
  }

  // ============ Private Methods ============

  private touch(): void {
    this._updatedAt = new Date()
  }

  private isProfileComplete(): boolean {
    const { firstName, lastName } = this._profile
    return !!(firstName && lastName)
  }

  private isRoleSpecificComplete(): boolean {
    if (this._role.isStudent()) {
      return !!(
        this._studentData?.universityTarget &&
        this._studentData?.programOfStudy
      )
    }

    if (this._role.isSponsor()) {
      return !!(
        this._sponsorData?.relationshipToStudent &&
        this._sponsorData?.kycStatus !== 'pending'
      )
    }

    if (this._role.isUniversity()) {
      return !!(this._universityData?.institutionName)
    }

    return true
  }

  private checkOnboardingComplete(): void {
    if (this._onboarding.completedAt) return

    const isComplete =
      this._onboarding.emailVerified &&
      this._onboarding.profileCompleted &&
      this.isRoleSpecificComplete()

    if (isComplete) {
      this._onboarding = {
        ...this._onboarding,
        roleSpecificCompleted: true,
        completedAt: new Date(),
      }

      // Transition to active status
      if (this._status.isOnboarding()) {
        this._status = ProfileStatus.active()
      }

      this.addDomainEvent(
        new UserOnboardingCompletedEvent({
          aggregateId: this._id.value,
          aggregateType: this.aggregateType,
          version: this.version,
          role: this._role.value,
          completedSteps: this.getCompletedOnboardingSteps(),
        })
      )
    }
  }

  private getCompletedOnboardingSteps(): string[] {
    const steps: string[] = []
    if (this._onboarding.emailVerified) steps.push('email_verified')
    if (this._onboarding.profileCompleted) steps.push('profile_completed')
    if (this._onboarding.phoneVerified) steps.push('phone_verified')
    if (this._onboarding.identityVerified) steps.push('identity_verified')
    if (this._onboarding.roleSpecificCompleted) steps.push('role_specific_completed')
    return steps
  }

  // ============ Serialization ============

  toState(): UserState {
    return {
      id: this._id.value,
      version: this.version,
      createdAt: this._createdAt,
      updatedAt: this._updatedAt,
      email: this._email.value,
      phone: this._phone?.value,
      role: this._role.value,
      status: this._status.value,
      profile: this._profile,
      preferences: this._preferences,
      onboarding: this._onboarding,
      studentData: this._studentData,
      sponsorData: this._sponsorData,
      universityData: this._universityData,
      lastLoginAt: this._lastLoginAt,
      suspendedUntil: this._suspendedUntil,
      suspensionReason: this._suspensionReason,
      deletedAt: this._deletedAt,
      deletionReason: this._deletionReason,
    }
  }
}
