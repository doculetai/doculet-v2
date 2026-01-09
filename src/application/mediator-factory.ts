/**
 * Mediator Factory
 *
 * Creates a configured mediator instance with all registered handlers.
 * This factory is used to bootstrap the application layer.
 *
 * The handlers are registered lazily (via factories) to avoid circular
 * dependencies and allow for dependency injection of repositories.
 */

import { SimpleMediator } from './shared/cqrs/mediator'
import { createCachedQueryHandler, userCacheKey, userCacheTags } from './shared/decorators/cached-query'
import { CacheTTL } from '@/infrastructure/cache/cache-keys'
import { CombinedVerificationSupabaseRepository } from '@/infrastructure/persistence/supabase/combined-verification-repository'
// createClient imported dynamically in registerCombinedVerificationHandlers
// import { createClient } from '@/infrastructure/persistence/supabase/client'
import { IPEDSRepository } from '@/infrastructure/persistence/ipeds-repository'
import { IPEDSServiceAdapter } from '@/infrastructure/services/ipeds-service-adapter'
import {
  GetSponsorDisbursementsHandler,
  GetDisbursementByIdHandler,
  GetPendingDisbursementsHandler,
  GetDisbursementStatisticsHandler,
} from './disbursement/queries'
import {
  CreateDisbursementHandler,
  ApproveDisbursementHandler,
  RejectDisbursementHandler,
  ProcessDisbursementHandler,
  CompleteDisbursementHandler,
  CancelDisbursementHandler,
} from './disbursement/commands'

// Repositories (will be injected)
import type { IDocumentRepository } from '@/domain/document/repositories'
import type { IVerificationRepository } from '@/domain/verification/repositories'
import type { IUserRepository } from '@/domain/user/repositories'
import type { INotificationRepository } from '@/domain/notification/repositories'
import type { INotificationPreferenceChecker } from '@/domain/notification/services'
import type {
  ISponsorshipRepository,
  ISponsorInvitationRepository,
  IAttestationRepository,
  IDisbursementRepository,
} from '@/domain/sponsorship/repositories'
import type { IApplicationRepository, IProgramRepository, IEnrollmentRepository } from '@/domain/university/repositories'
import type { IWalletRepository, ITransactionRepository, ISubscriptionRepository, IPaymentRepository, ICreditRepository, ICreditPackageRepository } from '@/domain/payment/repositories'
import type { IBankAccountRepository } from '@/domain/banking/repositories'
import type { IStudentRepository } from '@/domain/student/repositories'
import type { IIdentityVerificationRepository } from '@/domain/identity/repositories'
import type { IBrandingConfigRepository } from '@/domain/shared/branding/repositories'
import type { ITrustScoreService } from '@/application/student/services/trust-score-service'

// Verification Handlers
import {
  StartVerificationHandler,
  RecordVerificationResultHandler,
  RecordFraudSignalHandler,
  CalculateTrustScoreHandler,
  CompleteVerificationHandler,
  RejectVerificationHandler,
  ExpireVerificationHandler,
  RequestManualReviewHandler,
  ApproveSponsorVerificationHandler,
  RejectSponsorVerificationHandler,
  GenerateCombinedCertificateHandler,
} from './verification/commands'

import {
  GetVerificationByIdHandler as GetVerificationByIdHandlerFromVerification,
  GetDocumentVerificationsHandler,
  GetUserVerificationsHandler as GetUserDocumentVerificationsHandler,
  GetVerificationStatusHandler as GetVerificationStatusHandlerFromVerification,
  GetPendingReviewsHandler,
  GetVerificationStatisticsHandler,
  GetFraudSignalsHandler,
  GetSponsorVerificationsHandler,
  GetCombinedVerificationHandler,
  GetVerificationQueueHandler,
} from './verification/queries'

// User Handlers
import {
  CreateUserHandler,
  UpdateProfileHandler,
  UpdateSettingsHandler,
  CompleteOnboardingStepHandler,
  ActivateUserHandler,
  DeactivateUserHandler,
  SuspendUserHandler,
  ChangeRoleHandler,
  DeleteUserHandler,
  SkipOnboardingHandler,
  RequestAccountDeletionHandler,
  RequestDataExportHandler,
} from './user/commands'

import {
  GetUserByIdHandler,
  GetUserByEmailHandler,
  GetUserProfileHandler,
  GetUserProfileQuery,
  GetUserSettingsHandler,
  GetOnboardingStatusHandler,
  ListUsersHandler,
  GetUserStatisticsHandler,
} from './user/queries'

// Notification Handlers
import {
  SendNotificationHandler,
  MarkQueuedHandler,
  MarkSentHandler,
  MarkDeliveredHandler,
  MarkFailedHandler,
  ScheduleRetryHandler,
  CancelNotificationHandler,
  MarkAsReadHandler,
  MarkAllAsReadHandler,
  MarkAsUnreadHandler,
  DeleteNotificationHandler,
} from './notification/commands'

import {
  GetNotificationByIdHandler,
  GetUserNotificationsHandler,
  GetPendingNotificationsHandler,
  GetNotificationStatsHandler,
  GetUnreadCountHandler,
} from './notification/queries'

// Sponsorship Handlers
import {
  CreateSponsorshipHandler,
  AcceptSponsorshipHandler,
  RejectSponsorshipHandler,
  TerminateSponsorshipHandler,
  SendInvitationHandler,
  AcceptInvitationHandler,
  DeclineInvitationHandler,
  ResendInvitationHandler,
  CreateAttestationHandler,
  SubmitAttestationHandler,
  ApproveAttestationHandler,
  RejectAttestationHandler,
} from './sponsorship/commands'

import {
  GetSponsorshipByIdHandler,
  GetStudentSponsorshipsHandler,
  GetSponsorSponsorshipsHandler,
  GetSponsorSponsorshipsQuery,
  GetInvitationByTokenHandler,
  GetPendingInvitationsHandler,
  GetSponsorInvitationsHandler,
  GetAttestationByIdHandler,
  GetSponsorshipAttestationsHandler,
  GetSponsorAttestationsHandler,
  GetSponsorshipStatisticsHandler,
  GetSponsorAnalyticsHandler,
} from './sponsorship/queries'

// University Handlers
import {
  CreateApplicationHandler,
  UpdateApplicationHandler,
  SubmitApplicationHandler,
  ApproveApplicationHandler,
  RejectApplicationHandler,
  WaitlistApplicationHandler,
  RequestDocumentsHandler,
  WithdrawApplicationHandler,
  CreateProgramHandler,
  UpdateProgramHandler,
  ArchiveProgramHandler,
  CreateEnrollmentHandler,
  ConfirmEnrollmentHandler,
  DeferEnrollmentHandler,
  CancelEnrollmentHandler,
} from './university/commands'

import {
  GetApplicationByIdHandler,
  GetStudentApplicationsHandler,
  GetProgramApplicationsHandler,
  GetProgramByIdHandler,
  GetProgramsHandler,
  GetEnrollmentByIdHandler,
  GetStudentEnrollmentsHandler,
  GetUniversityAnalyticsHandler,
  GetApplicationsHandler,
} from './university/queries'

// Payment Handlers
import {
  CreateWalletHandler,
  FundWalletHandler,
  DebitWalletHandler,
  ReserveCreditsHandler,
  CompleteReservationHandler,
  CancelReservationHandler,
  UseFreeVerificationHandler,
  ResetFreeQuotaHandler,
  FreezeWalletHandler,
  UnfreezeWalletHandler,
  CancelExpiredReservationsHandler,
  CreateTransactionHandler,
  CreateFundingTransactionHandler,
  CompleteTransactionHandler,
  FailTransactionHandler,
  CancelTransactionHandler,
  RefundTransactionHandler,
  ExpireTransactionsHandler,
  CreateSubscriptionHandler,
  ActivateSubscriptionHandler,
  RenewSubscriptionHandler,
  UpgradeSubscriptionHandler,
  DowngradeSubscriptionHandler,
  CancelSubscriptionHandler,
  PauseSubscriptionHandler,
  ResumeSubscriptionHandler,
  ExpireSubscriptionsHandler,
  SetAutoRenewHandler,
  InitializeWalletFundingHandler,
  PurchaseCreditsHandler,
  ConsumeCreditsHandler,
  ExpireCreditsHandler,
  ActivateCreditsHandler,
  CreateCreditPackageHandler,
  UpdateCreditPackageHandler,
  ActivateCreditPackageHandler,
  DeactivateCreditPackageHandler,
} from './payment/commands'

import {
  GetWalletByUserIdHandler,
  GetWalletBalanceHandler,
  GetWalletBalanceQuery,
  CheckWalletExistsHandler,
  CanAffordHandler,
  CanVerifyHandler,
  GetWalletReservationsHandler,
  GetFreeVerificationQuotaHandler,
  GetWalletStatsHandler,
  GetLowBalanceWalletsHandler,
  GetFrozenWalletsHandler,
  GetTransactionByIdHandler,
  GetTransactionByReferenceHandler,
  GetUserTransactionsHandler,
  GetRecentTransactionsHandler,
  GetTransactionStatsHandler,
  GetPendingTransactionsHandler,
  GetSubscriptionByIdHandler,
  GetUserSubscriptionHandler,
  GetSubscriptionStatsHandler,
  GetAvailablePlansHandler,
  CheckHasSubscriptionHandler,
  GetExpiringSubscriptionsHandler,
  CheckVerificationEligibilityHandler,
  GetPaymentByReferenceHandler,
  GetUserPaymentsHandler,
  GetPaymentStatsHandler,
  GetUserCreditsHandler,
  GetCreditBalanceHandler,
  GetCreditHistoryHandler,
  GetExpiringCreditsHandler,
  GetCreditPackagesHandler,
  GetCreditPackageHandler,
} from './payment/queries'

// Payment Commands
import {
  InitializePaymentHandler,
  VerifyPaymentHandler,
  RefundPaymentHandler,
} from './payment/commands'

// Domain Service Interfaces
import type { IPaymentService } from '@/domain/payment/services'
import type { IIdentityVerificationService } from '@/domain/identity/services'

// Infrastructure Service Factories (for default implementations)
import { createPaymentService } from '@/infrastructure/services/paystack/paystack-adapter'

// Identity Handlers
import {
  StartBVNVerificationHandler,
  StartNINVerificationHandler,
  CheckLivenessHandler,
  MatchFaceHandler,
  FailVerificationHandler,
} from './identity/commands'

import {
  GetVerificationByIdHandler as GetVerificationByIdHandlerFromIdentity,
  GetUserVerificationsHandler,
  GetVerificationStatusHandler as GetVerificationStatusHandlerFromIdentity,
  HasPendingVerificationHandler,
} from './identity/queries'

// Banking Handlers
import {
  LinkBankAccountHandler,
  SyncBankBalanceHandler,
  DisconnectBankAccountHandler,
  MarkReauthRequiredHandler,
  ReauthorizeBankAccountHandler,
  FetchBankStatementHandler,
  MarkBankAccountErrorHandler,
} from './banking/commands'

import {
  GetBankAccountByIdHandler,
  GetUserBankAccountsHandler,
  GetActiveBankAccountsHandler,
  GetAccountsNeedingReauthHandler,
  GetBankAccountStatsHandler,
  CheckBankAccountExistsHandler,
  HasActiveAccountHandler,
  GetBankStatementsHandler,
  GetBankStatementByIdHandler,
  AnalyzeStatementHandler,
} from './banking/queries'

// Statement Analysis Service
import { createStatementAnalysisService } from '@/infrastructure/services/banking'

// Student Handlers
import {
  CreateStudentHandler,
  CompleteProfileHandler,
  UpdateAcademicInfoHandler,
  AddDocumentHandler,
  RemoveDocumentHandler,
  AddSponsorHandler,
  SubmitForVerificationHandler,
} from './student/commands'

import {
  GetStudentByIdHandler,
  GetStudentByUserIdHandler,
  GetStudentDocumentsHandler,
  GetStudentSponsorsHandler,
  GetStudentDashboardHandler,
  GetVerificationProgressHandler,
  ListStudentsHandler,
  GetStudentStatisticsHandler,
} from './student/queries'

// Settings Handlers
import {
  GetPaymentPreferencesHandler,
  UpdatePaymentPreferencesHandler,
} from './settings'

// Platform Settings Handlers
import {
  GetPlatformSettingsHandler,
  GetPlatformSettingsByCategoryHandler,
} from './platform/queries/get-platform-settings'
import {
  UpdatePlatformSettingsHandler,
} from './platform/commands/update-platform-settings'

// System Statistics Handlers
import { registerDocumentHandlers } from './document/register-handlers'
import {  GetSystemVerificationStatisticsHandler,
} from './verification/queries/get-system-verification-statistics'

// Branding Handlers
import {
  GetBrandingConfigHandler,
  GetLogoForContextHandler,
  GetFaviconMetadataHandler,
  GetEmailBrandingHandler,
  GetPDFBrandingHandler,
  GetEmailSignatureHandler,
} from './branding/queries'

import {
  UpdateBrandingConfigHandler,
  UploadLogoHandler,
  UploadFaviconHandler,
} from './branding/commands'

// Infrastructure services
import type { PaymentPreferencesService } from '@/infrastructure/services/payment-preferences-service'
import type { IPlatformSettingsRepository } from '@/domain/platform/repositories'

// Supabase types
import type { SupabaseClient } from '@supabase/supabase-js'

/**
 * Repository dependencies for handler creation
 */
export interface AllMediatorDependencies {
  documentRepository: IDocumentRepository
  verificationRepository: IVerificationRepository
  userRepository: IUserRepository
  notificationRepository?: INotificationRepository
  notificationPreferenceChecker?: INotificationPreferenceChecker
  // Sponsorship context
  sponsorshipRepository?: ISponsorshipRepository
  invitationRepository?: ISponsorInvitationRepository
  attestationRepository?: IAttestationRepository
  disbursementRepository?: IDisbursementRepository
  // University context
  applicationRepository?: IApplicationRepository
  programRepository?: IProgramRepository
  enrollmentRepository?: IEnrollmentRepository
  // Payment context
  walletRepository?: IWalletRepository
  transactionRepository?: ITransactionRepository
  subscriptionRepository?: ISubscriptionRepository
  paymentRepository?: IPaymentRepository
  creditRepository?: ICreditRepository
  creditPackageRepository?: ICreditPackageRepository
  paymentService?: IPaymentService
  // Banking context
  bankAccountRepository?: IBankAccountRepository
  // Student context
  studentRepository?: IStudentRepository
  trustScoreService?: ITrustScoreService
  // Identity context
  identityRepository?: IIdentityVerificationRepository
  identityService?: IIdentityVerificationService
  // Branding context
  brandingRepository?: IBrandingConfigRepository
  // Asset storage and favicon generator (for upload commands)
  assetStorage?: {
    uploadLogo: (file: { buffer: Buffer; mimeType: string; originalName: string }) => Promise<string>
    uploadFavicon: (file: { buffer: Buffer; mimeType: string }, path: string) => Promise<string>
  }
  faviconGenerator?: {
    generateSizes: (
      file: { buffer: Buffer; mimeType: string },
      sizes: Array<{ width: number; height: number }>
    ) => Promise<Array<{ width: number; height: number; path: string }>>
    generateAppleTouchIcon: (file: { buffer: Buffer; mimeType: string }) => Promise<string>
  }
  // Settings context
  paymentPreferencesService?: PaymentPreferencesService
  // Platform settings context
  platformSettingsRepository?: IPlatformSettingsRepository
  // System statistics (requires Supabase client for direct queries)
  supabaseClient?: SupabaseClient
}

export interface HandlerDependencies extends AllMediatorDependencies {
  supabaseClient: SupabaseClient;
}

/**
 * Create a fully configured mediator with all handlers registered
 */
export function createConfiguredMediator(deps: HandlerDependencies): SimpleMediator {
  const mediator = new SimpleMediator()

  registerDocumentHandlers(mediator, {
    documentRepository: deps.documentRepository,
    supabaseClient: deps.supabaseClient,
  })

  // =========================================================================
  // Verification Command Handlers
  // =========================================================================

  mediator.registerCommandHandler('verification.start', () => new StartVerificationHandler(deps.verificationRepository))
  mediator.registerCommandHandler('verification.recordResult', () => new RecordVerificationResultHandler(deps.verificationRepository))
  mediator.registerCommandHandler('verification.recordFraudSignal', () => new RecordFraudSignalHandler(deps.verificationRepository))
  mediator.registerCommandHandler('verification.calculateTrustScore', () => {
    if (!deps.trustScoreService) {
      throw new Error('TrustScoreService is required for CalculateTrustScoreHandler')
    }
    return new CalculateTrustScoreHandler(deps.verificationRepository, deps.trustScoreService)
  })
  mediator.registerCommandHandler('verification.complete', () => new CompleteVerificationHandler(deps.verificationRepository))
  mediator.registerCommandHandler('verification.reject', () => new RejectVerificationHandler(deps.verificationRepository))
  mediator.registerCommandHandler('verification.expireAll', () => new ExpireVerificationHandler(deps.verificationRepository))
    mediator.registerCommandHandler('verification.requestManualReview', () => new RequestManualReviewHandler(deps.verificationRepository))
    
    // Combined certificate generation (requires repositories and IPEDS service)
    if (deps.documentRepository && deps.sponsorshipRepository && deps.bankAccountRepository) {
      // Note: createClient is async, but we can't use await here
      // This will be handled at runtime when the handler is called
      // For now, we'll pass the dependencies and let the handler create the client
      const combinedVerificationRepository = deps.supabaseClient 
        ? new CombinedVerificationSupabaseRepository(deps.supabaseClient)
        : null
      const ipedsRepository = deps.supabaseClient 
        ? new IPEDSRepository(deps.supabaseClient)
        : null
      const ipedsService = ipedsRepository 
        ? new IPEDSServiceAdapter(ipedsRepository)
        : null
      
      if (combinedVerificationRepository && ipedsService && deps.sponsorshipRepository && deps.bankAccountRepository && deps.documentRepository) {
        const sponsorshipRepo = deps.sponsorshipRepository
        const bankAccountRepo = deps.bankAccountRepository
        mediator.registerCommandHandler('verification.generateCombinedCertificate', () =>
          new GenerateCombinedCertificateHandler(
            combinedVerificationRepository,
            deps.documentRepository,
            sponsorshipRepo,
            bankAccountRepo,
            ipedsService
          )
        )
      }
    }

  // Sponsor verification commands (require sponsorship repository)
  if (deps.sponsorshipRepository) {
    const sponsorshipRepo = deps.sponsorshipRepository
    mediator.registerCommandHandler('verification.approveSponsorVerification', () =>
      new ApproveSponsorVerificationHandler(deps.verificationRepository, sponsorshipRepo)
    )
    mediator.registerCommandHandler('verification.rejectSponsorVerification', () =>
      new RejectSponsorVerificationHandler(deps.verificationRepository, sponsorshipRepo)
    )
  }

  // =========================================================================
  // Verification Query Handlers
  // =========================================================================

  mediator.registerQueryHandler('verification.getById', () => new GetVerificationByIdHandlerFromVerification(deps.verificationRepository))
  mediator.registerQueryHandler('verification.getByDocument', () => new GetDocumentVerificationsHandler(deps.verificationRepository))
  mediator.registerQueryHandler('verification.getByUser', () => new GetUserDocumentVerificationsHandler(deps.verificationRepository))
  mediator.registerQueryHandler('verification.getStatus', () => new GetVerificationStatusHandlerFromVerification(deps.verificationRepository))
  mediator.registerQueryHandler('verification.getPendingReviews', () => new GetPendingReviewsHandler(deps.verificationRepository))
  mediator.registerQueryHandler('verification.getStatistics', () => new GetVerificationStatisticsHandler(deps.verificationRepository))
  mediator.registerQueryHandler('verification.getFraudSignals', () => new GetFraudSignalsHandler(deps.verificationRepository))
  mediator.registerQueryHandler('verification.getQueue', () => new GetVerificationQueueHandler(deps.verificationRepository))
  
  // Sponsor verifications handler (requires multiple repositories)
  if (deps.sponsorshipRepository && deps.userRepository) {
    const sponsorshipRepo = deps.sponsorshipRepository
    const userRepo = deps.userRepository
    const _documentRepo = deps.documentRepository
    mediator.registerQueryHandler('verification.getSponsorVerifications', () =>
      new GetSponsorVerificationsHandler(
        deps.verificationRepository,
        sponsorshipRepo,
        userRepo,
        deps.documentRepository as any // Assert as any for now, will fix typing later
      )
    )
  }

  // Combined verification handler (requires multiple repositories and IPEDS service)
  if (
    deps.sponsorshipRepository &&
    deps.bankAccountRepository
  ) {
    // Capture variables to ensure they are non-undefined in closures
    const documentRepo = deps.documentRepository
    const sponsorshipRepo = deps.sponsorshipRepository
    const bankAccountRepo = deps.bankAccountRepository

    // Lazy import to avoid circular dependencies
    const registerCombinedVerificationHandlers = async () => {
      const { CombinedVerificationSupabaseRepository } = await import(
        '@/infrastructure/persistence/supabase/combined-verification-repository'
      )
      const { createClient } = await import('@/infrastructure/persistence/supabase/client')
      const { IPEDSRepository } = await import('@/infrastructure/persistence/ipeds-repository')
      const { IPEDSServiceAdapter } = await import('@/infrastructure/services/ipeds-service-adapter')

      const supabase = await createClient()
      const combinedVerificationRepository = new CombinedVerificationSupabaseRepository(supabase)
      const ipedsRepository = new IPEDSRepository(supabase)
      const ipedsService = new IPEDSServiceAdapter(ipedsRepository)

      mediator.registerQueryHandler('verification.getCombined', () =>
        new GetCombinedVerificationHandler(
          combinedVerificationRepository,
          documentRepo,
          sponsorshipRepo,
          bankAccountRepo,
          ipedsService
        )
      )
    }

    // Register immediately (async registration)
    registerCombinedVerificationHandlers().catch(console.error)
  }

  // =========================================================================
  // User Command Handlers
  // =========================================================================

  mediator.registerCommandHandler('user.createUser', () => new CreateUserHandler(deps.userRepository))
  mediator.registerCommandHandler('user.updateProfile', () => new UpdateProfileHandler(deps.userRepository))
  mediator.registerCommandHandler('user.updateSettings', () => new UpdateSettingsHandler(deps.userRepository))
  mediator.registerCommandHandler('user.completeOnboardingStep', () => new CompleteOnboardingStepHandler(deps.userRepository))
  mediator.registerCommandHandler('user.activate', () => new ActivateUserHandler(deps.userRepository))
  mediator.registerCommandHandler('user.activateUser', () => new ActivateUserHandler(deps.userRepository))
  mediator.registerCommandHandler('user.deactivate', () => new DeactivateUserHandler(deps.userRepository))
  mediator.registerCommandHandler('user.deactivateUser', () => new DeactivateUserHandler(deps.userRepository))
  mediator.registerCommandHandler('user.suspendUser', () => new SuspendUserHandler(deps.userRepository))
  mediator.registerCommandHandler('user.changeRole', () => new ChangeRoleHandler(deps.userRepository))
  mediator.registerCommandHandler('user.delete', () => new DeleteUserHandler(deps.userRepository))
  mediator.registerCommandHandler('user.skipOnboarding', () => new SkipOnboardingHandler(deps.userRepository))
  mediator.registerCommandHandler('user.requestAccountDeletion', () => new RequestAccountDeletionHandler(deps.userRepository))
  mediator.registerCommandHandler('user.requestDataExport', () => new RequestDataExportHandler(deps.userRepository))

  // =========================================================================
  // User Query Handlers
  // =========================================================================

  mediator.registerQueryHandler('user.getById', () => new GetUserByIdHandler(deps.userRepository))
  mediator.registerQueryHandler('user.getByEmail', () => new GetUserByEmailHandler(deps.userRepository))
  // Apply caching to GetUserProfileHandler (5min TTL, user-scoped)
  mediator.registerQueryHandler('user.getProfile', () => {
    const handler = new GetUserProfileHandler(deps.userRepository)
    return createCachedQueryHandler(handler, {
      key: (query) => {
        const q = query as GetUserProfileQuery
        return userCacheKey('profile', q.userId)
      },
      ttlSeconds: CacheTTL.mediumTerm, // 5 minutes
      tags: (query) => {
        const q = query as GetUserProfileQuery
        return userCacheTags(q.userId, 'profile')
      },
    })
  })
  mediator.registerQueryHandler('user.getSettings', () => new GetUserSettingsHandler(deps.userRepository))
  mediator.registerQueryHandler('user.getOnboardingStatus', () => new GetOnboardingStatusHandler(deps.userRepository))
  mediator.registerQueryHandler('user.listUsers', () => new ListUsersHandler(deps.userRepository))
  mediator.registerQueryHandler('user.getStatistics', () => new GetUserStatisticsHandler(deps.userRepository))

  // =========================================================================
  // Notification Command Handlers
  // =========================================================================

  if (deps.notificationRepository) {
    const notificationRepository = deps.notificationRepository
    mediator.registerCommandHandler('notification.send', () => new SendNotificationHandler(notificationRepository, deps.notificationPreferenceChecker))
    mediator.registerCommandHandler('notification.markQueued', () => new MarkQueuedHandler(notificationRepository))
    mediator.registerCommandHandler('notification.markSent', () => new MarkSentHandler(notificationRepository))
    mediator.registerCommandHandler('notification.markDelivered', () => new MarkDeliveredHandler(notificationRepository))
    mediator.registerCommandHandler('notification.markFailed', () => new MarkFailedHandler(notificationRepository))
    mediator.registerCommandHandler('notification.scheduleRetry', () => new ScheduleRetryHandler(notificationRepository))
    mediator.registerCommandHandler('notification.cancel', () => new CancelNotificationHandler(notificationRepository))
    mediator.registerCommandHandler('notification.markAsRead', () => new MarkAsReadHandler(notificationRepository))
    mediator.registerCommandHandler('notification.markAllAsRead', () => new MarkAllAsReadHandler(notificationRepository))
    mediator.registerCommandHandler('notification.markAsUnread', () => new MarkAsUnreadHandler(notificationRepository))
    mediator.registerCommandHandler('notification.delete', () => new DeleteNotificationHandler(notificationRepository))

    // =========================================================================
    // Notification Query Handlers
    // =========================================================================

    mediator.registerQueryHandler('notification.getById', () => new GetNotificationByIdHandler(notificationRepository))
    mediator.registerQueryHandler('notification.getUserNotifications', () => new GetUserNotificationsHandler(notificationRepository))
    mediator.registerQueryHandler('notification.getPending', () => new GetPendingNotificationsHandler(notificationRepository))
    mediator.registerQueryHandler('notification.getStats', () => new GetNotificationStatsHandler(notificationRepository))
    mediator.registerQueryHandler('notification.getUnreadCount', () => new GetUnreadCountHandler(notificationRepository))
  }

  // =========================================================================
  // Sponsorship Command Handlers
  // =========================================================================

  if (deps.sponsorshipRepository && deps.invitationRepository && deps.attestationRepository) {
    const sponsorshipRepository = deps.sponsorshipRepository
    const invitationRepository = deps.invitationRepository
    const attestationRepository = deps.attestationRepository

    // Sponsorship lifecycle
    mediator.registerCommandHandler('sponsorship.create', () => new CreateSponsorshipHandler(sponsorshipRepository))
    mediator.registerCommandHandler('sponsorship.accept', () => new AcceptSponsorshipHandler(sponsorshipRepository))
    mediator.registerCommandHandler('sponsorship.reject', () => new RejectSponsorshipHandler(sponsorshipRepository))
    mediator.registerCommandHandler('sponsorship.terminate', () => new TerminateSponsorshipHandler(sponsorshipRepository))

    // Invitation management
    mediator.registerCommandHandler('sponsorship.sendInvitation', () => new SendInvitationHandler(invitationRepository))
    mediator.registerCommandHandler('sponsorship.acceptInvitation', () => new AcceptInvitationHandler(invitationRepository, sponsorshipRepository))
    mediator.registerCommandHandler('sponsorship.declineInvitation', () => new DeclineInvitationHandler(invitationRepository))
    mediator.registerCommandHandler('sponsorship.resendInvitation', () => new ResendInvitationHandler(invitationRepository))

    // Attestation workflow
    mediator.registerCommandHandler('sponsorship.createAttestation', () => new CreateAttestationHandler(attestationRepository, sponsorshipRepository))
    mediator.registerCommandHandler('sponsorship.submitAttestation', () => new SubmitAttestationHandler(attestationRepository))
    mediator.registerCommandHandler('sponsorship.approveAttestation', () => new ApproveAttestationHandler(attestationRepository))
    mediator.registerCommandHandler('sponsorship.rejectAttestation', () => new RejectAttestationHandler(attestationRepository))

    // =========================================================================
    // Sponsorship Query Handlers
    // =========================================================================

    // Sponsorship queries
    mediator.registerQueryHandler('sponsorship.getById', () => new GetSponsorshipByIdHandler(sponsorshipRepository))
    mediator.registerQueryHandler('sponsorship.getStudentSponsorships', () => new GetStudentSponsorshipsHandler(sponsorshipRepository))
    // Apply caching to GetSponsorSponsorshipsHandler (30s TTL, user-scoped)
    mediator.registerQueryHandler('sponsorship.getSponsorSponsorships', () => {
      const handler = new GetSponsorSponsorshipsHandler(sponsorshipRepository)
      return createCachedQueryHandler(handler, {
        key: (query) => {
          const q = query as GetSponsorSponsorshipsQuery
          const filtersKey = q.filters ? JSON.stringify(q.filters) : 'default'
          const pageKey = `${q.page ?? 1}-${q.limit ?? 20}`
          return userCacheKey('sponsorships', q.sponsorId, `${filtersKey}-${pageKey}`)
        },
        ttlSeconds: CacheTTL.shortTerm, // 30 seconds
        tags: (query) => {
          const q = query as GetSponsorSponsorshipsQuery
          return userCacheTags(q.sponsorId, 'sponsorships')
        },
      })
    })
    mediator.registerQueryHandler('sponsorship.getStatistics', () => new GetSponsorshipStatisticsHandler(sponsorshipRepository, invitationRepository, attestationRepository))
    
    // Sponsor Analytics
    mediator.registerQueryHandler('sponsorship.getSponsorAnalytics', () =>
      new GetSponsorAnalyticsHandler(
        sponsorshipRepository,
        deps.documentRepository,
        deps.verificationRepository,
        deps.userRepository
      )
    )

    // Disbursement queries
    if (deps.disbursementRepository) {
      const disbursementRepo = deps.disbursementRepository
      mediator.registerQueryHandler('disbursement.getSponsorDisbursements', () =>
        new GetSponsorDisbursementsHandler(disbursementRepo)
      )
      mediator.registerQueryHandler('disbursement.getById', () =>
        new GetDisbursementByIdHandler(disbursementRepo)
      )
      mediator.registerQueryHandler('disbursement.getPending', () =>
        new GetPendingDisbursementsHandler(disbursementRepo)
      )
      mediator.registerQueryHandler('disbursement.getStatistics', () =>
        new GetDisbursementStatisticsHandler(disbursementRepo)
      )
    }

    // Disbursement commands
    if (deps.disbursementRepository && deps.sponsorshipRepository) {
      const disbursementRepo = deps.disbursementRepository
      const sponsorshipRepo = deps.sponsorshipRepository
      mediator.registerCommandHandler('disbursement.create', () =>
        new CreateDisbursementHandler(disbursementRepo, sponsorshipRepo)
      )
      mediator.registerCommandHandler('disbursement.approve', () =>
        new ApproveDisbursementHandler(disbursementRepo)
      )
      mediator.registerCommandHandler('disbursement.reject', () =>
        new RejectDisbursementHandler(disbursementRepo)
      )
      mediator.registerCommandHandler('disbursement.process', () =>
        new ProcessDisbursementHandler(disbursementRepo)
      )
      mediator.registerCommandHandler('disbursement.complete', () =>
        new CompleteDisbursementHandler(disbursementRepo)
      )
      mediator.registerCommandHandler('disbursement.cancel', () =>
        new CancelDisbursementHandler(disbursementRepo)
      )
    }

    // Invitation queries
    mediator.registerQueryHandler('sponsorship.getInvitationByToken', () => new GetInvitationByTokenHandler(invitationRepository))
    mediator.registerQueryHandler('sponsorship.getPendingInvitations', () => new GetPendingInvitationsHandler(invitationRepository))
    
    // GetSponsorInvitationsHandler requires user repository for enrichment
    if (deps.userRepository) {
      mediator.registerQueryHandler('sponsorship.getSponsorInvitations', () => 
        new GetSponsorInvitationsHandler(invitationRepository, deps.userRepository)
      )
    } else {
      mediator.registerQueryHandler('sponsorship.getSponsorInvitations', () => 
        new GetSponsorInvitationsHandler(invitationRepository)
      )
    }

    // Attestation queries
    mediator.registerQueryHandler('sponsorship.getAttestationById', () => new GetAttestationByIdHandler(attestationRepository))
    mediator.registerQueryHandler('sponsorship.getSponsorshipAttestations', () => new GetSponsorshipAttestationsHandler(attestationRepository, sponsorshipRepository))
    // GetSponsorAttestationsHandler requires document and user repositories for enrichment
    if (deps.documentRepository && deps.userRepository) {
      mediator.registerQueryHandler('sponsorship.getSponsorAttestations', () => 
        new GetSponsorAttestationsHandler(
          attestationRepository,
          deps.documentRepository,
          deps.userRepository
        )
      )
    } else {
      mediator.registerQueryHandler('sponsorship.getSponsorAttestations', () => 
        new GetSponsorAttestationsHandler(attestationRepository)
      )
    }
  }

  // =========================================================================
  // University Command Handlers
  // =========================================================================

  if (deps.applicationRepository && deps.programRepository && deps.enrollmentRepository) {
    const applicationRepository = deps.applicationRepository
    const programRepository = deps.programRepository
    const enrollmentRepository = deps.enrollmentRepository

    // Application lifecycle
    mediator.registerCommandHandler('university.createApplication', () => new CreateApplicationHandler(applicationRepository, programRepository))
    mediator.registerCommandHandler('university.updateApplication', () => new UpdateApplicationHandler(applicationRepository))
    mediator.registerCommandHandler('university.submitApplication', () => new SubmitApplicationHandler(applicationRepository))
    mediator.registerCommandHandler('university.approveApplication', () => new ApproveApplicationHandler(applicationRepository))
    mediator.registerCommandHandler('university.rejectApplication', () => new RejectApplicationHandler(applicationRepository))
    mediator.registerCommandHandler('university.waitlistApplication', () => new WaitlistApplicationHandler(applicationRepository))
    mediator.registerCommandHandler('university.requestDocuments', () => new RequestDocumentsHandler(applicationRepository))
    mediator.registerCommandHandler('university.withdrawApplication', () => new WithdrawApplicationHandler(applicationRepository))

    // Program management
    mediator.registerCommandHandler('university.createProgram', () => new CreateProgramHandler(programRepository))
    mediator.registerCommandHandler('university.updateProgram', () => new UpdateProgramHandler(programRepository))
    mediator.registerCommandHandler('university.archiveProgram', () => new ArchiveProgramHandler(programRepository))

    // Enrollment management
    mediator.registerCommandHandler('university.createEnrollment', () => new CreateEnrollmentHandler(enrollmentRepository, applicationRepository))
    mediator.registerCommandHandler('university.confirmEnrollment', () => new ConfirmEnrollmentHandler(enrollmentRepository))
    mediator.registerCommandHandler('university.deferEnrollment', () => new DeferEnrollmentHandler(enrollmentRepository))
    mediator.registerCommandHandler('university.cancelEnrollment', () => new CancelEnrollmentHandler(enrollmentRepository))

    // =========================================================================
    // University Query Handlers
    // =========================================================================

    // Application queries
    mediator.registerQueryHandler('university.getApplicationById', () => new GetApplicationByIdHandler(applicationRepository))
    mediator.registerQueryHandler('university.getStudentApplications', () => new GetStudentApplicationsHandler(applicationRepository))
    mediator.registerQueryHandler('university.getProgramApplications', () => new GetProgramApplicationsHandler(applicationRepository))

    // Program queries
    mediator.registerQueryHandler('university.getProgramById', () => new GetProgramByIdHandler(programRepository))
    mediator.registerQueryHandler('university.getPrograms', () => new GetProgramsHandler(programRepository))

    // Enrollment queries
    mediator.registerQueryHandler('university.getEnrollmentById', () => new GetEnrollmentByIdHandler(enrollmentRepository))
    mediator.registerQueryHandler('university.getStudentEnrollments', () => new GetStudentEnrollmentsHandler(enrollmentRepository))
    mediator.registerQueryHandler('university.getAnalytics', () => new GetUniversityAnalyticsHandler())
    mediator.registerQueryHandler('university.getApplications', () => new GetApplicationsHandler(applicationRepository));  }

  // =========================================================================
  // Payment Command Handlers
  // =========================================================================

  if (deps.walletRepository && deps.transactionRepository && deps.subscriptionRepository) {
    const walletRepository = deps.walletRepository
    const transactionRepository = deps.transactionRepository
    const subscriptionRepository = deps.subscriptionRepository

    // Wallet commands
    mediator.registerCommandHandler('payment.createWallet', () => new CreateWalletHandler(walletRepository))
    mediator.registerCommandHandler('wallet.create', () => new CreateWalletHandler(walletRepository))
    mediator.registerCommandHandler('payment.fundWallet', () => new FundWalletHandler(walletRepository))
    mediator.registerCommandHandler('wallet.fund', () => new FundWalletHandler(walletRepository))
    mediator.registerCommandHandler('payment.debitWallet', () => new DebitWalletHandler(walletRepository))
    mediator.registerCommandHandler('payment.reserveCredits', () => new ReserveCreditsHandler(walletRepository))
    mediator.registerCommandHandler('wallet.reserveCredits', () => new ReserveCreditsHandler(walletRepository))
    mediator.registerCommandHandler('payment.completeReservation', () => new CompleteReservationHandler(walletRepository))
    mediator.registerCommandHandler('wallet.completeReservation', () => new CompleteReservationHandler(walletRepository))
    mediator.registerCommandHandler('payment.cancelReservation', () => new CancelReservationHandler(walletRepository))
    mediator.registerCommandHandler('wallet.cancelReservation', () => new CancelReservationHandler(walletRepository))
    mediator.registerCommandHandler('payment.useFreeVerification', () => new UseFreeVerificationHandler(walletRepository))
    mediator.registerCommandHandler('payment.resetFreeQuota', () => new ResetFreeQuotaHandler(walletRepository))
    mediator.registerCommandHandler('payment.freezeWallet', () => new FreezeWalletHandler(walletRepository))
    mediator.registerCommandHandler('payment.unfreezeWallet', () => new UnfreezeWalletHandler(walletRepository))
    mediator.registerCommandHandler('payment.cancelExpiredReservations', () => new CancelExpiredReservationsHandler(walletRepository))

    // Transaction commands
    mediator.registerCommandHandler('payment.createTransaction', () => new CreateTransactionHandler(transactionRepository))
    mediator.registerCommandHandler('payment.createFundingTransaction', () => new CreateFundingTransactionHandler(transactionRepository))
    mediator.registerCommandHandler('payment.completeTransaction', () => new CompleteTransactionHandler(transactionRepository))
    mediator.registerCommandHandler('payment.failTransaction', () => new FailTransactionHandler(transactionRepository))
    mediator.registerCommandHandler('payment.cancelTransaction', () => new CancelTransactionHandler(transactionRepository))
    mediator.registerCommandHandler('payment.refundTransaction', () => new RefundTransactionHandler(transactionRepository))
    mediator.registerCommandHandler('payment.expireTransactions', () => new ExpireTransactionsHandler(transactionRepository))

    // Subscription commands
    mediator.registerCommandHandler('payment.createSubscription', () => new CreateSubscriptionHandler(subscriptionRepository))
    mediator.registerCommandHandler('payment.activateSubscription', () => new ActivateSubscriptionHandler(subscriptionRepository))
    mediator.registerCommandHandler('payment.renewSubscription', () => new RenewSubscriptionHandler(subscriptionRepository))
    mediator.registerCommandHandler('payment.upgradeSubscription', () => new UpgradeSubscriptionHandler(subscriptionRepository))
    mediator.registerCommandHandler('payment.cancelSubscription', () => new CancelSubscriptionHandler(subscriptionRepository))
    mediator.registerCommandHandler('payment.pauseSubscription', () => new PauseSubscriptionHandler(subscriptionRepository))
    mediator.registerCommandHandler('payment.resumeSubscription', () => new ResumeSubscriptionHandler(subscriptionRepository))
    mediator.registerCommandHandler('payment.expireSubscriptions', () => new ExpireSubscriptionsHandler(subscriptionRepository))
    mediator.registerCommandHandler('payment.setAutoRenew', () => new SetAutoRenewHandler(subscriptionRepository))
    mediator.registerCommandHandler('subscription.downgrade', () => new DowngradeSubscriptionHandler(subscriptionRepository))

    // Credit commands
    if (deps.creditRepository && deps.creditPackageRepository && deps.paymentRepository) {
      const creditRepository = deps.creditRepository
      const creditPackageRepository = deps.creditPackageRepository
      const paymentRepository = deps.paymentRepository
      const paymentService = deps.paymentService ?? createPaymentService()

      mediator.registerCommandHandler('credit.purchase', () =>
        new PurchaseCreditsHandler(creditPackageRepository, paymentRepository, paymentService)
      )
      mediator.registerCommandHandler('credit.consume', () => new ConsumeCreditsHandler(creditRepository))
      mediator.registerCommandHandler('credit.expire', () => new ExpireCreditsHandler(creditRepository))
      mediator.registerCommandHandler('credit.activate', () => new ActivateCreditsHandler(creditRepository))
    }

    // Credit package commands (admin only)
    if (deps.creditPackageRepository) {
      const creditPackageRepository = deps.creditPackageRepository

      mediator.registerCommandHandler('creditPackage.create', () => new CreateCreditPackageHandler(creditPackageRepository))
      mediator.registerCommandHandler('creditPackage.update', () => new UpdateCreditPackageHandler(creditPackageRepository))
      mediator.registerCommandHandler('creditPackage.activate', () => new ActivateCreditPackageHandler(creditPackageRepository))
      mediator.registerCommandHandler('creditPackage.deactivate', () => new DeactivateCreditPackageHandler(creditPackageRepository))
    }

    // Initialize wallet funding (requires payment service)
    const paymentService = deps.paymentService ?? createPaymentService()
    mediator.registerCommandHandler('wallet.initializeFunding', () =>
      new InitializeWalletFundingHandler(walletRepository, transactionRepository, paymentService)
    )

    // Payment commands (new)
    if (deps.paymentRepository) {
      const paymentRepository = deps.paymentRepository
      mediator.registerCommandHandler('payment.initialize', () =>
        new InitializePaymentHandler(paymentRepository, paymentService)
      )
      mediator.registerCommandHandler('payment.verify', () =>
        new VerifyPaymentHandler(paymentRepository, paymentService, transactionRepository, walletRepository)
      )
      mediator.registerCommandHandler('payment.refund', () =>
        new RefundPaymentHandler(paymentRepository, paymentService, transactionRepository, walletRepository)
      )

      // Payment queries
      mediator.registerQueryHandler('payment.getByReference', () =>
        new GetPaymentByReferenceHandler(paymentRepository)
      )
      mediator.registerQueryHandler('payment.getUserPayments', () =>
        new GetUserPaymentsHandler(paymentRepository)
      )
      mediator.registerQueryHandler('payment.getStats', () =>
        new GetPaymentStatsHandler(paymentRepository)
      )
    }

    // =========================================================================
    // Payment Query Handlers
    // =========================================================================

    // Wallet queries
    mediator.registerQueryHandler('payment.getWalletByUserId', () => new GetWalletByUserIdHandler(walletRepository))
    mediator.registerQueryHandler('wallet.getByUserId', () => new GetWalletByUserIdHandler(walletRepository))
    // Apply caching to GetWalletBalanceHandler (60s TTL, user-scoped)
    mediator.registerQueryHandler('wallet.getBalance', () => {
      const handler = new GetWalletBalanceHandler(walletRepository)
      return createCachedQueryHandler(handler, {
        key: (query) => {
          const q = query as GetWalletBalanceQuery
          return userCacheKey('wallet-balance', q.userId)
        },
        ttlSeconds: 60, // 60 seconds
        tags: (query) => {
          const q = query as GetWalletBalanceQuery
          return userCacheTags(q.userId, 'wallet')
        },
      })
    })
    mediator.registerQueryHandler('wallet.checkVerificationEligibility', () => new CheckVerificationEligibilityHandler(walletRepository))
    mediator.registerQueryHandler('wallet.getReservations', () => new GetWalletReservationsHandler(walletRepository))
    mediator.registerQueryHandler('payment.getWalletBalance', () => new GetWalletBalanceHandler(walletRepository))
    mediator.registerQueryHandler('payment.checkWalletExists', () => new CheckWalletExistsHandler(walletRepository))
    mediator.registerQueryHandler('payment.canAfford', () => new CanAffordHandler(walletRepository))
    mediator.registerQueryHandler('payment.canVerify', () => new CanVerifyHandler(walletRepository))
    mediator.registerQueryHandler('payment.getWalletReservations', () => new GetWalletReservationsHandler(walletRepository))
    mediator.registerQueryHandler('payment.getFreeVerificationQuota', () => new GetFreeVerificationQuotaHandler(walletRepository))
    mediator.registerQueryHandler('payment.getWalletStats', () => new GetWalletStatsHandler(walletRepository))
    mediator.registerQueryHandler('payment.getLowBalanceWallets', () => new GetLowBalanceWalletsHandler(walletRepository))
    mediator.registerQueryHandler('payment.getFrozenWallets', () => new GetFrozenWalletsHandler(walletRepository))

    // Transaction queries
    mediator.registerQueryHandler('payment.getTransactionById', () => new GetTransactionByIdHandler(transactionRepository))
    mediator.registerQueryHandler('payment.getTransactionByReference', () => new GetTransactionByReferenceHandler(transactionRepository))
    mediator.registerQueryHandler('payment.getUserTransactions', () => new GetUserTransactionsHandler(transactionRepository))
    mediator.registerQueryHandler('payment.getRecentTransactions', () => new GetRecentTransactionsHandler(transactionRepository))
    mediator.registerQueryHandler('payment.getTransactionStats', () => new GetTransactionStatsHandler(transactionRepository))
    mediator.registerQueryHandler('payment.getPendingTransactions', () => new GetPendingTransactionsHandler(transactionRepository))

    // Subscription queries
    mediator.registerQueryHandler('payment.getSubscriptionById', () => new GetSubscriptionByIdHandler(subscriptionRepository))
    mediator.registerQueryHandler('payment.getUserSubscription', () => new GetUserSubscriptionHandler(subscriptionRepository))
    mediator.registerQueryHandler('payment.getSubscriptionStats', () => new GetSubscriptionStatsHandler(subscriptionRepository))
    mediator.registerQueryHandler('payment.getAvailablePlans', () => new GetAvailablePlansHandler())
    mediator.registerQueryHandler('payment.checkHasSubscription', () => new CheckHasSubscriptionHandler(subscriptionRepository))
    mediator.registerQueryHandler('payment.getExpiringSubscriptions', () => new GetExpiringSubscriptionsHandler(subscriptionRepository))

    // Credit queries
    if (deps.creditRepository) {
      const creditRepository = deps.creditRepository

      mediator.registerQueryHandler('credit.getUserCredits', () => new GetUserCreditsHandler(creditRepository))
      mediator.registerQueryHandler('credit.getBalance', () => new GetCreditBalanceHandler(creditRepository))
      mediator.registerQueryHandler('credit.getHistory', () => new GetCreditHistoryHandler(creditRepository))
      mediator.registerQueryHandler('credit.getExpiring', () => new GetExpiringCreditsHandler(creditRepository))
    }

    // Credit package queries
    if (deps.creditPackageRepository) {
      const creditPackageRepository = deps.creditPackageRepository

      mediator.registerQueryHandler('creditPackage.getAll', () => new GetCreditPackagesHandler(creditPackageRepository))
      mediator.registerQueryHandler('creditPackage.getById', () => new GetCreditPackageHandler(creditPackageRepository))
    }
  }

  // =========================================================================
  // Banking Command Handlers
  // =========================================================================

  if (deps.bankAccountRepository) {
    const bankAccountRepository = deps.bankAccountRepository

    // Bank account lifecycle
    mediator.registerCommandHandler('banking.linkAccount', () => new LinkBankAccountHandler(bankAccountRepository))
    mediator.registerCommandHandler('banking.syncBalance', () => new SyncBankBalanceHandler(bankAccountRepository))
    mediator.registerCommandHandler('banking.disconnect', () => new DisconnectBankAccountHandler(bankAccountRepository))
    mediator.registerCommandHandler('banking.markReauthRequired', () => new MarkReauthRequiredHandler(bankAccountRepository))
    mediator.registerCommandHandler('banking.reauthorize', () => new ReauthorizeBankAccountHandler(bankAccountRepository))
    mediator.registerCommandHandler('banking.fetchStatement', () => new FetchBankStatementHandler(bankAccountRepository))
    mediator.registerCommandHandler('banking.markError', () => new MarkBankAccountErrorHandler(bankAccountRepository))

    // =========================================================================
    // Banking Query Handlers
    // =========================================================================

    mediator.registerQueryHandler('banking.getAccountById', () => new GetBankAccountByIdHandler(bankAccountRepository))
    mediator.registerQueryHandler('banking.getUserAccounts', () => new GetUserBankAccountsHandler(bankAccountRepository))
    mediator.registerQueryHandler('banking.getActiveAccounts', () => new GetActiveBankAccountsHandler(bankAccountRepository))
    mediator.registerQueryHandler('banking.getNeedingReauth', () => new GetAccountsNeedingReauthHandler(bankAccountRepository))
    mediator.registerQueryHandler('banking.getStats', () => new GetBankAccountStatsHandler(bankAccountRepository))
    mediator.registerQueryHandler('banking.checkExists', () => new CheckBankAccountExistsHandler(bankAccountRepository))
    mediator.registerQueryHandler('banking.hasActiveAccount', () => new HasActiveAccountHandler(bankAccountRepository))
    mediator.registerQueryHandler('banking.getStatements', () => new GetBankStatementsHandler(bankAccountRepository))
    mediator.registerQueryHandler('banking.getStatementById', () => new GetBankStatementByIdHandler(bankAccountRepository))

    // Statement analysis handler
    mediator.registerQueryHandler('banking.analyzeStatement', () =>
      new AnalyzeStatementHandler(bankAccountRepository, createStatementAnalysisService())
    )
  }

  // =========================================================================
  // Student Command Handlers
  // =========================================================================

  if (deps.studentRepository) {
    const studentRepository = deps.studentRepository

    // Student lifecycle
    mediator.registerCommandHandler('student.create', () => new CreateStudentHandler(studentRepository, deps.userRepository))
    mediator.registerCommandHandler('student.completeProfile', () => new CompleteProfileHandler(studentRepository))
    mediator.registerCommandHandler('student.updateAcademicInfo', () => new UpdateAcademicInfoHandler(studentRepository))
    mediator.registerCommandHandler('student.addDocument', () => new AddDocumentHandler(studentRepository, deps.documentRepository))
    mediator.registerCommandHandler('student.removeDocument', () => new RemoveDocumentHandler(studentRepository))
    mediator.registerCommandHandler('student.submitForVerification', () => new SubmitForVerificationHandler(studentRepository))

    // AddSponsor needs sponsorship repository too
    if (deps.sponsorshipRepository) {
      const sponsorshipRepo = deps.sponsorshipRepository
      mediator.registerCommandHandler('student.addSponsor', () => new AddSponsorHandler(studentRepository, sponsorshipRepo))
    }

    // =========================================================================
    // Student Query Handlers
    // =========================================================================

    // GetStudentByIdHandler requires userRepository and optionally documentRepository, identityRepository, sponsorshipRepository
    mediator.registerQueryHandler('student.getById', () => new GetStudentByIdHandler({
      userRepository: deps.userRepository,
      documentRepository: deps.documentRepository,
      sponsorshipRepository: deps.sponsorshipRepository,
    }))

    // GetStudentByUserIdHandler requires studentRepository, userRepository and optionally documentRepository, identityRepository, sponsorshipRepository
    mediator.registerQueryHandler('student.getByUserId', () => new GetStudentByUserIdHandler({
      studentRepository,
      userRepository: deps.userRepository,
      documentRepository: deps.documentRepository,
      identityRepository: deps.identityRepository,
      sponsorshipRepository: deps.sponsorshipRepository,
    }))

    // GetStudentDocumentsHandler requires documentRepository
    mediator.registerQueryHandler('student.getDocuments', () => new GetStudentDocumentsHandler(deps.documentRepository))

    // GetStudentSponsorsHandler requires sponsorshipRepository, optionally userRepository
    if (deps.sponsorshipRepository) {
      const sponsorshipRepo = deps.sponsorshipRepository
      mediator.registerQueryHandler('student.getSponsors', () => new GetStudentSponsorsHandler(sponsorshipRepo, deps.userRepository))
    }

    // GetStudentDashboardHandler requires many repositories - only register if all required ones are available
    if (deps.sponsorshipRepository && deps.invitationRepository && deps.attestationRepository && deps.bankAccountRepository && deps.identityRepository) {
      const identityRepository = deps.identityRepository
      const sponsorshipRepository = deps.sponsorshipRepository
      const invitationRepository = deps.invitationRepository
      const attestationRepository = deps.attestationRepository
      const bankAccountRepository = deps.bankAccountRepository
      mediator.registerQueryHandler('student.getDashboard', () => new GetStudentDashboardHandler({
        userRepository: deps.userRepository,
        documentRepository: deps.documentRepository,
        identityRepository,
        sponsorshipRepository,
        invitationRepository,
        attestationRepository,
        bankAccountRepository,
      }))
    }

    // GetVerificationProgressHandler requires many repositories - only register if all required ones are available
    if (deps.bankAccountRepository && deps.attestationRepository && deps.identityRepository) {
      const identityRepository = deps.identityRepository
      const bankAccountRepository = deps.bankAccountRepository
      const attestationRepository = deps.attestationRepository
      mediator.registerQueryHandler('student.getVerificationProgress', () => new GetVerificationProgressHandler({
        userRepository: deps.userRepository,
        documentRepository: deps.documentRepository,
        identityRepository,
        bankAccountRepository,
        attestationRepository,
      }))
    }

    // ListStudentsHandler takes IUserRepository or IStudentQueryRepository
    mediator.registerQueryHandler('student.listStudents', () => new ListStudentsHandler(deps.userRepository))

    // GetStudentStatisticsHandler takes (IUserRepository, IStudentStatisticsRepository?)
    mediator.registerQueryHandler('student.getStatistics', () => new GetStudentStatisticsHandler(deps.userRepository))
  }

  // =========================================================================
  // Identity Command Handlers
  // =========================================================================

  if (deps.identityRepository && deps.identityService) {
    const identityRepository = deps.identityRepository
    const identityService = deps.identityService

    // Identity Command Handlers
    mediator.registerCommandHandler('identity.startBVNVerification', () =>
      new StartBVNVerificationHandler(identityRepository, identityService)
    )
    mediator.registerCommandHandler('identity.startNINVerification', () =>
      new StartNINVerificationHandler(identityRepository, identityService)
    )
    mediator.registerCommandHandler('identity.checkLiveness', () =>
      new CheckLivenessHandler(identityService)
    )
    mediator.registerCommandHandler('identity.matchFace', () =>
      new MatchFaceHandler(identityService)
    )
    mediator.registerCommandHandler('identity.failVerification', () =>
      new FailVerificationHandler(identityRepository)
    )

    // Identity Query Handlers
    mediator.registerQueryHandler('identity.getVerificationById', () =>
      new GetVerificationByIdHandlerFromIdentity(identityRepository)
    )
    mediator.registerQueryHandler('identity.getUserVerifications', () =>
      new GetUserVerificationsHandler(identityRepository)
    )
    mediator.registerQueryHandler('identity.getVerificationStatus', () =>
      new GetVerificationStatusHandlerFromIdentity(identityRepository)
    )
    mediator.registerQueryHandler('identity.hasPendingVerification', () =>
      new HasPendingVerificationHandler(identityRepository)
    )
  }

  // =========================================================================
  // Settings Query Handlers
  // =========================================================================

  if (deps.userRepository && deps.paymentPreferencesService) {
    const userRepository = deps.userRepository
    const paymentPreferencesService = deps.paymentPreferencesService

    mediator.registerQueryHandler('settings.getPaymentPreferences', () =>
      new GetPaymentPreferencesHandler(userRepository, paymentPreferencesService)
    )

    mediator.registerCommandHandler('settings.updatePaymentPreferences', () =>
      new UpdatePaymentPreferencesHandler(userRepository, paymentPreferencesService)
    )
  }

  // =========================================================================
  // Platform Settings Query Handlers
  // =========================================================================

  if (deps.platformSettingsRepository) {
    const settingsRepository = deps.platformSettingsRepository

    mediator.registerQueryHandler('platform.getSettings', () =>
      new GetPlatformSettingsHandler(settingsRepository)
    )

    mediator.registerQueryHandler('platform.getSettingsByCategory', () =>
      new GetPlatformSettingsByCategoryHandler(settingsRepository)
    )

    mediator.registerCommandHandler('platform.updateSettings', () =>
      new UpdatePlatformSettingsHandler(settingsRepository)
    )
  }


  // =========================================================================
  // System Statistics Query Handlers
  // =========================================================================


  if (deps.verificationRepository) {
    mediator.registerQueryHandler('verification.getSystemStatistics', () =>
      new GetSystemVerificationStatisticsHandler(deps.verificationRepository)
    )
  }

  // =========================================================================
  // Branding Query Handlers
  // =========================================================================

  if (deps.brandingRepository) {
    const brandingRepository = deps.brandingRepository

    mediator.registerQueryHandler('branding.getBrandingConfig', () => new GetBrandingConfigHandler(brandingRepository))
    mediator.registerQueryHandler('branding.getLogoForContext', () => new GetLogoForContextHandler(brandingRepository))
    mediator.registerQueryHandler('branding.getFaviconMetadata', () => new GetFaviconMetadataHandler(brandingRepository))
    mediator.registerQueryHandler('branding.getEmailBranding', () => new GetEmailBrandingHandler(brandingRepository))
    mediator.registerQueryHandler('branding.getPDFBranding', () => new GetPDFBrandingHandler(brandingRepository))
    mediator.registerQueryHandler('branding.getEmailSignature', () => new GetEmailSignatureHandler(brandingRepository))

    // =========================================================================
    // Branding Command Handlers
    // =========================================================================

    mediator.registerCommandHandler('branding.updateBrandingConfig', () => new UpdateBrandingConfigHandler(brandingRepository))

    if (deps.assetStorage) {
      const assetStorage = deps.assetStorage
      mediator.registerCommandHandler('branding.uploadLogo', () => new UploadLogoHandler(brandingRepository, assetStorage))
    }

    if (deps.assetStorage && deps.faviconGenerator) {
      const assetStorage = deps.assetStorage
      const faviconGenerator = deps.faviconGenerator
      mediator.registerCommandHandler('branding.uploadFavicon', () => new UploadFaviconHandler(brandingRepository, faviconGenerator, assetStorage))
    }
  }

  return mediator
}
