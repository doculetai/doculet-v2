/**
 * Identity Context Commands
 */

// BVN Verification
export {
  StartBVNVerificationCommand,
  StartBVNVerificationHandler,
  type StartBVNVerificationResult,
} from './start-bvn-verification'

// NIN Verification
export {
  StartNINVerificationCommand,
  StartNINVerificationHandler,
} from './start-nin-verification'

// Fail Verification (completion happens automatically via aggregate)
export {
  FailVerificationCommand,
  FailVerificationHandler,
} from './complete-verification'

// Liveness Check
export {
  CheckLivenessCommand,
  CheckLivenessHandler,
  type LivenessCheckResult,
} from './check-liveness'

// Face Match
export {
  MatchFaceCommand,
  MatchFaceHandler,
  type FaceMatchResult,
} from './match-face'
