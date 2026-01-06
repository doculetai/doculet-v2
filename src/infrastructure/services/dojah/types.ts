/**
 * Dojah API Types
 *
 * Response types from the Dojah identity verification API.
 * These are the raw API shapes - the adapter converts these to domain types.
 */

/**
 * BVN (Bank Verification Number) data from Dojah API
 */
export interface BVNData {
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
 * NIN (National Identification Number) data from Dojah API
 */
export interface NINData {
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
 * Phone verification data
 */
export interface PhoneData {
  phone_number: string
  name?: string
  gender?: string
  date_of_birth?: string
  national_id?: string
}

/**
 * Liveness check data
 */
export interface LivenessData {
  liveness_check: boolean
  confidence: number
  face_detected: boolean
}

/**
 * Face match data
 */
export interface FaceMatchData {
  face_match: boolean
  confidence: number
}

/**
 * BVN verification result
 */
export interface BVNVerificationResult {
  verified: boolean
  nameMatch?: boolean
  data?: BVNData
  error?: string
}

/**
 * NIN verification result
 */
export interface NINVerificationResult {
  verified: boolean
  data?: NINData
  error?: string
}

/**
 * Phone verification result
 */
export interface PhoneVerificationResult {
  verified: boolean
  data?: PhoneData
  error?: string
}

/**
 * Liveness check result
 */
export interface LivenessResult {
  isLive: boolean
  confidence?: number
  data?: LivenessData
  error?: string
}

/**
 * Face match result
 */
export interface FaceMatchResult {
  match: boolean
  confidence?: number
  data?: FaceMatchData
  error?: string
}

/**
 * Dojah API response wrapper
 */
export interface DojahResponse<T = unknown> {
  entity: T
  error?: {
    message: string
    code: string
  }
}

/**
 * Dojah client configuration
 */
export interface DojahConfig {
  appId: string
  secretKey: string
  publicKey?: string
  baseUrl?: string
}

/**
 * Dojah request options
 */
export interface DojahRequestOptions {
  endpoint: string
  method?: 'GET' | 'POST'
  body?: Record<string, unknown>
  params?: Record<string, string>
}
