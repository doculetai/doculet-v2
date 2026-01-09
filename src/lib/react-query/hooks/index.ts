'use client'

/**
 * React Query Hooks - Barrel Export
 *
 * DEPRECATED: This location is deprecated. Import from '@/interface/api/hooks' instead.
 *
 * This file re-exports from the new interface layer location for backwards compatibility.
 */

// Re-export everything from the new interface layer location
export * from '@/interface/api/hooks'

// ============================================================================
// Admin hooks (not yet migrated - have mock data)
// These will be replaced with real API implementations in Sprint 4
// ============================================================================

export {
  useAdminSettings,
  useAdminSettingsByCategory,
  useUpdateAdminSettings,
  useUpdateAllAdminSettings,
  adminSettingsKeys,
} from './admin-settings'

export {
  // Institution management
  useInstitutions,
  useInstitution,
  useInstitutionActivity,
  useCreateInstitution,
  useUpdateInstitutionStatus,
  // Content (CMS)
  useFAQs,
  useFAQ,
  useCreateFAQ,
  useUpdateFAQ,
  useDeleteFAQ,
  useStaticPages,
  useStaticPage,
  useUpdateStaticPage,
  useEmailTemplates,
  useEmailTemplate,
  useUpdateEmailTemplate,
  useAnnouncements,
  useCreateAnnouncement,
  useUpdateAnnouncement,
  useDeleteAnnouncement,
  // Credit system
  useCreditPackage,
  useCreateCreditPackage,
  useUpdateCreditPackage,
  useDeleteCreditPackage,
  useCreditTransactions,
  useBulkGrantCredits,
  usePromoCodes,
  usePromoCode,
  useCreatePromoCode,
  useUpdatePromoCode,
  useDeletePromoCode,
  useCreditStats,
  adminKeys,
} from './admin'

export type {
  Institution,
  InstitutionStatus,
  InstitutionType,
  InstitutionActivity,
  InstitutionFilters,
  InstitutionListResponse,
  CreateInstitutionData,
  UpdateInstitutionStatusData,
  FAQ,
  StaticPage,
  EmailTemplate,
  Announcement,
  CreateFAQData,
  UpdateFAQData,
  UpdatePageData,
  UpdateEmailTemplateData,
  CreateAnnouncementData,
  UpdateAnnouncementData,
  CreditTransaction,
  CreditTransactionFilters,
  CreditTransactionListResponse,
  PromoCode,
  CreditStats,
  CreateCreditPackageData,
  UpdateCreditPackageData,
  BulkGrantCreditsData,
  CreatePromoCodeData,
  UpdatePromoCodeData,
} from './admin'

// Admin Documents
export {
  useAdminDocuments,
  useAdminDocumentStats,
  useVerifyDocument,
  useRejectDocument,
  useFlagDocument,
  useDeleteDocument as useDeleteAdminDocument,
  adminDocumentKeys,
} from './admin-documents'
export type {
  AdminDocumentListFilters,
  AdminDocumentListResponse,
  AdminDocumentStats,
} from './admin-documents'

// Admin Transactions
export {
  useAdminTransactions,
  useAdminTransactionStats,
  useRefundTransaction,
  adminTransactionKeys,
} from './admin-transactions'
export type {
  AdminTransactionFilters,
  AdminTransaction,
  AdminTransactionListResponse,
  AdminTransactionStats,
} from './admin-transactions'

// Admin Fraud
export {
  useAdminFraudQueue,
  useReviewFraudItem,
  useBatchReviewFraud,
  adminFraudKeys,
} from './admin-fraud'
export type {
  AdminFraudFilters,
  FraudQueueItem,
  FraudSignal,
  AdminFraudListResponse,
} from './admin-fraud'

// Admin Fraud Rules
export {
  useFraudRules,
  useCreateFraudRule,
  useUpdateFraudRule,
  useDeleteFraudRule,
  fraudRulesKeys,
} from './admin-fraud-rules'
export type {
  FraudRule,
  CreateFraudRuleData,
  UpdateFraudRuleData,
} from './admin-fraud-rules'

// Admin Analytics
export {
  useAdminAnalytics,
  adminAnalyticsKeys,
} from './admin-analytics'
export type {
  AdminAnalyticsFilters,
  AdminAnalytics,
} from './admin-analytics'

// Admin Revenue
export {
  useRevenueAnalytics,
  adminRevenueKeys,
} from './admin-revenue'
export type {
  TimePeriod,
  RevenueSource,
  RevenueData,
  RevenueByPeriod,
  RevenueBySource,
  TopCustomer,
  RevenueChartData,
  RevenueAnalytics,
} from './admin-revenue'

// Admin Security
export {
  useSecurityEvents,
  useSecurityStats,
  useSecuritySettings,
  adminSecurityKeys,
} from './admin-security'
export type {
  SecurityEvent,
  SecurityStats,
  SecuritySettings,
} from './admin-security'

// Admin Audit
export {
  useAuditLogs,
  useAuditStats,
  adminAuditKeys,
} from './admin-audit'
export type {
  AuditSeverity,
  AuditCategory,
  AuditLog,
  AuditLogFilters,
  AuditLogListResponse,
  AuditStats,
} from './admin-audit'

// Admin Platform
export {
  usePlatformHealth,
  adminPlatformKeys,
} from './admin-platform'
export type {
  Integration,
  SystemHealth,
  PlatformHealth,
} from './admin-platform'

// Admin Extended (Feature Flags, SSO, Support Admin, AI Agents)
export {
  useFeatureFlags,
  useFeatureFlag,
  useFeatureFlagStats,
  useCreateFeatureFlag,
  useUpdateFeatureFlag,
  useDeleteFeatureFlag,
  useSSOProviders,
  useSSOProvider,
  useSSOProviderStats,
  useCreateSSOProvider,
  useUpdateSSOProvider,
  useDeleteSSOProvider,
  useTestSSOConnection,
  useAdminTickets,
  useAdminTicket,
  useAdminSupportStats,
  useSupportTeam,
  useUpdateAdminTicket,
  useAdminReplyToTicket,
  useAIAgents,
  useAIAgent,
  useAIAgentStats,
  useAIAgentMetrics,
  useToggleAIAgentStatus,
  useUpdateAIAgentConfig,
  adminExtendedKeys,
} from './admin-extended'
export type {
  FeatureFlag,
  FeatureFlagStatus,
  FeatureFlagFilters,
  FeatureFlagListResponse,
  CreateFeatureFlagData,
  UpdateFeatureFlagData,
  FeatureFlagStats,
  Environment,
  SSOProvider,
  SSOProviderType,
  SSOProviderStatus,
  SSOProviderFilters,
  SSOProviderListResponse,
  CreateSSOProviderData,
  UpdateSSOProviderData,
  SSOProviderStats,
  AttributeMapping,
  AdminSupportTicket,
  AdminTicketStatus,
  AdminTicketPriority,
  AdminTicketCategory,
  AdminTicketFilters,
  AdminTicketListResponse,
  AdminTicketMessage,
  AdminSupportStats,
  UpdateTicketData,
  ReplyToTicketData,
  AIAgent,
  AIAgentStatus,
  AIAgentType,
  AIAgentFilters,
  AIAgentListResponse,
  AIAgentMetrics,
  AIAgentConfig,
  UpdateAIAgentConfigData,
  AIAgentStats,
} from './admin-extended'

// Admin Users (extended exports from admin-users.ts)
export {
  useAdminUsers,
  useAdminUserStats,
  useActivateUser,
  useDeactivateUser,
  useSuspendUser,
  useChangeUserRole,
} from './admin-users'
export type {
  AdminUserListFilters,
  AdminUserListResponse,
  AdminUserStats,
} from './admin-users'
