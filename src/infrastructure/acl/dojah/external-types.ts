/**
 * Dojah External Types
 *
 * These types represent the raw API response shapes from Dojah.
 * They are decoupled from domain models to protect against external API changes.
 *
 * Documentation: https://docs.dojah.io
 */

// ============================================================================
// Raw API Response Types
// ============================================================================

/**
 * Raw BVN data as returned by Dojah API
 */
export interface DojahBVNRawResponse {
  bvn: string
  first_name: string
  middle_name?: string
  last_name: string
  date_of_birth: string
  phone_number1?: string
  phone_number2?: string
  email?: string
  gender: string
  image?: string // Base64 encoded photo
  enrollment_bank?: string
  enrollment_branch?: string
  level_of_account?: string
  lga_of_origin?: string
  lga_of_residence?: string
  marital_status?: string
  nationality?: string
  residential_address?: string
  state_of_origin?: string
  state_of_residence?: string
  watch_listed?: boolean
  registration_date?: string
}

/**
 * Raw NIN data as returned by Dojah API
 */
export interface DojahNINRawResponse {
  nin: string
  first_name: string
  middle_name?: string
  last_name: string
  date_of_birth: string
  phone: string
  email?: string
  gender: string
  photo?: string // Base64 encoded photo
  address?: string
  state_of_origin?: string
  lga_of_origin?: string
  nationality?: string
}

/**
 * Raw phone verification data from Dojah API
 */
export interface DojahPhoneRawResponse {
  phone_number: string
  name?: string
  gender?: string
  date_of_birth?: string
  national_id?: string
}

/**
 * Raw liveness check data from Dojah API
 */
export interface DojahLivenessRawResponse {
  liveness_check: boolean
  confidence: number
  face_detected: boolean
}

/**
 * Raw face match data from Dojah API
 */
export interface DojahFaceMatchRawResponse {
  face_match: boolean
  confidence: number
}

// ============================================================================
// API Error Types
// ============================================================================

/**
 * Dojah API error structure
 */
export interface DojahApiError {
  code: string
  message: string
  details?: Record<string, unknown>
}

/**
 * Dojah API error codes
 */
export const DojahErrorCodes = {
  INVALID_BVN: 'INVALID_BVN',
  INVALID_NIN: 'INVALID_NIN',
  NOT_FOUND: 'NOT_FOUND',
  RATE_LIMITED: 'RATE_LIMITED',
  UNAUTHORIZED: 'UNAUTHORIZED',
  SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',
  INVALID_IMAGE: 'INVALID_IMAGE',
  FACE_NOT_DETECTED: 'FACE_NOT_DETECTED',
  LIVENESS_FAILED: 'LIVENESS_FAILED',
  NETWORK_ERROR: 'NETWORK_ERROR',
  UNKNOWN: 'UNKNOWN',
} as const

export type DojahErrorCode = (typeof DojahErrorCodes)[keyof typeof DojahErrorCodes]

// ============================================================================
// Normalized Response Types (Intermediate layer)
// ============================================================================

/**
 * Normalized person data from Dojah
 * This is an intermediate representation before domain mapping
 */
export interface DojahNormalizedPerson {
  firstName: string
  middleName: string | null
  lastName: string
  fullName: string
  dateOfBirth: Date | null
  gender: 'male' | 'female' | 'unknown'
  phone: string | null
  email: string | null
  photoBase64: string | null
  address: DojahNormalizedAddress | null
}

/**
 * Normalized address from Dojah
 */
export interface DojahNormalizedAddress {
  line1: string | null
  stateOfResidence: string | null
  lgaOfResidence: string | null
  stateOfOrigin: string | null
  lgaOfOrigin: string | null
  nationality: string | null
}

/**
 * Normalized BVN verification result
 */
export interface DojahNormalizedBVNResult {
  verified: boolean
  bvn: string
  person: DojahNormalizedPerson
  enrollmentBank: string | null
  enrollmentBranch: string | null
  levelOfAccount: string | null
  watchListed: boolean
  registrationDate: Date | null
}

/**
 * Normalized NIN verification result
 */
export interface DojahNormalizedNINResult {
  verified: boolean
  nin: string
  person: DojahNormalizedPerson
}

/**
 * Normalized liveness check result
 */
export interface DojahNormalizedLivenessResult {
  isLive: boolean
  confidenceScore: number
  faceDetected: boolean
}

/**
 * Normalized face match result
 */
export interface DojahNormalizedFaceMatchResult {
  isMatch: boolean
  confidenceScore: number
  matchedAgainst: 'bvn' | 'nin' | 'image'
}
