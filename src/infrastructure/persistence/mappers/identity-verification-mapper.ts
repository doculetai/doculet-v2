/**
 * Identity Verification Mapper
 *
 * Maps between IdentityVerification aggregate and Supabase row format.
 * This is a critical boundary between the domain and infrastructure layers.
 */

import {
  IdentityVerification,
  type IdentityVerificationStatusType,
  type IdentityVerificationTypeValue,
} from '@/domain/identity'
import { Result } from '@/domain/shared/types'
import type {
  IdentityVerificationState,
  BVNVerificationResult,
  NINVerificationResult,
  FaceVerificationResult,
  FailureDetails,
} from '@/domain/identity/aggregates/identity-verification'

/**
 * Persistence data type for identity verifications
 * Note: This type defines what the mapper uses internally, which may differ from
 * the database schema. The mapper handles the conversion.
 */
export interface IdentityVerificationPersistenceData {
  id: string
  user_id: string
  verification_type: string
  provider: string
  status: string
  verified_at: string | null
  expires_at: string | null
  created_at: string
  updated_at: string
  // These are internal mapper fields, stored in verified_data JSON
  data?: IdentityVerificationDataJson | null
}

/**
 * JSON structure for the data field in the database
 */
interface IdentityVerificationDataJson {
  version: number
  providedName: string
  bvn?: string // encrypted/masked
  nin?: string // encrypted/masked
  bvnResult?: BVNVerificationResult
  ninResult?: NINVerificationResult
  faceResult?: FaceVerificationResult
  overallScore?: number
  failureDetails?: FailureDetails
  attemptCount: number
  expiresAt?: string
  completedAt?: string
}

/**
 * Mapper for IdentityVerification aggregate
 */
export class IdentityVerificationMapper {
  /**
   * Convert database row to domain aggregate state
   */
  static toState(row: IdentityVerificationPersistenceData): IdentityVerificationState {
    const data = row.data || {} as IdentityVerificationDataJson

    return {
      id: row.id,
      version: data.version || 1,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
      userId: row.user_id,
      verificationType: row.verification_type as IdentityVerificationTypeValue,
      status: row.status as IdentityVerificationStatusType,
      providedName: data.providedName || '',
      bvn: data.bvn,
      nin: data.nin,
      bvnResult: data.bvnResult,
      ninResult: data.ninResult,
      faceResult: data.faceResult,
      overallScore: data.overallScore,
      failureDetails: data.failureDetails,
      attemptCount: data.attemptCount || 1,
      expiresAt: data.expiresAt ? new Date(data.expiresAt) : undefined,
      completedAt: data.completedAt ? new Date(data.completedAt) : undefined,
    }
  }

  /**
   * Convert database row to domain aggregate
   */
  static toDomain(row: IdentityVerificationPersistenceData): IdentityVerification | null {
    const state = this.toState(row)
    const result = IdentityVerification.fromState(state)

    if (!Result.isOk(result)) {
      console.error('Failed to reconstitute IdentityVerification:', result.error.message)
      return null
    }

    return result.value
  }

  /**
   * Convert domain aggregate to database row
   */
  static toPersistence(aggregate: IdentityVerification): IdentityVerificationPersistenceData {
    const state = aggregate.toState()

    return {
      id: state.id,
      user_id: state.userId,
      verification_type: state.verificationType,
      provider: 'dojah',
      status: state.status,
      data: {
        version: state.version,
        providedName: state.providedName,
        bvn: state.bvn,
        nin: state.nin,
        bvnResult: state.bvnResult,
        ninResult: state.ninResult,
        faceResult: state.faceResult,
        overallScore: state.overallScore,
        failureDetails: state.failureDetails,
        attemptCount: state.attemptCount,
        expiresAt: state.expiresAt?.toISOString(),
        completedAt: state.completedAt?.toISOString(),
      },
      verified_at: state.status === 'completed' && state.completedAt
        ? state.completedAt.toISOString()
        : null,
      expires_at: state.expiresAt?.toISOString() ?? null,
      created_at: state.createdAt.toISOString(),
      updated_at: state.updatedAt.toISOString(),
    }
  }

  /**
   * Convert for insert (omit auto-generated timestamps)
   */
  static toInsert(
    aggregate: IdentityVerification
  ): Omit<IdentityVerificationPersistenceData, 'created_at' | 'updated_at'> {
    const full = this.toPersistence(aggregate)
    const { created_at: _created, updated_at: _updated, ...insertData } = full
    return insertData
  }

  /**
   * Convert for update (omit immutable fields)
   */
  static toUpdate(
    aggregate: IdentityVerification
  ): Partial<IdentityVerificationPersistenceData> {
    const full = this.toPersistence(aggregate)
    return {
      status: full.status,
      data: full.data,
      verified_at: full.verified_at,
      expires_at: full.expires_at,
      updated_at: full.updated_at,
    }
  }
}
