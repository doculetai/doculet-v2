/**
 * Interface Layer
 *
 * Main entry point for the interface layer following feature-based DDD architecture.
 * Provides organized access to feature modules, shared utilities, and API layer.
 *
 * Structure:
 * - features/ - Feature-based modules (documents, verifications, payments, users)
 * - shared/   - Shared UI concerns (components, hooks, types, errors)
 * - api/      - API client and hooks
 * - components/ - Legacy component organization (for incremental migration)
 */

// Feature modules
export * as features from './features'

// Shared UI concerns
export * as shared from './shared'

// API layer
export * as api from './api'

// Re-export commonly used items at the top level for convenience
export {
  // API Client
  apiClient,
  ApiError,
  type RequestOptions,
} from './api'

// Re-export feature hooks for convenient access
export {
  // Document hooks
  useDocuments,
  useDocument,
  useUploadDocument,
  useDeleteDocument,
  useCreateShareLink,
  useRevokeShareLink,

  // Verification hooks
  useVerifications,
  useVerification,
  useVerificationQueue,
  useVerificationStatistics,
  useMyVerifications,
  useRequestVerification,

  // Payment hooks
  useCreditPackages,
  usePayments,
  usePayment,
  useInitializePayment,
  useVerifyPayment,

  // User hooks
  useUser,
  useUpdateProfile,
} from './features'
