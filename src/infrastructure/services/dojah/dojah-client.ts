/**
 * Dojah API Client
 *
 * Low-level HTTP client for the Dojah identity verification API.
 * Documentation: https://docs.dojah.io
 *
 * Used for Nigerian identity verification:
 * - BVN (Bank Verification Number)
 * - NIN (National Identification Number)
 * - Phone number verification
 * - Liveness detection
 * - Face matching
 */

import type {
  DojahConfig,
  DojahRequestOptions,
  DojahResponse,
  BVNData,
  NINData,
  PhoneData,
  LivenessData,
  FaceMatchData,
  BVNVerificationResult,
  NINVerificationResult,
  PhoneVerificationResult,
  LivenessResult,
  FaceMatchResult,
} from './types'

// Default to production URL
const DEFAULT_BASE_URL = 'https://api.dojah.io'

/**
 * Dojah API client for identity verification
 */
export class DojahClient {
  private readonly config: Required<Omit<DojahConfig, 'publicKey'>> & { publicKey?: string }

  constructor(config?: Partial<DojahConfig>) {
    this.config = {
      appId: config?.appId || process.env.DOJAH_APP_ID || '',
      secretKey: config?.secretKey || process.env.DOJAH_SECRET_KEY || '',
      publicKey: config?.publicKey || process.env.DOJAH_PUBLIC_KEY,
      baseUrl: config?.baseUrl || process.env.DOJAH_BASE_URL || DEFAULT_BASE_URL,
    }
  }

  /**
   * Check if the client is properly configured
   */
  isConfigured(): boolean {
    return Boolean(this.config.appId && this.config.secretKey)
  }

  /**
   * Make an API request to Dojah
   */
  private async request<T>(options: DojahRequestOptions): Promise<DojahResponse<T>> {
    const { endpoint, method = 'GET', body, params } = options

    const url = new URL(`${this.config.baseUrl}${endpoint}`)
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        url.searchParams.append(key, value)
      })
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      AppId: this.config.appId,
      Authorization: this.config.secretKey,
    }

    try {
      const response = await fetch(url.toString(), {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
      })

      const data = await response.json()

      if (!response.ok) {
        console.error('[Dojah] API error:', data)
        return {
          entity: null as T,
          error: {
            message: data.error?.message || data.message || 'Unknown error',
            code: data.error?.code || String(response.status),
          },
        }
      }

      return data as DojahResponse<T>
    } catch (error) {
      console.error('[Dojah] Request failed:', error)
      return {
        entity: null as T,
        error: {
          message: error instanceof Error ? error.message : 'Request failed',
          code: 'NETWORK_ERROR',
        },
      }
    }
  }

  /**
   * Verify BVN (Bank Verification Number) - Full lookup
   */
  async verifyBVN(bvn: string): Promise<BVNVerificationResult> {
    if (!this.isConfigured()) {
      console.error('[Dojah] Identity verification service not configured')
      return {
        verified: false,
        error: 'Identity verification service is not configured. Please contact support.',
      }
    }

    const response = await this.request<BVNData>({
      endpoint: '/api/v1/kyc/bvn/full',
      params: { bvn },
    })

    if (response.error) {
      console.error('[Dojah] BVN verification failed:', response.error.message)
      return {
        verified: false,
        error: response.error.message,
      }
    }

    return {
      verified: true,
      data: response.entity,
    }
  }

  /**
   * Verify BVN with name matching (Advanced verification)
   */
  async verifyBVNAdvanced(params: {
    bvn: string
    firstName: string
    lastName: string
    dob?: string // YYYY-MM-DD format
  }): Promise<BVNVerificationResult> {
    if (!this.isConfigured()) {
      return {
        verified: false,
        error: 'Identity verification service is not configured.',
      }
    }

    const response = await this.request<BVNData>({
      endpoint: '/api/v1/kyc/bvn/advance',
      method: 'POST',
      body: {
        bvn: params.bvn,
        first_name: params.firstName,
        last_name: params.lastName,
        dob: params.dob,
      },
    })

    if (response.error) {
      return {
        verified: false,
        error: response.error.message,
      }
    }

    const data = response.entity

    // Check if name matches
    const nameMatch =
      data.first_name?.toLowerCase() === params.firstName.toLowerCase() &&
      data.last_name?.toLowerCase() === params.lastName.toLowerCase()

    return {
      verified: true,
      nameMatch,
      data,
    }
  }

  /**
   * Verify NIN (National Identification Number)
   */
  async verifyNIN(nin: string): Promise<NINVerificationResult> {
    if (!this.isConfigured()) {
      console.error('[Dojah] Identity verification service not configured')
      return {
        verified: false,
        error: 'Identity verification service is not configured. Please contact support.',
      }
    }

    const response = await this.request<NINData>({
      endpoint: '/api/v1/kyc/nin',
      params: { nin },
    })

    if (response.error) {
      console.error('[Dojah] NIN verification failed:', response.error.message)
      return {
        verified: false,
        error: response.error.message,
      }
    }

    return {
      verified: true,
      data: response.entity,
    }
  }

  /**
   * Verify NIN using phone number
   */
  async verifyNINPhone(phone: string): Promise<NINVerificationResult> {
    if (!this.isConfigured()) {
      return {
        verified: false,
        error: 'Identity verification service is not configured.',
      }
    }

    const response = await this.request<NINData>({
      endpoint: '/api/v1/kyc/nin/phone',
      params: { phone },
    })

    if (response.error) {
      return {
        verified: false,
        error: response.error.message,
      }
    }

    return {
      verified: true,
      data: response.entity,
    }
  }

  /**
   * Verify phone number ownership
   */
  async verifyPhoneNumber(params: {
    phoneNumber: string
    firstName?: string
    lastName?: string
    dob?: string
  }): Promise<PhoneVerificationResult> {
    if (!this.isConfigured()) {
      return {
        verified: false,
        error: 'Identity verification service is not configured.',
      }
    }

    const response = await this.request<PhoneData>({
      endpoint: '/api/v1/kyc/phone_number/basic',
      params: { phone_number: params.phoneNumber },
    })

    if (response.error) {
      return {
        verified: false,
        error: response.error.message,
      }
    }

    return {
      verified: true,
      data: response.entity,
    }
  }

  /**
   * Perform liveness check with selfie
   */
  async livenessCheck(selfieBase64: string): Promise<LivenessResult> {
    if (!this.isConfigured()) {
      return {
        isLive: false,
        error: 'Identity verification service is not configured.',
      }
    }

    const response = await this.request<LivenessData>({
      endpoint: '/api/v1/kyc/liveness',
      method: 'POST',
      body: {
        image: selfieBase64,
      },
    })

    if (response.error) {
      return {
        isLive: false,
        error: response.error.message,
      }
    }

    return {
      isLive: response.entity.liveness_check || false,
      confidence: response.entity.confidence,
      data: response.entity,
    }
  }

  /**
   * Compare face in selfie with BVN photo
   */
  async compareFaces(params: { selfieBase64: string; bvn: string }): Promise<FaceMatchResult> {
    if (!this.isConfigured()) {
      return {
        match: false,
        error: 'Identity verification service is not configured.',
      }
    }

    const response = await this.request<FaceMatchData>({
      endpoint: '/api/v1/kyc/face',
      method: 'POST',
      body: {
        image: params.selfieBase64,
        bvn: params.bvn,
      },
    })

    if (response.error) {
      return {
        match: false,
        error: response.error.message,
      }
    }

    return {
      match: response.entity.face_match || false,
      confidence: response.entity.confidence,
      data: response.entity,
    }
  }
}

/**
 * Create a Dojah client instance with default configuration
 */
export function createDojahClient(config?: Partial<DojahConfig>): DojahClient {
  return new DojahClient(config)
}
