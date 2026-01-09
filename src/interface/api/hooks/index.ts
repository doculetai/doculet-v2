/**
 * Interface API Hooks
 *
 * Central export for all React Query hooks.
 * These hooks use application layer DTOs for type safety.
 */

// ============================================================================
// Document Hooks
// ============================================================================
export {
  useDocuments,
  useDocument,
  useUploadDocument,
  useAnalyzeDocument,
  useDeleteDocument,
  useCreateShareLink,
  useRevokeShareLink,
  documentKeys,
  type DocumentFilters,
  type DocumentListResponse,
} from './documents'

// ============================================================================
// Verification Hooks
// ============================================================================
export {
  useVerifications,
  useVerification,
  useVerificationQueue,
  useVerificationStatistics,
  useMyVerifications,
  useRequestVerification,
  useCompleteVerification,
  useRejectVerification,
  useCancelVerification,
  useApproveSponsorVerification,
  useRejectSponsorVerification,
  verificationKeys,
  type VerificationFilters,
  type VerificationListResponse,
  type RequestVerificationData,
  type SponsorVerification,
} from './verifications'

// ============================================================================
// Wallet Hooks
// ============================================================================
export {
  useWallet,
  useWalletBalance,
  useTransactions,
  useTransaction,
  useReservations,
  useVerificationEligibility,
  useCreateWallet,
  useFundWallet,
  useCreateReservation,
  useCompleteReservation,
  useCancelReservation,
  walletKeys,
  type FundWalletRequest,
  type FundWalletResponse,
  type TransactionFilters,
  type TransactionListResponse,
} from './wallet'

// ============================================================================
// Identity Hooks
// ============================================================================
export {
  useIdentityVerificationStatus,
  useIdentityVerification,
  useIdentityVerificationHistory,
  useVerifyBVN,
  useVerifyNIN,
  useCheckLiveness,
  useLivenessCheck,
  useMatchFace,
  useFaceMatch,
  useStartVerification,
  useRetryVerification,
  useCompleteIdentityVerification,
  identityKeys,
  type BVNVerificationRequest,
  type NINVerificationRequest,
  type LivenessCheckRequest,
  type FaceMatchRequest,
  type VerificationResponse,
  type LivenessCheckResponse,
  type FaceMatchResponse,
} from './identity'

// ============================================================================
// Sponsorship Hooks
// ============================================================================
export {
  useSponsorships,
  useSponsorship,
  useSponsorshipStatistics,
  useSponsoredStudents,
  useMySponsors,
  useCreateSponsorship,
  useAcceptSponsorship,
  useRejectSponsorship,
  useTerminateSponsorship,
  useUpdateSponsorshipCredits,
  sponsorshipKeys,
  type SponsorshipFilters,
  type SponsorshipListResponse,
  type SponsorshipStatisticsResponse,
  type CreateSponsorshipRequest,
} from './sponsorships'

// ============================================================================
// Banking Hooks
// ============================================================================
export {
  useBankAccounts,
  useBankAccount,
  useHasActiveBankAccount,
  useBankStatements,
  useBankingStatistics,
  useLinkBankAccount,
  useSyncBankBalance,
  useFetchStatements,
  useReauthorizeBankAccount,
  useDisconnectBankAccount,
  bankingKeys,
  type BankAccountFilters,
  type BankAccountListResponse,
  type StatementListResponse,
  type BankingStatisticsResponse,
  type MonoExchangeResponse,
  type BankAccount,
} from './banking'

// ============================================================================
// Notification Hooks
// ============================================================================
export {
  useNotifications,
  useNotification,
  useUnreadNotificationsCount,
  useMarkNotificationAsRead,
  useMarkNotificationAsUnread,
  useMarkAllNotificationsAsRead,
  notificationKeys,
  type NotificationFilters,
  type NotificationListResponse,
} from './notifications'

// ============================================================================
// Payment Hooks
// ============================================================================
export {
  useCreditPackages,
  usePayments,
  usePayment,
  useInitializePayment,
  useVerifyPayment,
  useRefundPayment,
  paymentKeys,
  type PaymentFilters,
  type PaymentListResponse,
  type InitializePaymentRequest,
  type VerifyPaymentResponse,
} from './payments'

// ============================================================================
// Payment Preferences Hooks
// ============================================================================
export {
  usePaymentPreferences,
  useUpdatePaymentPreferences,
  paymentPreferencesKeys,
} from './payment-preferences'

// ============================================================================
// Application Hooks
// ============================================================================
export {
  useApplications,
  useApplication,
  useApplicationStatistics,
  useReviewApplication,
  useBulkReviewApplications,
  useStartReview,
  useRequestDocuments,
  applicationKeys,
  type ApplicationFilters,
  type ApplicationListResponse,
  type ApplicationStatisticsResponse,
  type ReviewApplicationData,
  type BulkReviewData,
} from './applications'

// ============================================================================
// Program Hooks
// ============================================================================
export {
  usePrograms,
  useProgram,
  useCreateProgram,
  useUpdateProgram,
  useDeleteProgram,
  programKeys,
  type ProgramFilters,
  type ProgramListResponse,
  type ProgramFunding,
  type ProgramIntake,
  type ApplicationDeadline,
  type CreateProgramRequest,
  type UpdateProgramRequest,
} from './programs'

// ============================================================================
// University Hooks
// ============================================================================
export {
  useUniversityAnalytics,
  useApiKeys,
  useApiKey,
  useApiKeyUsage,
  useCreateApiKey,
  useRevokeApiKey,
  useDeleteApiKey,
  useTeamMembers,
  useTeamMember,
  useInviteMember,
  useUpdateMemberRole,
  useRemoveMember,
  useCancelInvitation,
  useResendInvitation as useResendUniversityInvitation,
  universityKeys,
  type AnalyticsFilters,
  type UniversityAnalyticsResponse,
  type ApiKeyDTO,
  type ApiKeyUsageDTO,
  type CreateApiKeyRequest,
  type CreateApiKeyResponse,
  type TeamMemberDTO,
  type TeamInvitationDTO,
  type InviteMemberRequest,
  type TeamListResponse,
} from './university'

// ============================================================================
// Certificate Hooks
// ============================================================================
export {
  useCertificates,
  useCertificate,
  useVerifyCertificate,
  useDownloadCertificate,
  useShareCertificate,
  useRegenerateCertificateQR,
  useRequestCertificate,
  certificateKeys,
  type CertificateDTO,
  type CertificateFilters,
  type CertificateListResponse,
  type CertificateVerificationResponse,
} from './certificates'

// ============================================================================
// Sponsor Hooks
// ============================================================================
export {
  useSponsorAnalytics,
  useSharedDocuments,
  useSponsorTransactions,
  useSponsorDisbursements,
  useSponsorAttestations,
  useSponsorInvitations,
  useSponsorVerifications,
  useCreateDisbursement,
  sponsorKeys,
  type SponsorAnalyticsResponse,
  type SharedDocumentFilters,
  type SharedDocumentListResponse,
  type SponsorTransactionFilters,
  type SponsorTransactionListResponse,
  type SponsorDisbursement,
  type SponsorDisbursementFilters,
  type SponsorDisbursementListResponse,
  type SponsorAttestationFilters,
  type SponsorAttestationListResponse,
  type SponsorInvitationFilters,
  type SponsorInvitationListResponse,
  type SponsorVerificationFilters,
  type SponsorVerificationListResponse,
  type CreateDisbursementRequest,
  type CreateDisbursementResponse,
} from './sponsor'

// ============================================================================
// Support Hooks
// ============================================================================
export {
  useSupportTickets,
  useSupportTicket,
  useSubmitSupportTicket,
  useReplyToTicket,
  useCloseTicket,
  supportKeys,
  type SupportTicketDTO,
  type CreateSupportTicketRequest,
  type SupportTicketListResponse,
} from './support'

// ============================================================================
// Referral Hooks
// ============================================================================
export {
  useReferralStats,
  useReferrals,
  useGenerateReferralCode,
  useShareReferralEmail,
  referralKeys,
  type ReferralStatsResponse,
  type ReferredUserDTO,
  type ReferralFilters,
  type ReferralListResponse,
} from './referrals'

// ============================================================================
// Credential Packet Hooks
// ============================================================================
export {
  useCredentialPackets,
  useCredentialPacket,
  usePacketAnalytics,
  useCreateCredentialPacket,
  useUpdateCredentialPacket,
  useGeneratePacketShareLink,
  useRevokePacketShareLink,
  useUpdatePacketExpiry,
  useDeleteCredentialPacket,
  credentialKeys,
  type CredentialPacketDTO,
  type CredentialPacketFilters,
  type CredentialPacketListResponse,
  type PacketAnalyticsResponse,
  type CreatePacketRequest,
} from './credentials'

// ============================================================================
// Admin User Hooks
// ============================================================================
export {
  useAdminUser,
  adminUserKeys,
  type AdminUserDetailResponse,
} from './admin-users'

// ============================================================================
// User Hooks
// ============================================================================
export {
  useUser,
  useUpdateProfile,
  userKeys,
  type UpdateProfileData,
} from './user'

// ============================================================================
// Attestation Hooks
// ============================================================================
export {
  useAttestations,
  useAttestation,
  useCreateAttestation,
  useSignAttestation,
  useApproveAttestation,
  useRejectAttestation,
  useUpdateAttestation,
  useDeleteAttestation,
  attestationKeys,
  type AttestationFilters,
  type AttestationListResponse,
  type CreateAttestationRequest,
  type SignAttestationRequest,
  type RejectAttestationRequest,
  type AttestationDTO,
  type AttestationSummaryDTO,
} from './attestations'

// ============================================================================
// Enrollment Hooks
// ============================================================================
export {
  useEnrollments,
  useEnrollment,
  useCreateEnrollment,
  useConfirmEnrollment,
  useCancelEnrollment,
  useDeferEnrollment,
  enrollmentKeys,
  type EnrollmentFilters,
  type EnrollmentListResponse,
  type CreateEnrollmentRequest,
  type ConfirmEnrollmentRequest,
  type CancelEnrollmentRequest,
  type DeferEnrollmentRequest,
  type EnrollmentDTO,
  type EnrollmentSummaryDTO,
} from './enrollments'

// ============================================================================
// Invitation Hooks
// ============================================================================
export {
  useInvitations,
  useInvitation,
  useCreateInvitation,
  useAcceptInvitation,
  useDeclineInvitation,
  useResendInvitation,
  useCancelInvitation as useCancelSponsorInvitation,
  invitationKeys,
  type InvitationFilters,
  type InvitationListResponse,
  type CreateInvitationRequest,
  type ResendInvitationRequest,
  type InvitationDTO,
  type InvitationSummaryDTO,
} from './invitations'

// ============================================================================
// Partner Hooks
// ============================================================================
export {
  usePartnerDashboard,
  usePartnerAnalytics,
  useWebhooks,
  useWebhook,
  useWebhookDeliveries,
  usePartnerApiKeys,
  usePartnerApiKey,
  usePartnerTeamMembers,
  useCreateWebhook,
  useUpdateWebhook,
  useDeleteWebhook,
  useTestWebhook,
  useCreatePartnerApiKey,
  useRevokePartnerApiKey,
  useDeletePartnerApiKey,
  usePartnerInviteMember,
  usePartnerRemoveMember,
  useSandboxTest,
  partnerKeys,
  type PartnerDashboardStats,
  type PartnerActivity,
  type PartnerAnalytics,
  type EndpointUsage,
  type TimeSeriesData,
  type PartnerApiKey,
  type PartnerApiKeyListResponse,
  type CreatePartnerApiKeyData,
  type CreatePartnerApiKeyResponse,
  type WebhookConfig,
  type WebhookListResponse,
  type CreateWebhookData,
  type UpdateWebhookData,
  type WebhookDelivery,
  type WebhookDeliveriesResponse,
  type TestWebhookResponse,
  type TeamRole,
  type TeamMemberStatus,
  type TeamMember as PartnerTeamMember,
  type TeamInvitation as PartnerTeamInvitation,
  type TeamListResponse as PartnerTeamListResponse,
  type InviteMemberData as PartnerInviteMemberData,
  type SandboxTestRequest,
  type SandboxTestResponse,
} from './partner'

// ============================================================================
// Import Hooks
// ============================================================================
export {
  useImportHistory,
  useImportRecord,
  useValidateImport,
  useConfirmImport,
  useCancelImportJob,
  useDownloadImportErrors,
  importKeys,
  type ParsedStudent,
  type ValidationError,
  type ValidationWarning,
  type ValidationResult,
  type ImportRecord,
  type ImportHistoryResponse,
  type ConfirmImportResult,
} from './import'

// ============================================================================
// Subscription Hooks
// ============================================================================
export {
  useSubscription,
  useSubscriptionById,
  useSubscriptionPlans,
  useSubscriptionStats,
  useCreateSubscription,
  useCancelSubscription,
  usePauseSubscription,
  useResumeSubscription,
  useUpgradeSubscription,
  useRenewSubscription,
  useToggleAutoRenew,
  subscriptionKeys,
  type CreateSubscriptionRequest,
  type CancelSubscriptionRequest,
  type PauseSubscriptionRequest,
  type UpgradeSubscriptionRequest,
} from './subscriptions'

// ============================================================================
// Transaction Hooks (Additional)
// ============================================================================
export {
  usePendingTransactions,
  useRecentTransactions,
  useTransactionByReference,
  useTransactionStatistics,
  useCompleteTransaction,
  useCancelTransaction,
  useFailTransaction,
  useRefundTransaction,
  transactionKeys,
} from './transactions'

// ============================================================================
// Status Page Hooks
// ============================================================================
export {
  useSystemStatus,
  useIncidents,
  useIncident,
  useUptime,
  useCreateIncident,
  useSubscribeToStatus,
  statusKeys,
  type ServiceStatus,
  type IncidentStatus,
  type IncidentImpact,
  type ServiceStatusDTO,
  type IncidentDTO,
  type IncidentSummaryDTO,
  type IncidentUpdateDTO,
  type SystemStatusResponse,
  type IncidentListResponse,
  type ServiceUptimeDTO,
  type UptimeResponse,
  type CreateIncidentRequest,
  type SubscribeStatusRequest,
} from './status'

// ============================================================================
// Universities (IPEDS) Hooks
// ============================================================================
export {
  useUniversitySearch,
  useUniversityDetail,
  ipedsUniversityKeys,
  type UniversitySearchFilters,
  type UniversitySearchResult,
  type UniversityListResponse as IPEDSUniversityListResponse,
  type UniversityDetail,
} from './universities'

// ============================================================================
// Re-export Core DTOs for Convenience
// ============================================================================
export type {
  // Document DTOs
  DocumentDTO,
  DocumentSummaryDTO,
  DocumentVersionDTO,
  ExtractedDataSummaryDTO,
  DocumentStatusDTO,
  DocumentStatisticsDTO,
  ShareLinkDTO,
  ShareLinkSummaryDTO,

  // Verification DTOs
  VerificationDTO,
  VerificationSummaryDTO,
  VerificationResultDTO,
  VerificationStatisticsDTO,
  PendingReviewDTO,

  // Wallet DTOs
  WalletDTO,
  WalletSummaryDTO,
  CreditAmountDTO,
  CreditReservationDTO,
  VerificationEligibilityDTO,
  TransactionDTO,
  TransactionSummaryDTO,

  // Identity DTOs
  IdentityVerificationDTO,
  IdentityVerificationSummaryDTO,

  // Banking DTOs
  BankAccountDTO,
  BankAccountSummaryDTO,
  BankStatementDTO,

  // Sponsorship DTOs
  SponsorshipDTO,
  SponsorshipSummaryDTO,
  SponsoredStudentDTO,

  // Payment DTOs
  PaymentDTO,
  PaymentSummaryDTO,
  CreditPackageDTO,
  PaymentInitializationDTO,
  PaymentPreferencesDTO,

  // Notification DTOs
  NotificationDTO,
  NotificationSummaryDTO,

  // Application DTOs
  ApplicationDTO,
  ApplicationSummaryDTO,
  ProgramDTO,
  ProgramSummaryDTO,

  // University DTOs
  EnrollmentDTO as EnrollmentDTOFromApplication,
  EnrollmentSummaryDTO as EnrollmentSummaryDTOFromApplication,

  // User DTOs
  UserDTO,
  UserProfileDTO,
  UserSummaryDTO,
} from '@/application/dto'
