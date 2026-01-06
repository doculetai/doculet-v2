/**
 * Dojah Mock Service
 *
 * Provides mock implementations for Dojah API calls (BVN/NIN verification).
 * Used in integration tests to avoid actual API calls.
 */

import { vi } from 'vitest'
import { generateTestId } from '@/test'

export interface DojahBVNResponse {
  entity: {
    bvn: string
    first_name: string
    middle_name?: string
    last_name: string
    date_of_birth: string
    phone_number: string
    registration_date: string
    enrollment_bank: string
    enrollment_branch: string
    image: string | null
    email: string | null
    gender: string
    level_of_account: string
    lga_of_origin: string
    lga_of_residence: string
    marital_status: string
    name_on_card: string
    nationality: string
    nin: string | null
    state_of_origin: string
    state_of_residence: string
    title: string
    watch_listed: string
  }
}

export interface DojahNINResponse {
  entity: {
    nin: string
    first_name: string
    middle_name?: string
    last_name: string
    date_of_birth: string
    phone_number: string
    gender: string
    state_of_origin: string
    state_of_residence: string
    lga_of_origin: string
    lga_of_residence: string
    marital_status: string
    nationality: string
    photo: string | null
    signature: string | null
    watch_listed: string
  }
}

export interface DojahLivenessResponse {
  entity: {
    liveness: boolean
    confidence: number
    image: string
  }
}

export interface DojahFaceMatchResponse {
  entity: {
    match: boolean
    confidence: number
    image1: string
    image2: string
  }
}

/**
 * Creates a mock Dojah client
 */
export function createMockDojahClient() {
  const mockVerifyBVN = vi.fn()
  const mockVerifyNIN = vi.fn()
  const mockCheckLiveness = vi.fn()
  const mockMatchFace = vi.fn()

  return {
    /**
     * Verify BVN
     */
    verifyBVN: mockVerifyBVN,

    /**
     * Verify NIN
     */
    verifyNIN: mockVerifyNIN,

    /**
     * Check liveness
     */
    checkLiveness: mockCheckLiveness,

    /**
     * Match faces
     */
    matchFace: mockMatchFace,

    /**
     * Reset all mocks
     */
    __reset: () => {
      mockVerifyBVN.mockReset()
      mockVerifyNIN.mockReset()
      mockCheckLiveness.mockReset()
      mockMatchFace.mockReset()
    },
  }
}

/**
 * Default mock responses
 */
export const DojahMocks = {
  /**
   * Successful BVN verification
   */
  successfulBVN: (overrides: Partial<DojahBVNResponse> = {}): DojahBVNResponse => {
    return {
      entity: {
        bvn: '12345678901',
        first_name: 'John',
        middle_name: 'Doe',
        last_name: 'Smith',
        date_of_birth: '1990-01-01',
        phone_number: '+2348012345678',
        registration_date: '2010-01-01',
        enrollment_bank: 'Test Bank',
        enrollment_branch: 'Test Branch',
        image: null,
        email: 'john.smith@example.com',
        gender: 'Male',
        level_of_account: 'Level 1',
        lga_of_origin: 'Test LGA',
        lga_of_residence: 'Test LGA',
        marital_status: 'Single',
        name_on_card: 'JOHN DOE SMITH',
        nationality: 'Nigerian',
        nin: '12345678901',
        state_of_origin: 'Lagos',
        state_of_residence: 'Lagos',
        title: 'Mr',
        watch_listed: 'NO',
        ...overrides.entity,
      },
      ...overrides,
    }
  },

  /**
   * Failed BVN verification
   */
  failedBVN: (): { error: string; message: string } => {
    return {
      error: 'invalid_bvn',
      message: 'Invalid BVN provided',
    }
  },

  /**
   * Successful NIN verification
   */
  successfulNIN: (overrides: Partial<DojahNINResponse> = {}): DojahNINResponse => {
    return {
      entity: {
        nin: '12345678901',
        first_name: 'John',
        middle_name: 'Doe',
        last_name: 'Smith',
        date_of_birth: '1990-01-01',
        phone_number: '+2348012345678',
        gender: 'Male',
        state_of_origin: 'Lagos',
        state_of_residence: 'Lagos',
        lga_of_origin: 'Test LGA',
        lga_of_residence: 'Test LGA',
        marital_status: 'Single',
        nationality: 'Nigerian',
        photo: null,
        signature: null,
        watch_listed: 'NO',
        ...overrides.entity,
      },
      ...overrides,
    }
  },

  /**
   * Failed NIN verification
   */
  failedNIN: (): { error: string; message: string } => {
    return {
      error: 'invalid_nin',
      message: 'Invalid NIN provided',
    }
  },

  /**
   * Successful liveness check
   */
  successfulLiveness: (overrides: Partial<DojahLivenessResponse> = {}): DojahLivenessResponse => {
    return {
      entity: {
        liveness: true,
        confidence: 0.95,
        image: 'base64-encoded-image',
        ...overrides.entity,
      },
      ...overrides,
    }
  },

  /**
   * Failed liveness check
   */
  failedLiveness: (overrides: Partial<DojahLivenessResponse> = {}): DojahLivenessResponse => {
    return {
      entity: {
        liveness: false,
        confidence: 0.30,
        image: 'base64-encoded-image',
        ...overrides.entity,
      },
      ...overrides,
    }
  },

  /**
   * Successful face match
   */
  successfulFaceMatch: (overrides: Partial<DojahFaceMatchResponse> = {}): DojahFaceMatchResponse => {
    return {
      entity: {
        match: true,
        confidence: 0.92,
        image1: 'base64-encoded-image-1',
        image2: 'base64-encoded-image-2',
        ...overrides.entity,
      },
      ...overrides,
    }
  },

  /**
   * Failed face match
   */
  failedFaceMatch: (overrides: Partial<DojahFaceMatchResponse> = {}): DojahFaceMatchResponse => {
    return {
      entity: {
        match: false,
        confidence: 0.45,
        image1: 'base64-encoded-image-1',
        image2: 'base64-encoded-image-2',
        ...overrides.entity,
      },
      ...overrides,
    }
  },
}

