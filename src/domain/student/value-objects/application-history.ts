/**
 * ApplicationHistory Value Object
 *
 * Tracks a student's application history across institutions.
 * Contains summary information about each application.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

export const APPLICATION_STATUSES = [
  'draft',          // Application started but not submitted
  'submitted',      // Application submitted to institution
  'under_review',   // Institution is reviewing application
  'documents_requested', // Additional documents requested
  'interview_scheduled', // Interview scheduled
  'accepted',       // Application accepted
  'rejected',       // Application rejected
  'withdrawn',      // Student withdrew application
  'deferred',       // Admission deferred to future term
  'waitlisted',     // Student on waitlist
  'enrolled',       // Student has enrolled
] as const

export type ApplicationStatusType = (typeof APPLICATION_STATUSES)[number]

interface ApplicationSummary {
  readonly applicationId: string
  readonly institutionId: string
  readonly institutionName: string
  readonly programName: string
  readonly status: ApplicationStatusType
  readonly submittedAt: Date | null
  readonly updatedAt: Date
  readonly intakeYear: number
  readonly intakeSemester: string
  readonly isActive: boolean
}

interface ApplicationHistoryProps {
  applications: readonly ApplicationSummary[]
}

export class ApplicationHistory {
  private readonly _applications: readonly ApplicationSummary[]

  private constructor(props: ApplicationHistoryProps) {
    this._applications = props.applications
  }

  get applications(): readonly ApplicationSummary[] {
    return this._applications
  }

  /**
   * Get total number of applications
   */
  get totalCount(): number {
    return this._applications.length
  }

  /**
   * Get number of active applications
   */
  get activeCount(): number {
    return this._applications.filter((a) => a.isActive).length
  }

  /**
   * Get number of accepted applications
   */
  get acceptedCount(): number {
    return this._applications.filter((a) => a.status === 'accepted').length
  }

  /**
   * Get number of rejected applications
   */
  get rejectedCount(): number {
    return this._applications.filter((a) => a.status === 'rejected').length
  }

  /**
   * Get number of pending applications (submitted but not decided)
   */
  get pendingCount(): number {
    return this._applications.filter((a) =>
      ['submitted', 'under_review', 'documents_requested', 'interview_scheduled', 'waitlisted'].includes(
        a.status
      )
    ).length
  }

  /**
   * Check if student has any accepted applications
   */
  get hasAcceptance(): boolean {
    return this.acceptedCount > 0
  }

  /**
   * Check if student has enrolled anywhere
   */
  get hasEnrolled(): boolean {
    return this._applications.some((a) => a.status === 'enrolled')
  }

  /**
   * Get the most recent application
   */
  get mostRecentApplication(): ApplicationSummary | null {
    if (this._applications.length === 0) {
      return null
    }

    const sorted = [...this._applications].sort(
      (a, b) => b.updatedAt.getTime() - a.updatedAt.getTime()
    )
    return sorted[0] ?? null
  }

  /**
   * Create a new ApplicationHistory
   */
  static create(
    applications: readonly ApplicationSummary[]
  ): Result<ApplicationHistory, ValidationError> {
    if (!Array.isArray(applications)) {
      return Result.fail(new ValidationError('Applications must be an array', 'applications'))
    }

    // Validate each application
    for (const app of applications) {
      if (!app.applicationId || typeof app.applicationId !== 'string') {
        return Result.fail(
          new ValidationError('Each application must have a valid applicationId', 'applications')
        )
      }

      if (!app.institutionId || typeof app.institutionId !== 'string') {
        return Result.fail(
          new ValidationError('Each application must have a valid institutionId', 'applications')
        )
      }

      if (!app.institutionName || typeof app.institutionName !== 'string') {
        return Result.fail(
          new ValidationError('Each application must have an institution name', 'applications')
        )
      }

      if (!app.programName || typeof app.programName !== 'string') {
        return Result.fail(
          new ValidationError('Each application must have a program name', 'applications')
        )
      }

      if (!APPLICATION_STATUSES.includes(app.status)) {
        return Result.fail(
          new ValidationError(
            `Invalid application status: ${app.status}. Valid: ${APPLICATION_STATUSES.join(', ')}`,
            'applications'
          )
        )
      }

      if (!(app.updatedAt instanceof Date)) {
        return Result.fail(
          new ValidationError('Each application must have an updatedAt date', 'applications')
        )
      }
    }

    // Check for duplicate application IDs
    const appIds = applications.map((a) => a.applicationId)
    const uniqueIds = new Set(appIds)
    if (appIds.length !== uniqueIds.size) {
      return Result.fail(
        new ValidationError('Duplicate application IDs are not allowed', 'applications')
      )
    }

    return Result.ok(new ApplicationHistory({ applications }))
  }

  /**
   * Create from trusted source (database)
   */
  static fromTrusted(applications: readonly ApplicationSummary[]): ApplicationHistory {
    return new ApplicationHistory({ applications })
  }

  /**
   * Create an empty application history
   */
  static empty(): ApplicationHistory {
    return new ApplicationHistory({ applications: [] })
  }

  /**
   * Get application by ID
   */
  getApplication(applicationId: string): ApplicationSummary | undefined {
    return this._applications.find((a) => a.applicationId === applicationId)
  }

  /**
   * Get applications by status
   */
  getByStatus(status: ApplicationStatusType): readonly ApplicationSummary[] {
    return this._applications.filter((a) => a.status === status)
  }

  /**
   * Get applications by institution
   */
  getByInstitution(institutionId: string): readonly ApplicationSummary[] {
    return this._applications.filter((a) => a.institutionId === institutionId)
  }

  /**
   * Get active applications
   */
  getActiveApplications(): readonly ApplicationSummary[] {
    return this._applications.filter((a) => a.isActive)
  }

  /**
   * Get accepted applications
   */
  getAcceptedApplications(): readonly ApplicationSummary[] {
    return this.getByStatus('accepted')
  }

  /**
   * Get applications sorted by updated date (newest first)
   */
  getApplicationsSorted(): readonly ApplicationSummary[] {
    return [...this._applications].sort(
      (a, b) => b.updatedAt.getTime() - a.updatedAt.getTime()
    )
  }

  /**
   * Create a new history with an added application
   */
  withAddedApplication(
    application: ApplicationSummary
  ): Result<ApplicationHistory, ValidationError> {
    // Check for duplicate
    if (this._applications.some((a) => a.applicationId === application.applicationId)) {
      return Result.fail(
        new ValidationError('Application with this ID already exists', 'applicationId')
      )
    }

    return ApplicationHistory.create([...this._applications, application])
  }

  /**
   * Create a new history with an updated application
   */
  withUpdatedApplication(
    applicationId: string,
    updates: Partial<Omit<ApplicationSummary, 'applicationId'>>
  ): Result<ApplicationHistory, ValidationError> {
    const index = this._applications.findIndex((a) => a.applicationId === applicationId)
    if (index === -1) {
      return Result.fail(
        new ValidationError(`Application not found: ${applicationId}`, 'applicationId')
      )
    }

    const existingApp = this._applications[index]
    if (!existingApp) {
      return Result.fail(
        new ValidationError(`Application not found: ${applicationId}`, 'applicationId')
      )
    }

    const updatedApplications = [...this._applications]
    updatedApplications[index] = {
      ...existingApp,
      ...updates,
      applicationId, // Ensure ID is preserved
      updatedAt: new Date(),
    }

    return ApplicationHistory.create(updatedApplications)
  }

  /**
   * Create a new history with an application removed
   */
  withRemovedApplication(applicationId: string): ApplicationHistory {
    return new ApplicationHistory({
      applications: this._applications.filter((a) => a.applicationId !== applicationId),
    })
  }

  /**
   * Create a new history with application status updated
   */
  withApplicationStatus(
    applicationId: string,
    status: ApplicationStatusType
  ): Result<ApplicationHistory, ValidationError> {
    return this.withUpdatedApplication(applicationId, {
      status,
      isActive: !['rejected', 'withdrawn', 'enrolled'].includes(status),
    })
  }

  /**
   * Check if student has applied to an institution
   */
  hasAppliedTo(institutionId: string): boolean {
    return this._applications.some((a) => a.institutionId === institutionId)
  }

  /**
   * Check if student has active application to an institution
   */
  hasActiveApplicationTo(institutionId: string): boolean {
    return this._applications.some((a) => a.institutionId === institutionId && a.isActive)
  }

  /**
   * Get summary statistics
   */
  getSummary(): {
    total: number
    active: number
    accepted: number
    rejected: number
    pending: number
    withdrawn: number
    enrolled: number
  } {
    return {
      total: this.totalCount,
      active: this.activeCount,
      accepted: this.acceptedCount,
      rejected: this.rejectedCount,
      pending: this.pendingCount,
      withdrawn: this.getByStatus('withdrawn').length,
      enrolled: this.getByStatus('enrolled').length,
    }
  }

  equals(other: ApplicationHistory): boolean {
    if (this._applications.length !== other._applications.length) {
      return false
    }

    return this._applications.every((app, index) => {
      const otherApp = other._applications[index]
      if (!otherApp) return false
      return (
        app.applicationId === otherApp?.applicationId &&
        app.status === otherApp?.status
      )
    })
  }

  toString(): string {
    const summary = this.getSummary()
    return `${summary.total} applications (${summary.active} active, ${summary.accepted} accepted)`
  }

  toJSON(): {
    applications: readonly ApplicationSummary[]
    summary: ReturnType<ApplicationHistory['getSummary']>
  } {
    return {
      applications: this._applications,
      summary: this.getSummary(),
    }
  }
}

export type { ApplicationSummary }
