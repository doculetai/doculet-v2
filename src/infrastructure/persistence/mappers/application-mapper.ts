/**
 * Application Mapper
 *
 * Maps between Application aggregate and Supabase applications table.
 */

import { Application } from '@/domain/university/aggregates/application'
import { ApplicationId } from '@/domain/university/value-objects/application-id'
import { UniversityId } from '@/domain/university/value-objects/university-id'
import { ProgramId } from '@/domain/university/value-objects/program-id'
import { ApplicationStatus } from '@/domain/university/value-objects/application-status'
import { Intake, type IntakeSeason } from '@/domain/university/value-objects/intake'
import { FundingRequirement, type FundingPeriod } from '@/domain/university/value-objects/funding-requirement'
import { ApplicationNote } from '@/domain/university/entities/application-note'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { Result } from '@/domain/shared/types'
import type { AuditInfo } from '@/domain/shared/entities/aggregate-root'

/**
 * JSON structure for funding requirement in database
 */
interface FundingRequirementJson {
  tuitionCents: number
  livingExpensesCents: number
  healthInsuranceCents: number
  booksCents: number
  transportationCents: number
  otherCents: number
  period: string
  programDurationMonths: number
}

/**
 * JSON structure for application notes in database
 */
interface ApplicationNoteJson {
  id: string
  applicationId: string
  authorId: string
  authorName: string
  content: string
  visibility: 'internal' | 'external'
  type: 'comment' | 'decision' | 'request' | 'response'
  parentNoteId: string | null
  createdAt: string
  updatedAt: string
}

/**
 * Database row type for applications table
 */
export interface ApplicationPersistenceData {
  id: string
  student_id: string
  university_id: string
  program_id: string
  intake_season: string
  intake_year: number
  status: string
  attached_document_ids: string[]
  verified_funds_cents: number | null
  funding_requirement: FundingRequirementJson | null
  notes: ApplicationNoteJson[] | null
  submitted_at: string | null
  review_started_at: string | null
  reviewed_by: string | null
  decided_at: string | null
  decision_reason: string | null
  enrollment_deadline: string | null
  conditions: string | null
  created_at: string
  updated_at: string
  created_by: string | null
  updated_by: string | null
  version: number
}

/**
 * Mapper for Application aggregate
 */
export class ApplicationMapper {
  /**
   * Convert database row to domain aggregate
   */
  static toDomain(row: ApplicationPersistenceData): Application | null {
    // Create IDs
    const id = ApplicationId.fromTrusted(row.id)
    const studentId = UserId.fromString(row.student_id)
    const universityId = UniversityId.fromTrusted(row.university_id)
    const programId = ProgramId.fromTrusted(row.program_id)

    // Create intake
    const intakeResult = Intake.create({
      season: row.intake_season as IntakeSeason,
      year: row.intake_year,
    })
    if (!Result.isOk(intakeResult)) {
      console.error('Failed to create Intake:', intakeResult.error.message)
      return null
    }

    // Create status
    const statusResult = ApplicationStatus.create(row.status)
    if (!Result.isOk(statusResult)) {
      console.error('Failed to create ApplicationStatus:', statusResult.error.message)
      return null
    }

    // Create funding requirement if present
    let fundingRequirement: FundingRequirement | null = null
    if (row.funding_requirement) {
      const fr = row.funding_requirement
      const frResult = FundingRequirement.create({
        tuitionCentsUSD: fr.tuitionCents,
        livingExpensesCentsUSD: fr.livingExpensesCents,
        healthInsuranceCentsUSD: fr.healthInsuranceCents,
        booksCentsUSD: fr.booksCents,
        transportationCentsUSD: fr.transportationCents,
        otherCentsUSD: fr.otherCents,
        period: fr.period as FundingPeriod,
        programDurationMonths: fr.programDurationMonths,
      })
      if (Result.isOk(frResult)) {
        fundingRequirement = frResult.value
      }
    }

    // Map notes
    const notes = this.mapNotesToDomain(row.notes, id)

    // Build audit info
    const auditInfo: AuditInfo = {
      createdAt: new Date(row.created_at),
      createdBy: row.created_by || row.student_id,
      updatedAt: new Date(row.updated_at),
      updatedBy: row.updated_by || row.student_id,
    }

    // Reconstitute aggregate
    return Application.reconstitute({
      id,
      studentId,
      universityId,
      programId,
      intake: intakeResult.value,
      status: statusResult.value,
      attachedDocumentIds: row.attached_document_ids || [],
      verifiedFundsCents: row.verified_funds_cents,
      fundingRequirement,
      notes,
      submittedAt: row.submitted_at ? new Date(row.submitted_at) : null,
      reviewStartedAt: row.review_started_at ? new Date(row.review_started_at) : null,
      reviewedBy: row.reviewed_by,
      decidedAt: row.decided_at ? new Date(row.decided_at) : null,
      decisionReason: row.decision_reason,
      enrollmentDeadline: row.enrollment_deadline ? new Date(row.enrollment_deadline) : null,
      conditions: row.conditions,
      auditInfo,
      version: row.version || 0,
    })
  }

  /**
   * Map notes JSON to domain entities
   */
  private static mapNotesToDomain(notesJson: ApplicationNoteJson[] | null, applicationId: ApplicationId): ApplicationNote[] {
    if (!notesJson || notesJson.length === 0) return []

    return notesJson
      .map((noteJson) => {
        return ApplicationNote.reconstitute({
          id: noteJson.id,
          applicationId,
          authorId: noteJson.authorId,
          authorName: noteJson.authorName,
          content: noteJson.content,
          visibility: noteJson.visibility,
          type: noteJson.type,
          parentNoteId: noteJson.parentNoteId,
          createdAt: new Date(noteJson.createdAt),
          updatedAt: new Date(noteJson.updatedAt),
        })
      })
  }

  /**
   * Convert domain aggregate to database row for insert
   */
  static toInsert(application: Application): Omit<ApplicationPersistenceData, 'created_at' | 'updated_at' | 'version'> {
    return {
      id: application.id.value,
      student_id: application.studentId.value,
      university_id: application.universityId.value,
      program_id: application.programId.value,
      intake_season: application.intake.season,
      intake_year: application.intake.year,
      status: application.status.value,
      attached_document_ids: [...application.attachedDocumentIds],
      verified_funds_cents: application.verifiedFundsCents,
      funding_requirement: application.fundingRequirement
        ? this.mapFundingRequirementToJson(application.fundingRequirement)
        : null,
      notes: this.mapNotesToJson(application.notes),
      submitted_at: application.submittedAt?.toISOString() ?? null,
      review_started_at: application.reviewStartedAt?.toISOString() ?? null,
      reviewed_by: application.reviewedBy,
      decided_at: application.decidedAt?.toISOString() ?? null,
      decision_reason: application.decisionReason,
      enrollment_deadline: application.enrollmentDeadline?.toISOString() ?? null,
      conditions: application.conditions,
      created_by: application.auditInfo.createdBy ?? null,
      updated_by: application.auditInfo.updatedBy ?? null,
    }
  }

  /**
   * Convert domain aggregate to database row for update
   */
  static toUpdate(application: Application): Partial<ApplicationPersistenceData> {
    return {
      status: application.status.value,
      attached_document_ids: [...application.attachedDocumentIds],
      verified_funds_cents: application.verifiedFundsCents,
      funding_requirement: application.fundingRequirement
        ? this.mapFundingRequirementToJson(application.fundingRequirement)
        : null,
      notes: this.mapNotesToJson(application.notes),
      submitted_at: application.submittedAt?.toISOString() ?? null,
      review_started_at: application.reviewStartedAt?.toISOString() ?? null,
      reviewed_by: application.reviewedBy,
      decided_at: application.decidedAt?.toISOString() ?? null,
      decision_reason: application.decisionReason,
      enrollment_deadline: application.enrollmentDeadline?.toISOString() ?? null,
      conditions: application.conditions,
      updated_by: application.auditInfo.updatedBy,
    }
  }

  /**
   * Convert FundingRequirement to JSON for storage
   */
  private static mapFundingRequirementToJson(fr: FundingRequirement): FundingRequirementJson {
    return {
      tuitionCents: fr.tuitionCents,
      livingExpensesCents: fr.livingExpensesCents,
      healthInsuranceCents: fr.healthInsuranceCents,
      booksCents: fr.booksCents,
      transportationCents: fr.transportationCents,
      otherCents: fr.otherCents,
      period: fr.period,
      programDurationMonths: fr.programDurationMonths,
    }
  }

  /**
   * Convert ApplicationNote[] to JSON for storage
   */
  private static mapNotesToJson(notes: readonly ApplicationNote[]): ApplicationNoteJson[] | null {
    if (notes.length === 0) return null

    return notes.map((note) => ({
      id: note.id,
      applicationId: note.applicationId.value,
      authorId: note.authorId,
      authorName: note.authorName,
      content: note.content,
      visibility: note.visibility,
      type: note.type,
      parentNoteId: note.parentNoteId,
      createdAt: note.createdAt.toISOString(),
      updatedAt: note.updatedAt.toISOString(),
    }))
  }
}
