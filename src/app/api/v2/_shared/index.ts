/**
 * API V2 Shared Utilities
 *
 * Re-exports all shared utilities for API routes.
 */

// Authentication
export {
  requireAuth,
  requireRole,
  requireVerifiedEmail,
  optionalAuth,
  UnauthorizedError,
  ForbiddenError,
  type AuthenticatedUser,
  type UserRole,
} from './auth'

// Response helpers
export {
  successResponse,
  successWithMessage,
  errorResponse,
  handleError,
  notFoundResponse,
  badRequestResponse,
  createdResponse,
  noContentResponse,
  paginatedResponse,
  type ApiResponse,
  type PaginatedData,
} from './response'

// Cache headers
export {
  withCacheHeaders,
  cachedResponse,
  checkETag,
  notModifiedResponse,
  type CacheControlOptions,
} from './cache-headers'

// Validation
export {
  validateBody,
  validateQuery,
  validateParams,
  // Common schemas
  paginationSchema,
  sortingSchema,
  uuidSchema,
  emailSchema,
  dateRangeSchema,
  // Document schemas
  documentTypeSchema,
  uploadDocumentSchema,
  updateDocumentMetadataSchema,
  // Verification schemas
  verificationTierSchema,
  startVerificationSchema,
  recordVerificationResultSchema,
  verifyBVNSchema,
  verifyNINSchema,
  livenessCheckSchema,
  faceMatchSchema,
  // User schemas
  userRoleSchema,
  updateProfileSchema,
  updateSettingsSchema,
  onboardingStepSchema,
  changeRoleSchema,
  listUsersQuerySchema,
  // Sponsorship schemas
  sponsorRelationshipSchema,
  commitmentPeriodSchema,
  currencySchema,
  createSponsorshipSchema,
  terminateSponsorshipSchema,
  rejectSponsorshipSchema,
  sendInvitationSchema,
  createAttestationSchema,
  rejectAttestationSchema,
  listSponsorshipsQuerySchema,
  listInvitationsQuerySchema,
  listAttestationsQuerySchema,
  // University schemas
  intakeSeasonSchema,
  programTypeSchema,
  applicationStatusSchema,
  enrollmentStatusSchema,
  fundingPeriodSchema,
  createApplicationSchema,
  withdrawApplicationSchema,
  listApplicationsQuerySchema,
  listProgramsQuerySchema,
  listEnrollmentsQuerySchema,
  createProgramSchema,
  approveApplicationSchema,
  rejectApplicationSchema,
  createEnrollmentSchema,
  activateEnrollmentSchema,
  // Payment schemas
  transactionTypeSchema,
  transactionStatusSchema,
  subscriptionPlanTypeSchema,
  billingCycleSchema,
  initializeWalletFundingSchema,
  initializePaymentSchema,
  refundPaymentSchema,
  reserveCreditsSchema,
  completeReservationSchema,
  cancelReservationSchema,
  debitCreditsSchema,
  createSubscriptionSchema,
  cancelSubscriptionSchema,
  pauseSubscriptionSchema,
  listTransactionsQuerySchema,
  listReservationsQuerySchema,
  listSubscriptionsQuerySchema,
  // Banking schemas
  bankAccountStatusSchema,
  linkBankAccountSchema,
  exchangeMonoCodeSchema,
  disconnectBankAccountSchema,
  syncBankBalanceSchema,
  fetchBankStatementSchema,
  listBankAccountsQuerySchema,
  listBankStatementsQuerySchema,
  // Settings schemas
  settingsUpdateProfileSchema,
  notificationPreferencesSchema,
  privacySettingsSchema,
  appearanceSettingsSchema,
  completeOnboardingStepSchema,
  skipOnboardingSchema,
  requestDataExportSchema,
  requestAccountDeletionSchema,
} from './validation'

// Authorization
export {
  // Core functions
  authorize,
  requireAuthorization,
  buildAuthContext,
  getPolicy,
  authorizationErrorResponse,
  // Resource-specific functions
  authorizeDocument,
  authorizeSponsorship,
  authorizeApplication,
  authorizeDisbursement,
  authorizeWallet,
  // Convenience assertions
  assertCanReadDocument,
  assertCanUpdateDocument,
  assertCanDeleteDocument,
  assertCanReadSponsorship,
  assertCanApproveSponsorship,
  assertCanReadDisbursement,
  assertCanTransferFromWallet,
  // Types
  type ResourceType,
  type Action,
  type AuthorizationContext,
  type AuthorizationDecision,
  // Re-exported from domain
  AuthorizationError,
} from './authorization'
