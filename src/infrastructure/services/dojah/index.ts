/**
 * Dojah Identity Verification Service
 *
 * Provides Nigerian identity verification via Dojah API:
 * - BVN (Bank Verification Number) verification
 * - NIN (National Identification Number) verification
 * - Face matching and liveness detection
 */

// Client (low-level API access)
export { DojahClient, createDojahClient } from './dojah-client'

// Domain adapter (anti-corruption layer)
export type { IIdentityVerificationService } from './dojah-adapter'
export { DojahIdentityService, createIdentityService } from './dojah-adapter'

// Types
export type {
  DojahConfig,
  BVNData,
  NINData,
  BVNVerificationResult,
  NINVerificationResult,
  LivenessResult,
  FaceMatchResult,
} from './types'
