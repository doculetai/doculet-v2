/**
 * Student Mapper
 *
 * Maps between Student aggregate and Supabase profiles table.
 * Student data is stored in the profiles.student_data JSONB column.
 *
 * Note: StudentId = UserId (a student is a user with role='student')
 */

import { Student } from '@/domain/student'
import type {
  StudentState,
  FinancialProfile,
  VerificationProgress,
  ApplicationHistoryEntry,
} from '@/domain/student/aggregates/student'
import { Result } from '@/domain/shared/types'
import type { StudentStatusType } from '@/domain/student/value-objects/student-status'
import type { AcademicLevelType } from '@/domain/student/value-objects/academic-level'
import type { StudyModeType } from '@/domain/student/value-objects/study-mode'

/**
 * Profile row for student persistence
 */
export interface StudentProfileRow {
  id: string
  email: string
  role: 'student'
  status: string
  first_name: string | null
  last_name: string | null
  version: number
  created_at: string
  updated_at: string
  student_data: StudentDataJson | null
}

/**
 * JSON structure for student_data JSONB column
 */
export interface StudentDataJson {
  status: StudentStatusType
  targetUniversity?: string
  targetProgram?: string
  intakeYear?: number
  academicLevel?: AcademicLevelType
  studyMode?: StudyModeType
  financialProfile: FinancialProfile
  verificationProgress: VerificationProgress
  applicationHistory: ApplicationHistoryEntry[]
  documentIds: string[]
  sponsorshipIds: string[]
  currentEnrollmentId?: string
  graduatedAt?: string
  notes?: string
}

/**
 * Default financial profile
 */
const DEFAULT_FINANCIAL_PROFILE: FinancialProfile = {
  currency: 'USD',
}

/**
 * Default verification progress
 */
const DEFAULT_VERIFICATION_PROGRESS: VerificationProgress = {
  identityVerified: false,
  documentsVerified: false,
  academicVerified: false,
  financialVerified: false,
  completedSteps: [],
}

/**
 * Mapper for Student aggregate
 */
export class StudentMapper {
  /**
   * Convert database row to domain aggregate state
   */
  static toState(row: StudentProfileRow): StudentState {
    const data = row.student_data || {} as StudentDataJson

    // Parse dates from strings
    const verificationProgress: VerificationProgress = {
      ...DEFAULT_VERIFICATION_PROGRESS,
      ...data.verificationProgress,
      identityVerifiedAt: data.verificationProgress?.identityVerifiedAt
        ? new Date(data.verificationProgress.identityVerifiedAt as unknown as string)
        : undefined,
      documentsVerifiedAt: data.verificationProgress?.documentsVerifiedAt
        ? new Date(data.verificationProgress.documentsVerifiedAt as unknown as string)
        : undefined,
      academicVerifiedAt: data.verificationProgress?.academicVerifiedAt
        ? new Date(data.verificationProgress.academicVerifiedAt as unknown as string)
        : undefined,
      financialVerifiedAt: data.verificationProgress?.financialVerifiedAt
        ? new Date(data.verificationProgress.financialVerifiedAt as unknown as string)
        : undefined,
    }

    // Parse application history dates
    const applicationHistory: ApplicationHistoryEntry[] = (data.applicationHistory || []).map(
      (entry) => ({
        ...entry,
        appliedAt: new Date(entry.appliedAt as unknown as string),
        decidedAt: entry.decidedAt ? new Date(entry.decidedAt as unknown as string) : undefined,
      })
    )

    return {
      id: row.id,
      version: row.version || 1,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
      status: data.status || 'pending',
      targetUniversity: data.targetUniversity,
      targetProgram: data.targetProgram,
      intakeYear: data.intakeYear,
      academicLevel: data.academicLevel,
      studyMode: data.studyMode,
      financialProfile: data.financialProfile || DEFAULT_FINANCIAL_PROFILE,
      verificationProgress,
      applicationHistory,
      documentIds: data.documentIds || [],
      sponsorshipIds: data.sponsorshipIds || [],
      currentEnrollmentId: data.currentEnrollmentId,
      graduatedAt: data.graduatedAt ? new Date(data.graduatedAt) : undefined,
      notes: data.notes,
    }
  }

  /**
   * Convert database row to domain aggregate
   */
  static toDomain(row: StudentProfileRow): Student | null {
    const state = this.toState(row)
    const result = Student.fromState(state)

    if (!Result.isOk(result)) {
      console.error('Failed to reconstitute Student:', result.error.message)
      return null
    }

    return result.value
  }

  /**
   * Convert domain aggregate to student_data JSON
   */
  static toStudentDataJson(aggregate: Student): StudentDataJson {
    const state = aggregate.toState()

    // Serialize verification progress with ISO date strings
    const verificationProgress: VerificationProgress = {
      ...state.verificationProgress,
    }

    // Serialize application history with ISO date strings
    const applicationHistory = state.applicationHistory.map((entry) => ({
      ...entry,
      appliedAt: entry.appliedAt,
      decidedAt: entry.decidedAt,
    }))

    return {
      status: state.status,
      targetUniversity: state.targetUniversity,
      targetProgram: state.targetProgram,
      intakeYear: state.intakeYear,
      academicLevel: state.academicLevel,
      studyMode: state.studyMode,
      financialProfile: state.financialProfile,
      verificationProgress,
      applicationHistory,
      documentIds: [...state.documentIds],
      sponsorshipIds: [...state.sponsorshipIds],
      currentEnrollmentId: state.currentEnrollmentId,
      graduatedAt: state.graduatedAt?.toISOString(),
      notes: state.notes,
    }
  }

  /**
   * Convert domain aggregate to database update data
   * Only updates student_data and version, keeping other profile fields intact
   */
  static toUpdate(aggregate: Student): {
    student_data: StudentDataJson
    version: number
    updated_at: string
  } {
    return {
      student_data: this.toStudentDataJson(aggregate),
      version: aggregate.version,
      updated_at: new Date().toISOString(),
    }
  }

  /**
   * Convert domain aggregate to insert data for a new student
   * This creates the initial student_data when a user registers as student
   */
  static toInsertStudentData(aggregate: Student): StudentDataJson {
    return this.toStudentDataJson(aggregate)
  }

  /**
   * Extract student status from persistence data
   */
  static getStatus(row: StudentProfileRow): StudentStatusType {
    return row.student_data?.status || 'pending'
  }

  /**
   * Check if profile row represents a student
   */
  static isStudent(row: { role: string }): boolean {
    return row.role === 'student'
  }

  /**
   * Create empty student data for a new student registration
   */
  static createEmptyStudentData(): StudentDataJson {
    return {
      status: 'pending',
      financialProfile: DEFAULT_FINANCIAL_PROFILE,
      verificationProgress: DEFAULT_VERIFICATION_PROGRESS,
      applicationHistory: [],
      documentIds: [],
      sponsorshipIds: [],
    }
  }
}
