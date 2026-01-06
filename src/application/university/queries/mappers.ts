/**
 * University Query Mappers
 *
 * Functions to map domain entities to DTOs.
 */

import { Application } from '@/domain/university/aggregates/application'
import { Enrollment } from '@/domain/university/aggregates/enrollment'
import { Program } from '@/domain/university/entities/program'
import type {
  ApplicationDTO,
  ApplicationSummaryDTO,
  ApplicationNoteDTO,
  FundingRequirementDTO,
} from '../dto/application-dto'
import {
  getApplicationStatusLabel,
  getApplicationStatusColor,
  formatIntake,
  formatCurrency,
  calculateFundingProgress,
  calculateDaysUntilDeadline,
} from '../dto/application-dto'
import type {
  ProgramDTO,
  ProgramSummaryDTO,
} from '../dto/program-dto'
import {
  getProgramTypeLabel,
  getNextOpenDeadline,
} from '../dto/program-dto'
import type {
  EnrollmentDTO,
  EnrollmentSummaryDTO,
  FundingVerificationDTO,
} from '../dto/enrollment-dto'
import {
  getEnrollmentStatusLabel,
  getEnrollmentStatusColor,
  calculateVerificationCoverage,
} from '../dto/enrollment-dto'

/**
 * Map Application to full DTO
 */
export function mapApplicationToDTO(application: Application): ApplicationDTO {
  const intake = formatIntake(
    application.intake.season,
    application.intake.year
  )

  const fundingRequirement = application.fundingRequirement
    ? mapFundingRequirementToDTO(application.fundingRequirement)
    : null

  const verifiedFundsCents = application.verifiedFundsCents
  const requiredCents = fundingRequirement?.totalCents ?? 0

  return {
    id: application.id.value,
    studentId: application.studentId.value,
    universityId: application.universityId.value,
    programId: application.programId.value,
    intake,
    status: application.status.value,
    statusLabel: getApplicationStatusLabel(application.status.value),
    statusColor: getApplicationStatusColor(application.status.value),
    attachedDocumentIds: [...application.attachedDocumentIds],
    documentCount: application.documentCount,
    verifiedFundsCents,
    verifiedFundsFormatted: verifiedFundsCents !== null
      ? formatCurrency(verifiedFundsCents)
      : null,
    fundingRequirement,
    fundingGap: application.getFundingGapCents(),
    fundingProgress: calculateFundingProgress(verifiedFundsCents, requiredCents),
    notes: application.notes.map(mapNoteToDTO),
    submittedAt: application.submittedAt?.toISOString() ?? null,
    reviewStartedAt: application.reviewStartedAt?.toISOString() ?? null,
    reviewedBy: application.reviewedBy,
    decidedAt: application.decidedAt?.toISOString() ?? null,
    decisionReason: application.decisionReason,
    enrollmentDeadline: application.enrollmentDeadline?.toISOString() ?? null,
    conditions: application.conditions,
    createdAt: application.auditInfo.createdAt.toISOString(),
    updatedAt: application.auditInfo.updatedAt.toISOString(),
    canSubmit: application.canEdit && application.hasDocuments,
    canWithdraw: application.isPending,
    isDecided: application.isAccepted || application.isRejected,
    daysUntilDeadline: calculateDaysUntilDeadline(application.enrollmentDeadline),
  }
}

/**
 * Map Application to summary DTO
 */
export function mapApplicationToSummaryDTO(application: Application): ApplicationSummaryDTO {
  const intake = formatIntake(
    application.intake.season,
    application.intake.year
  )

  const verifiedFundsCents = application.verifiedFundsCents
  const requiredCents = application.fundingRequirement?.firstYearRequirementCents ?? 0

  return {
    id: application.id.value,
    studentId: application.studentId.value,
    universityId: application.universityId.value,
    programId: application.programId.value,
    intake,
    status: application.status.value,
    statusLabel: getApplicationStatusLabel(application.status.value),
    statusColor: getApplicationStatusColor(application.status.value),
    documentCount: application.documentCount,
    fundingProgress: calculateFundingProgress(verifiedFundsCents, requiredCents),
    submittedAt: application.submittedAt?.toISOString() ?? null,
    decidedAt: application.decidedAt?.toISOString() ?? null,
    createdAt: application.auditInfo.createdAt.toISOString(),
  }
}

/**
 * Map Program to full DTO
 */
export function mapProgramToDTO(program: Program): ProgramDTO {
  const fundingRequirement = mapFundingRequirementToDTO(program.fundingRequirement)

  const availableIntakes = program.availableIntakes.map(intake =>
    formatIntake(intake.season, intake.year)
  )

  const deadlinesMap = new Map<string, Date>()
  const deadlinesRecord: Record<string, string> = {}
  program.applicationDeadlines.forEach((date, key) => {
    deadlinesMap.set(key, date)
    deadlinesRecord[key] = date.toISOString()
  })

  const nextDeadline = getNextOpenDeadline(deadlinesMap, availableIntakes)
  const now = new Date()
  const hasOpenIntakes = availableIntakes.some(intake => {
    const deadline = deadlinesMap.get(intake.key)
    return !deadline || deadline > now
  })

  return {
    id: program.id.value,
    universityId: program.universityId.value,
    name: program.name,
    code: program.code,
    type: program.type.value,
    typeLabel: getProgramTypeLabel(program.type.value),
    department: program.department,
    description: program.description,
    fundingRequirement,
    availableIntakes,
    applicationDeadlines: deadlinesRecord,
    isActive: program.isActive,
    createdAt: program.createdAt.toISOString(),
    updatedAt: program.updatedAt.toISOString(),
    hasOpenIntakes,
    nextDeadline,
  }
}

/**
 * Map Program to summary DTO
 */
export function mapProgramToSummaryDTO(program: Program): ProgramSummaryDTO {
  const now = new Date()
  const hasOpenIntakes = program.availableIntakes.some(intake => {
    const key = `${intake.season}-${intake.year}`
    const deadline = program.applicationDeadlines.get(key)
    return !deadline || deadline > now
  })

  return {
    id: program.id.value,
    universityId: program.universityId.value,
    name: program.name,
    code: program.code,
    type: program.type.value,
    typeLabel: getProgramTypeLabel(program.type.value),
    department: program.department,
    tuitionFormatted: formatCurrency(program.fundingRequirement.tuitionCents),
    availableIntakeCount: program.availableIntakes.length,
    isActive: program.isActive,
    hasOpenIntakes,
  }
}

/**
 * Map Enrollment to full DTO
 */
export function mapEnrollmentToDTO(enrollment: Enrollment): EnrollmentDTO {
  const intake = formatIntake(
    enrollment.intake.season,
    enrollment.intake.year
  )

  const deferredTo = enrollment.deferredTo
    ? formatIntake(enrollment.deferredTo.season, enrollment.deferredTo.year)
    : null

  const fundingVerifications = enrollment.fundingVerifications.map(v =>
    mapFundingVerificationToDTO(v)
  )

  const totalVerifiedCents = enrollment.getTotalVerifiedFundsCents()

  return {
    id: enrollment.id.value,
    studentId: enrollment.studentId.value,
    universityId: enrollment.universityId.value,
    programId: enrollment.programId.value,
    applicationId: enrollment.applicationId.value,
    intake,
    status: enrollment.status.value,
    statusLabel: getEnrollmentStatusLabel(enrollment.status.value),
    statusColor: getEnrollmentStatusColor(enrollment.status.value),
    expectedGraduationDate: enrollment.expectedGraduationDate?.toISOString() ?? null,
    fundingVerifications,
    totalVerifiedCents,
    totalVerifiedFormatted: formatCurrency(totalVerifiedCents),
    activatedAt: enrollment.activatedAt?.toISOString() ?? null,
    completedAt: enrollment.completedAt?.toISOString() ?? null,
    withdrawnAt: enrollment.withdrawnAt?.toISOString() ?? null,
    deferredTo,
    suspensionReason: enrollment.suspensionReason,
    createdAt: enrollment.auditInfo.createdAt.toISOString(),
    updatedAt: enrollment.auditInfo.updatedAt.toISOString(),
    isActive: enrollment.isActive,
    canDefer: enrollment.isPending || enrollment.isActive,
    canWithdraw: !enrollment.isCompleted && !enrollment.isWithdrawn,
    needsFundingVerification: enrollment.isActive && fundingVerifications.length === 0,
  }
}

/**
 * Map Enrollment to summary DTO
 */
export function mapEnrollmentToSummaryDTO(enrollment: Enrollment): EnrollmentSummaryDTO {
  const intake = formatIntake(
    enrollment.intake.season,
    enrollment.intake.year
  )

  return {
    id: enrollment.id.value,
    studentId: enrollment.studentId.value,
    universityId: enrollment.universityId.value,
    programId: enrollment.programId.value,
    intake,
    status: enrollment.status.value,
    statusLabel: getEnrollmentStatusLabel(enrollment.status.value),
    statusColor: getEnrollmentStatusColor(enrollment.status.value),
    activatedAt: enrollment.activatedAt?.toISOString() ?? null,
    expectedGraduationDate: enrollment.expectedGraduationDate?.toISOString() ?? null,
    isActive: enrollment.isActive,
  }
}

/**
 * Map FundingRequirement to DTO
 */
function mapFundingRequirementToDTO(funding: {
  tuitionCents: number
  livingExpensesCents: number
  healthInsuranceCents: number
  booksCents: number
  transportationCents: number
  otherCents: number
  period: string
  programDurationMonths: number
  firstYearRequirementCents: number
}): FundingRequirementDTO {
  const periodLabels: Record<string, string> = {
    per_semester: 'Per Semester',
    per_year: 'Per Year',
    total: 'Total Program',
  }

  const totalCents = funding.tuitionCents +
    funding.livingExpensesCents +
    funding.healthInsuranceCents +
    funding.booksCents +
    funding.transportationCents +
    funding.otherCents

  return {
    tuitionCents: funding.tuitionCents,
    livingExpensesCents: funding.livingExpensesCents,
    healthInsuranceCents: funding.healthInsuranceCents,
    booksCents: funding.booksCents,
    transportationCents: funding.transportationCents,
    otherCents: funding.otherCents,
    totalCents,
    totalFormatted: formatCurrency(totalCents),
    period: funding.period as 'per_semester' | 'per_year' | 'total',
    periodLabel: periodLabels[funding.period] || funding.period,
    programDurationMonths: funding.programDurationMonths,
  }
}

/**
 * Map ApplicationNote to DTO
 */
function mapNoteToDTO(note: { id: string; content: string; authorId: string; createdAt: Date; isInternal: boolean }): ApplicationNoteDTO {
  return {
    id: note.id,
    content: note.content,
    createdBy: note.authorId,
    createdAt: note.createdAt.toISOString(),
    isInternal: note.isInternal,
  }
}

/**
 * Map FundingVerification to DTO
 */
function mapFundingVerificationToDTO(verification: {
  verificationId: string
  termCovered: string
  verifiedAmountCents: number
  requiredAmountCents: number
  verifiedAt: Date
}): FundingVerificationDTO {
  return {
    verificationId: verification.verificationId,
    termCovered: verification.termCovered,
    verifiedAmountCents: verification.verifiedAmountCents,
    verifiedAmountFormatted: formatCurrency(verification.verifiedAmountCents),
    requiredAmountCents: verification.requiredAmountCents,
    requiredAmountFormatted: formatCurrency(verification.requiredAmountCents),
    coverage: calculateVerificationCoverage(
      verification.verifiedAmountCents,
      verification.requiredAmountCents
    ),
    verifiedAt: verification.verifiedAt.toISOString(),
  }
}
