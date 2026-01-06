/**
 * Expected Student Entity
 *
 * Represents a pre-registered/expected student that a university
 * has added to their system before the student creates an account.
 * Used for matching incoming students with university records.
 */

import { v4 as uuidv4 } from 'uuid'
import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'
import { UniversityId } from '../value-objects/university-id'
import { ProgramId } from '../value-objects/program-id'
import { Intake } from '../value-objects/intake'

export type ExpectedStudentStatus = 'pending' | 'matched' | 'expired' | 'cancelled'

interface CreateExpectedStudentProps {
  universityId: UniversityId
  programId: ProgramId
  intake: Intake
  firstName: string
  lastName: string
  email: string
  studentId?: string
  expectedFundingCents?: number
  metadata?: Record<string, unknown>
}

interface ReconstituteProps {
  id: string
  universityId: UniversityId
  programId: ProgramId
  intake: Intake
  firstName: string
  lastName: string
  email: string
  studentId: string | null
  expectedFundingCents: number | null
  matchedUserId: string | null
  status: ExpectedStudentStatus
  metadata: Record<string, unknown>
  createdAt: Date
  updatedAt: Date
  matchedAt: Date | null
}

export class ExpectedStudent {
  private readonly _id: string
  private readonly _universityId: UniversityId
  private readonly _programId: ProgramId
  private readonly _intake: Intake
  private _firstName: string
  private _lastName: string
  private _email: string
  private _studentId: string | null
  private _expectedFundingCents: number | null
  private _matchedUserId: string | null
  private _status: ExpectedStudentStatus
  private _metadata: Record<string, unknown>
  private readonly _createdAt: Date
  private _updatedAt: Date
  private _matchedAt: Date | null

  private constructor(
    id: string,
    props: {
      universityId: UniversityId
      programId: ProgramId
      intake: Intake
      firstName: string
      lastName: string
      email: string
      studentId: string | null
      expectedFundingCents: number | null
      matchedUserId: string | null
      status: ExpectedStudentStatus
      metadata: Record<string, unknown>
      createdAt: Date
      updatedAt: Date
      matchedAt: Date | null
    }
  ) {
    this._id = id
    this._universityId = props.universityId
    this._programId = props.programId
    this._intake = props.intake
    this._firstName = props.firstName
    this._lastName = props.lastName
    this._email = props.email
    this._studentId = props.studentId
    this._expectedFundingCents = props.expectedFundingCents
    this._matchedUserId = props.matchedUserId
    this._status = props.status
    this._metadata = props.metadata
    this._createdAt = props.createdAt
    this._updatedAt = props.updatedAt
    this._matchedAt = props.matchedAt
  }

  // Getters
  get id(): string { return this._id }
  get universityId(): UniversityId { return this._universityId }
  get programId(): ProgramId { return this._programId }
  get intake(): Intake { return this._intake }
  get firstName(): string { return this._firstName }
  get lastName(): string { return this._lastName }
  get email(): string { return this._email }
  get studentId(): string | null { return this._studentId }
  get expectedFundingCents(): number | null { return this._expectedFundingCents }
  get matchedUserId(): string | null { return this._matchedUserId }
  get status(): ExpectedStudentStatus { return this._status }
  get metadata(): Readonly<Record<string, unknown>> { return this._metadata }
  get createdAt(): Date { return this._createdAt }
  get updatedAt(): Date { return this._updatedAt }
  get matchedAt(): Date | null { return this._matchedAt }

  get fullName(): string {
    return `${this._firstName} ${this._lastName}`
  }

  get normalizedEmail(): string {
    return this._email.toLowerCase().trim()
  }

  get isPending(): boolean {
    return this._status === 'pending'
  }

  get isMatched(): boolean {
    return this._status === 'matched'
  }

  static create(props: CreateExpectedStudentProps): Result<ExpectedStudent, ValidationError> {
    // Validate names
    if (!props.firstName || props.firstName.trim().length < 1) {
      return Result.fail(
        new ValidationError('ExpectedStudent', 'First name is required')
      )
    }

    if (!props.lastName || props.lastName.trim().length < 1) {
      return Result.fail(
        new ValidationError('ExpectedStudent', 'Last name is required')
      )
    }

    // Validate email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!props.email || !emailRegex.test(props.email)) {
      return Result.fail(
        new ValidationError('ExpectedStudent', 'Valid email is required')
      )
    }

    const now = new Date()
    const student = new ExpectedStudent(uuidv4(), {
      universityId: props.universityId,
      programId: props.programId,
      intake: props.intake,
      firstName: props.firstName.trim(),
      lastName: props.lastName.trim(),
      email: props.email.toLowerCase().trim(),
      studentId: props.studentId?.trim() ?? null,
      expectedFundingCents: props.expectedFundingCents ?? null,
      matchedUserId: null,
      status: 'pending',
      metadata: props.metadata ?? {},
      createdAt: now,
      updatedAt: now,
      matchedAt: null,
    })

    return Result.ok(student)
  }

  static reconstitute(props: ReconstituteProps): ExpectedStudent {
    return new ExpectedStudent(props.id, props)
  }

  // Commands
  matchWithUser(userId: string): Result<void, ValidationError> {
    if (this._status !== 'pending') {
      return Result.fail(
        new ValidationError('ExpectedStudent', `Cannot match: current status is ${this._status}`)
      )
    }

    this._matchedUserId = userId
    this._status = 'matched'
    this._matchedAt = new Date()
    this._updatedAt = new Date()
    return Result.ok(undefined)
  }

  updateDetails(updates: {
    firstName?: string
    lastName?: string
    email?: string
    studentId?: string
    expectedFundingCents?: number
  }): Result<void, ValidationError> {
    if (this._status === 'matched') {
      return Result.fail(
        new ValidationError('ExpectedStudent', 'Cannot update matched student')
      )
    }

    if (updates.firstName !== undefined) {
      if (updates.firstName.trim().length < 1) {
        return Result.fail(
          new ValidationError('ExpectedStudent', 'First name cannot be empty')
        )
      }
      this._firstName = updates.firstName.trim()
    }

    if (updates.lastName !== undefined) {
      if (updates.lastName.trim().length < 1) {
        return Result.fail(
          new ValidationError('ExpectedStudent', 'Last name cannot be empty')
        )
      }
      this._lastName = updates.lastName.trim()
    }

    if (updates.email !== undefined) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (!emailRegex.test(updates.email)) {
        return Result.fail(
          new ValidationError('ExpectedStudent', 'Invalid email format')
        )
      }
      this._email = updates.email.toLowerCase().trim()
    }

    if (updates.studentId !== undefined) {
      this._studentId = updates.studentId.trim() || null
    }

    if (updates.expectedFundingCents !== undefined) {
      this._expectedFundingCents = updates.expectedFundingCents
    }

    this._updatedAt = new Date()
    return Result.ok(undefined)
  }

  markExpired(): void {
    if (this._status === 'pending') {
      this._status = 'expired'
      this._updatedAt = new Date()
    }
  }

  cancel(): void {
    if (this._status === 'pending') {
      this._status = 'cancelled'
      this._updatedAt = new Date()
    }
  }

  // Queries
  matchesEmail(email: string): boolean {
    return this.normalizedEmail === email.toLowerCase().trim()
  }

  matchesName(firstName: string, lastName: string): boolean {
    const normalizedFirst = firstName.toLowerCase().trim()
    const normalizedLast = lastName.toLowerCase().trim()
    return (
      this._firstName.toLowerCase() === normalizedFirst &&
      this._lastName.toLowerCase() === normalizedLast
    )
  }

  /**
   * Calculate match confidence with a given user.
   * Returns 0-100 score.
   */
  calculateMatchConfidence(user: {
    email: string
    firstName: string
    lastName: string
  }): number {
    let score = 0

    // Email match is strongest indicator
    if (this.matchesEmail(user.email)) {
      score += 60
    }

    // Name match adds confidence
    if (this.matchesName(user.firstName, user.lastName)) {
      score += 30
    } else {
      // Partial name match
      if (this._firstName.toLowerCase() === user.firstName.toLowerCase().trim()) {
        score += 10
      }
      if (this._lastName.toLowerCase() === user.lastName.toLowerCase().trim()) {
        score += 10
      }
    }

    // Email domain match (for university emails)
    const expectedDomain = this._email.split('@')[1]
    const userDomain = user.email.split('@')[1]
    if (expectedDomain === userDomain && score < 100) {
      score += 10
    }

    return Math.min(100, score)
  }

  toJSON(): Record<string, unknown> {
    return {
      id: this._id,
      universityId: this._universityId.value,
      programId: this._programId.value,
      intake: this._intake.toJSON(),
      firstName: this._firstName,
      lastName: this._lastName,
      fullName: this.fullName,
      email: this._email,
      studentId: this._studentId,
      expectedFundingCents: this._expectedFundingCents,
      matchedUserId: this._matchedUserId,
      status: this._status,
      metadata: this._metadata,
      isPending: this.isPending,
      isMatched: this.isMatched,
      createdAt: this._createdAt.toISOString(),
      updatedAt: this._updatedAt.toISOString(),
      matchedAt: this._matchedAt?.toISOString() ?? null,
    }
  }
}
