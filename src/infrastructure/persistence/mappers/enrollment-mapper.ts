/**
 * Enrollment Mapper
 *
 * Maps between Enrollment aggregate and Supabase enrollments table.
 */

import { Enrollment } from '@/domain/university/aggregates/enrollment'
import { EnrollmentId } from '@/domain/university/value-objects/enrollment-id'
import { ApplicationId } from '@/domain/university/value-objects/application-id'
import { UniversityId } from '@/domain/university/value-objects/university-id'
import { ProgramId } from '@/domain/university/value-objects/program-id'
import { EnrollmentStatus } from '@/domain/university/value-objects/enrollment-status'
import { Intake, type IntakeSeason } from '@/domain/university/value-objects/intake'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { Result } from '@/domain/shared/types'
import type { AuditInfo } from '@/domain/shared/entities/aggregate-root'

/**
 * JSON structure for funding verification in database
 */
interface FundingVerificationJson {
  verificationId: string
  termCovered: string
  verifiedAmountCents: number
  requiredAmountCents: number
  verifiedAt: string
}

/**
 * Database row type for enrollments table
 */
export interface EnrollmentPersistenceData {
  id: string
  student_id: string
  university_id: string
  program_id: string
  application_id: string
  intake_season: string
  intake_year: number
  status: string
  expected_graduation_date: string | null
  funding_verifications: FundingVerificationJson[] | null
  activated_at: string | null
  completed_at: string | null
  withdrawn_at: string | null
  deferred_to_season: string | null
  deferred_to_year: number | null
  suspension_reason: string | null
  created_at: string
  updated_at: string
  created_by: string | null
  updated_by: string | null
  version: number
}

/**
 * Mapper for Enrollment aggregate
 */
export class EnrollmentMapper {
  /**
   * Convert database row to domain aggregate
   */
  static toDomain(row: EnrollmentPersistenceData): Enrollment | null {
    // Create IDs
    const id = EnrollmentId.fromTrusted(row.id)
    const studentId = UserId.fromString(row.student_id)
    const universityId = UniversityId.fromTrusted(row.university_id)
    const programId = ProgramId.fromTrusted(row.program_id)
    const applicationId = ApplicationId.fromTrusted(row.application_id)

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
    const statusResult = EnrollmentStatus.create(row.status)
    if (!Result.isOk(statusResult)) {
      console.error('Failed to create EnrollmentStatus:', statusResult.error.message)
      return null
    }

    // Create deferred intake if present
    let deferredTo: Intake | null = null
    if (row.deferred_to_season && row.deferred_to_year) {
      const deferredResult = Intake.create({
        season: row.deferred_to_season as IntakeSeason,
        year: row.deferred_to_year,
      })
      if (Result.isOk(deferredResult)) {
        deferredTo = deferredResult.value
      }
    }

    // Map funding verifications
    const fundingVerifications = this.mapFundingVerificationsToDomain(row.funding_verifications)

    // Build audit info
    const auditInfo: AuditInfo = {
      createdAt: new Date(row.created_at),
      createdBy: row.created_by || row.student_id,
      updatedAt: new Date(row.updated_at),
      updatedBy: row.updated_by || row.student_id,
    }

    // Reconstitute aggregate
    return Enrollment.reconstitute({
      id,
      studentId,
      universityId,
      programId,
      applicationId,
      intake: intakeResult.value,
      status: statusResult.value,
      expectedGraduationDate: row.expected_graduation_date
        ? new Date(row.expected_graduation_date)
        : null,
      fundingVerifications,
      activatedAt: row.activated_at ? new Date(row.activated_at) : null,
      completedAt: row.completed_at ? new Date(row.completed_at) : null,
      withdrawnAt: row.withdrawn_at ? new Date(row.withdrawn_at) : null,
      deferredTo,
      suspensionReason: row.suspension_reason,
      auditInfo,
      version: row.version || 0,
    })
  }

  /**
   * Map funding verifications JSON to domain format
   */
  private static mapFundingVerificationsToDomain(
    json: FundingVerificationJson[] | null
  ): { verificationId: string; termCovered: string; verifiedAmountCents: number; requiredAmountCents: number; verifiedAt: Date }[] {
    if (!json || json.length === 0) return []

    return json.map((v) => ({
      verificationId: v.verificationId,
      termCovered: v.termCovered,
      verifiedAmountCents: v.verifiedAmountCents,
      requiredAmountCents: v.requiredAmountCents,
      verifiedAt: new Date(v.verifiedAt),
    }))
  }

  /**
   * Convert domain aggregate to database row for insert
   */
  static toInsert(enrollment: Enrollment): Omit<EnrollmentPersistenceData, 'created_at' | 'updated_at' | 'version'> {
    return {
      id: enrollment.id.value,
      student_id: enrollment.studentId.value,
      university_id: enrollment.universityId.value,
      program_id: enrollment.programId.value,
      application_id: enrollment.applicationId.value,
      intake_season: enrollment.intake.season,
      intake_year: enrollment.intake.year,
      status: enrollment.status.value,
      expected_graduation_date: enrollment.expectedGraduationDate?.toISOString() ?? null,
      funding_verifications: this.mapFundingVerificationsToJson(enrollment.fundingVerifications),
      activated_at: enrollment.activatedAt?.toISOString() ?? null,
      completed_at: enrollment.completedAt?.toISOString() ?? null,
      withdrawn_at: enrollment.withdrawnAt?.toISOString() ?? null,
      deferred_to_season: enrollment.deferredTo?.season ?? null,
      deferred_to_year: enrollment.deferredTo?.year ?? null,
      suspension_reason: enrollment.suspensionReason,
      created_by: enrollment.auditInfo.createdBy ?? null,
      updated_by: enrollment.auditInfo.updatedBy ?? null,
    }
  }

  /**
   * Convert domain aggregate to database row for update
   */
  static toUpdate(enrollment: Enrollment): Partial<EnrollmentPersistenceData> {
    return {
      intake_season: enrollment.intake.season,
      intake_year: enrollment.intake.year,
      status: enrollment.status.value,
      expected_graduation_date: enrollment.expectedGraduationDate?.toISOString() ?? null,
      funding_verifications: this.mapFundingVerificationsToJson(enrollment.fundingVerifications),
      activated_at: enrollment.activatedAt?.toISOString() ?? null,
      completed_at: enrollment.completedAt?.toISOString() ?? null,
      withdrawn_at: enrollment.withdrawnAt?.toISOString() ?? null,
      deferred_to_season: enrollment.deferredTo?.season ?? null,
      deferred_to_year: enrollment.deferredTo?.year ?? null,
      suspension_reason: enrollment.suspensionReason,
      updated_by: enrollment.auditInfo.updatedBy,
    }
  }

  /**
   * Convert funding verifications to JSON for storage
   */
  private static mapFundingVerificationsToJson(
    verifications: readonly { verificationId: string; termCovered: string; verifiedAmountCents: number; requiredAmountCents: number; verifiedAt: Date }[]
  ): FundingVerificationJson[] | null {
    if (verifications.length === 0) return null

    return verifications.map((v) => ({
      verificationId: v.verificationId,
      termCovered: v.termCovered,
      verifiedAmountCents: v.verifiedAmountCents,
      requiredAmountCents: v.requiredAmountCents,
      verifiedAt: v.verifiedAt.toISOString(),
    }))
  }
}
