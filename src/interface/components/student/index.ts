/**
 * Student Components
 *
 * Barrel export for all student-specific dashboard components.
 */

export { DocumentCard } from './DocumentCard'
export type { DocumentCardProps, DocumentType, DocumentStatus } from './DocumentCard'

export { VerificationStepper, defaultVerificationSteps } from './VerificationStepper'
export type {
  VerificationStepperProps,
  VerificationStep,
  VerificationStage,
  StageStatus,
} from './VerificationStepper'

export { SponsorCard } from './SponsorCard'
export type { SponsorCardProps, AttestationStatus } from './SponsorCard'

export { WalletPreview } from './WalletPreview'
export type { WalletPreviewProps, Transaction, TransactionType } from './WalletPreview'

export { EmptyState } from './EmptyState'
export type { EmptyStateProps, EmptyStateVariant } from './EmptyState'

export { TrustScoreCard } from './TrustScoreCard'
export type { TrustScoreCardProps, TrustScoreFactor } from './TrustScoreCard'

export { VerificationTimeline } from './VerificationTimeline'
export type {
  VerificationTimelineProps,
  VerificationTimelineItem,
  VerificationTimelineStatus,
} from './VerificationTimeline'

export { ProgressRing } from './ProgressRing'
