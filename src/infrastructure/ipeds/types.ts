/**
 * IPEDS Data Types
 * 
 * Type definitions for NCES IPEDS data structures
 */

// ============================================================================
// Institution Types
// ============================================================================

export interface IPEDSInstitution {
  unitid: string
  name: string
  alias?: string
  city: string
  state: string
  zip: string
  website?: string
  sector: 'public' | 'private-nonprofit' | 'private-forprofit'
  level: '4-year' | '2-year' | 'less-than-2-year'
  control: 'public' | 'private-nonprofit' | 'private-forprofit'
  latitude?: number
  longitude?: number
  enrollmentTotal?: number
  enrollmentUndergrad?: number
  enrollmentGraduate?: number
  enrollmentInternational?: number
  enrollmentInternationalPct?: number
  tuitionInStateCents?: number
  tuitionOutStateCents?: number
  feesInStateCents?: number
  feesOutStateCents?: number
  roomBoardCents?: number
  booksSuppliesCents?: number
  admissionsData?: IPEDSAdmissionsData
  metadata?: Record<string, unknown>
  dataYear: number
}

export interface IPEDSAdmissionsData {
  applications?: number
  admissions?: number
  enrolled?: number
  acceptanceRate?: number
  yieldRate?: number
  satScores?: {
    submittedPct?: number
    reading25?: number
    reading50?: number
    reading75?: number
    math25?: number
    math50?: number
    math75?: number
  }
  actScores?: {
    submittedPct?: number
    composite25?: number
    composite50?: number
    composite75?: number
  }
}

// ============================================================================
// Program Types
// ============================================================================

export interface IPEDSProgram {
  unitid: string
  cipCode: string
  cipTitle: string
  cipCategory?: string
  awardLevel: 'certificate' | 'associates' | 'bachelors' | 'masters' | 'doctorate' | 'professional'
  levelCode?: string
  completions?: number
  completionsMale?: number
  completionsFemale?: number
  dataYear: number
}

// ============================================================================
// Import Types
// ============================================================================

export type IPEDSImportType = 'institutions' | 'programs' | 'tuition' | 'enrollment' | 'full'

export type IPEDSImportStatus = 'pending' | 'downloading' | 'processing' | 'importing' | 'completed' | 'failed'

export interface IPEDSImportRecord {
  id: string
  importType: IPEDSImportType
  dataYear: number
  sourceUrl?: string
  sourceFile?: string
  status: IPEDSImportStatus
  recordsImported: number
  recordsUpdated: number
  recordsFailed: number
  errors: Array<{ message: string; record?: unknown }>
  warnings: Array<{ message: string; record?: unknown }>
  startedAt: Date
  completedAt?: Date
  durationSeconds?: number
  metadata?: Record<string, unknown>
}

// ============================================================================
// Download Types
// ============================================================================

export interface IPEDSDataSource {
  type: 'institutions' | 'programs' | 'tuition' | 'enrollment'
  year: number
  url: string
  format: 'csv' | 'excel'
  description: string
}

export interface DownloadProgress {
  bytesDownloaded: number
  totalBytes?: number
  percentage?: number
  status: 'downloading' | 'processing' | 'completed' | 'failed'
  error?: string
}

// ============================================================================
// Search Types
// ============================================================================

export interface IPEDSSearchFilters {
  state?: string
  sector?: 'public' | 'private-nonprofit' | 'private-forprofit'
  level?: '4-year' | '2-year' | 'less-than-2-year'
  minEnrollment?: number
  maxEnrollment?: number
  minTuition?: number
  maxTuition?: number
  hasInternationalPrograms?: boolean
}

export interface IPEDSSearchResult {
  unitid: string
  name: string
  city: string
  state: string
  sector: string
  level: string
  enrollmentTotal?: number
  tuitionOutStateCents?: number
  website?: string
  relevance?: number
}

