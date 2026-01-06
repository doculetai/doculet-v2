/**
 * Combined Verification DTOs
 *
 * Read models for combined verification API responses.
 */

import type { VerificationModeType } from '@/domain/verification/value-objects/verification-mode'
import type { CombinedVerificationStatusType } from '@/domain/verification/value-objects/combined-verification-status'

/**
 * Verified document information
 */
export interface VerifiedDocumentDTO {
  id: string
  type: string
  amountCents: number
  currency: string
  verifiedAt: string | null
  status: string
}

/**
 * Mono balance verification information
 */
export interface MonoBalanceVerificationDTO {
  accountId: string
  bankName: string
  accountNumberMasked: string
  balanceCents: number
  currency: string
  lastSyncedAt: string | null
  tier: 'bank_confirmed'
  isIncluded: boolean
}

/**
 * Student financial status
 */
export interface StudentFinancialStatusDTO {
  documents: VerifiedDocumentDTO[]
  documentsTotalCents: number
  monoAccounts: MonoBalanceVerificationDTO[]
  monoTotalCents: number
  totalCents: number
  tier: 'document' | 'bank_confirmed' | 'mixed'
  monoIncluded: boolean
}

/**
 * Sponsor financial status
 */
export interface SponsorFinancialStatusDTO {
  sponsorId: string
  sponsorName: string
  documents: VerifiedDocumentDTO[]
  documentsTotalCents: number
  monoAccounts?: MonoBalanceVerificationDTO[]
  monoTotalCents: number
  totalCents: number
  commitmentCents: number | null
  tier: 'document' | 'bank_confirmed' | 'mixed'
}

/**
 * IPEDS comparison result
 */
export interface IPEDSComparisonDTO {
  university: {
    unitid: string
    name: string
    city: string
    state: string
    dataYear: number
  }
  requiredCOACents: number
  sufficiency: 'sufficient' | 'insufficient'
  gapCents: number
  coveragePercent: number
}

/**
 * Combined verification result
 */
export interface CombinedVerificationDTO {
  id: string
  studentId: string
  verificationMode: VerificationModeType
  status: CombinedVerificationStatusType
  universityIpedsId?: string
  universityName?: string
  student: StudentFinancialStatusDTO
  sponsors: SponsorFinancialStatusDTO[]
  combined: {
    totalVerifiedCents: number
    totalCommittedCents: number
  }
  ipedsComparison?: IPEDSComparisonDTO
  canGenerateCertificate: boolean
  missingParties: string[]
  certificateId?: string
  certificateUrl?: string
  certificateGeneratedAt?: string
  createdAt: string
  updatedAt: string
}

/**
 * Certificate data
 */
export interface CombinedCertificateDTO {
  certificateId: string
  student: {
    name: string
    documents: Array<{ type: string; amount: number; verifiedAt: string | null }>
    monoAccounts?: Array<{
      bankName: string
      accountNumberMasked: string
      balance: number
    }>
    totalCents: number
  }
  sponsors: Array<{
    name: string
    relationship: string
    documents: Array<{ type: string; amount: number; verifiedAt: string | null }>
    monoAccounts?: Array<{
      bankName: string
      accountNumberMasked: string
      balance: number
    }>
    totalCents: number
    commitmentCents: number | null
  }>
  combined: {
    totalVerifiedCents: number
    currency: string
  }
  ipedsContext?: {
    universityName: string
    requiredCOACents: number
    sufficiency: 'sufficient' | 'insufficient'
    gapCents: number
    dataSource: 'NCES IPEDS'
    dataYear: number
  }
  verificationMode: VerificationModeType
  generatedAt: string
  validUntil: string
}

