/**
 * Interface Features
 *
 * Central export for all feature-based modules.
 * Each feature provides its own API functions, hooks, types, and components.
 */

// Document feature module
export * as documents from './documents'
export {
  // Types
  type DocumentFilters,
  type DocumentListResponse,
  type UploadDocumentRequest,
  type CreateShareLinkRequest,
  type RevokeShareLinkRequest,
  // API functions
  fetchDocuments,
  fetchDocument,
  uploadDocument,
  analyzeDocument,
  deleteDocument,
  createShareLink,
  revokeShareLink,
  // Hooks
  documentKeys,
  useDocuments,
  useDocument,
  useUploadDocument,
  useAnalyzeDocument,
  useDeleteDocument,
  useCreateShareLink,
  useRevokeShareLink,
} from './documents'

// Verification feature module
export * as verifications from './verifications'
export {
  // Types
  type VerificationFilters,
  type VerificationListResponse,
  type RequestVerificationData,
  type CompleteVerificationRequest,
  type RejectVerificationRequest,
  // API functions
  fetchVerifications,
  fetchVerification,
  fetchVerificationQueue,
  fetchVerificationStatistics,
  fetchMyVerifications,
  requestVerification,
  completeVerification,
  rejectVerification,
  cancelVerification,
  // Hooks
  verificationKeys,
  useVerifications,
  useVerification,
  useVerificationQueue,
  useVerificationStatistics,
  useMyVerifications,
  useRequestVerification,
  useCompleteVerification,
  useRejectVerification,
  useCancelVerification,
} from './verifications'

// Payment feature module
export * as payments from './payments'
export {
  // Types
  type PaymentStatusType,
  type PaymentMethodType,
  type PaymentFilters,
  type PaymentListResponse,
  type InitializePaymentRequest,
  type VerifyPaymentResponse,
  type RefundPaymentRequest,
  type RefundPaymentResponse,
  // API functions
  fetchCreditPackages,
  fetchPayments,
  fetchPayment,
  fetchPaymentPreferences,
  initializePayment,
  verifyPayment,
  refundPayment,
  updatePaymentPreferences,
  // Hooks
  paymentKeys,
  useCreditPackages,
  usePayments,
  usePayment,
  usePaymentPreferences,
  useInitializePayment,
  useVerifyPayment,
  useRefundPayment,
  useUpdatePaymentPreferences,
} from './payments'

// User feature module
export * as users from './users'
export {
  // Types
  type UserFilters,
  type UserListResponse,
  type UpdateProfileData,
  type AdminUserDetailResponse,
  // API functions
  fetchCurrentUser,
  fetchUser,
  fetchAdminUserDetail,
  fetchUsers,
  updateProfile,
  updateUser,
  suspendUser,
  reactivateUser,
  // Hooks
  userKeys,
  useUser,
  useUserById,
  useAdminUser,
  useUsers,
  useUpdateProfile,
  useUpdateUser,
  useSuspendUser,
  useReactivateUser,
} from './users'
