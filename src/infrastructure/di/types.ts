/**
 * Dependency Injection Types
 *
 * InversifyJS injection token symbols for repositories, services, and infrastructure.
 * Uses Symbol.for() for consistent token identity across module boundaries.
 */

// ============================================================================
// Repository Tokens
// ============================================================================

export const TYPES = {
  // ------------------------------------------
  // User Domain
  // ------------------------------------------
  IUserRepository: Symbol.for('IUserRepository'),

  // ------------------------------------------
  // Student Domain
  // ------------------------------------------
  IStudentRepository: Symbol.for('IStudentRepository'),

  // ------------------------------------------
  // Document Domain
  // ------------------------------------------
  IDocumentRepository: Symbol.for('IDocumentRepository'),

  // ------------------------------------------
  // Verification Domain
  // ------------------------------------------
  IVerificationRepository: Symbol.for('IVerificationRepository'),

  // ------------------------------------------
  // Identity Domain
  // ------------------------------------------
  IIdentityVerificationRepository: Symbol.for('IIdentityVerificationRepository'),

  // ------------------------------------------
  // Payment Domain
  // ------------------------------------------
  IWalletRepository: Symbol.for('IWalletRepository'),
  IPaymentRepository: Symbol.for('IPaymentRepository'),
  ICreditRepository: Symbol.for('ICreditRepository'),
  ICreditPackageRepository: Symbol.for('ICreditPackageRepository'),
  ISubscriptionRepository: Symbol.for('ISubscriptionRepository'),
  ITransactionRepository: Symbol.for('ITransactionRepository'),

  // ------------------------------------------
  // Notification Domain
  // ------------------------------------------
  INotificationRepository: Symbol.for('INotificationRepository'),

  // ------------------------------------------
  // Sponsorship Domain
  // ------------------------------------------
  ISponsorshipRepository: Symbol.for('ISponsorshipRepository'),
  ISponsorInvitationRepository: Symbol.for('ISponsorInvitationRepository'),
  IAttestationRepository: Symbol.for('IAttestationRepository'),
  IDisbursementRepository: Symbol.for('IDisbursementRepository'),

  // ------------------------------------------
  // Banking Domain
  // ------------------------------------------
  IBankAccountRepository: Symbol.for('IBankAccountRepository'),

  // ------------------------------------------
  // University Domain
  // ------------------------------------------
  IApplicationRepository: Symbol.for('IApplicationRepository'),
  IProgramRepository: Symbol.for('IProgramRepository'),
  IEnrollmentRepository: Symbol.for('IEnrollmentRepository'),

  // ------------------------------------------
  // Auth Domain
  // ------------------------------------------
  ISessionRepository: Symbol.for('ISessionRepository'),
  ILoginAttemptRepository: Symbol.for('ILoginAttemptRepository'),
  ITotpRepository: Symbol.for('ITotpRepository'),
  IUserSettingsRepository: Symbol.for('IUserSettingsRepository'),

  // ------------------------------------------
  // Audit Domain
  // ------------------------------------------
  IAuditLogRepository: Symbol.for('IAuditLogRepository'),

  // ------------------------------------------
  // Partner Domain
  // ------------------------------------------
  IWebhookRepository: Symbol.for('IWebhookRepository'),

  // ------------------------------------------
  // Branding Domain
  // ------------------------------------------
  IBrandingConfigRepository: Symbol.for('IBrandingConfigRepository'),

  // ------------------------------------------
  // Platform Domain
  // ------------------------------------------
  IPlatformSettingsRepository: Symbol.for('IPlatformSettingsRepository'),

  // ============================================================================
  // Service Tokens
  // ============================================================================

  // ------------------------------------------
  // Payment Services
  // ------------------------------------------
  IPaymentService: Symbol.for('IPaymentService'),

  // ------------------------------------------
  // Identity Services
  // ------------------------------------------
  IIdentityVerificationService: Symbol.for('IIdentityVerificationService'),

  // ------------------------------------------
  // Banking Services
  // ------------------------------------------
  IBankingService: Symbol.for('IBankingService'),

  // ------------------------------------------
  // Document Services
  // ------------------------------------------
  IAIService: Symbol.for('IAIService'),
  IOCRService: Symbol.for('IOCRService'),

  // ------------------------------------------
  // Notification Services
  // ------------------------------------------
  ISMSService: Symbol.for('ISMSService'),
  IEmailService: Symbol.for('IEmailService'),
  IPushSubscriptionService: Symbol.for('IPushSubscriptionService'),

  // ------------------------------------------
  // Auth Services
  // ------------------------------------------
  IAuthService: Symbol.for('IAuthService'),
  IAuthenticationService: Symbol.for('IAuthenticationService'),
  ITotpService: Symbol.for('ITotpService'),
  IMagicLinkService: Symbol.for('IMagicLinkService'),
  IDeviceFingerprintService: Symbol.for('IDeviceFingerprintService'),
  IPasswordService: Symbol.for('IPasswordService'),
  ITokenService: Symbol.for('ITokenService'),

  // ------------------------------------------
  // Security Services
  // ------------------------------------------
  IIpService: Symbol.for('IIpService'),

  // ------------------------------------------
  // Payment Preferences Service
  // ------------------------------------------
  IPaymentPreferencesService: Symbol.for('IPaymentPreferencesService'),

  // ============================================================================
  // Infrastructure Tokens
  // ============================================================================

  // ------------------------------------------
  // Event Bus
  // ------------------------------------------
  IEventBus: Symbol.for('IEventBus'),

  // ------------------------------------------
  // Event Dispatcher
  // ------------------------------------------
  IEventDispatcher: Symbol.for('IEventDispatcher'),

  // ------------------------------------------
  // Logging
  // ------------------------------------------
  ILogger: Symbol.for('ILogger'),

  // ------------------------------------------
  // Database
  // ------------------------------------------
  IDatabase: Symbol.for('IDatabase'),
  ISupabaseClient: Symbol.for('ISupabaseClient'),

  // ------------------------------------------
  // Cache
  // ------------------------------------------
  ICache: Symbol.for('ICache'),

  // ------------------------------------------
  // Configuration
  // ------------------------------------------
  IConfig: Symbol.for('IConfig'),

  // ============================================================================
  // Read Model Tokens (CQRS Query Separation)
  // ============================================================================

  // ------------------------------------------
  // Wallet Read Model
  // ------------------------------------------
  IWalletReadModel: Symbol.for('IWalletReadModel'),

  // ------------------------------------------
  // Document Read Model
  // ------------------------------------------
  IDocumentReadModel: Symbol.for('IDocumentReadModel'),

  // ------------------------------------------
  // Notification Read Model
  // ------------------------------------------
  INotificationReadModel: Symbol.for('INotificationReadModel'),

  // ============================================================================
  // Coordinator Tokens
  // ============================================================================

  // ------------------------------------------
  // User Onboarding Coordinator
  // ------------------------------------------
  IUserOnboardingCoordinator: Symbol.for('IUserOnboardingCoordinator'),

  // ------------------------------------------
  // Payment Coordinator
  // ------------------------------------------
  IPaymentCoordinator: Symbol.for('IPaymentCoordinator'),

  // ------------------------------------------
  // Verification Coordinator
  // ------------------------------------------
  IVerificationCoordinator: Symbol.for('IVerificationCoordinator'),

  // ------------------------------------------
  // Sponsorship Coordinator
  // ------------------------------------------
  ISponsorshipCoordinator: Symbol.for('ISponsorshipCoordinator'),

  // ============================================================================
  // Asset Storage & Generator Tokens
  // ============================================================================

  // ------------------------------------------
  // Asset Storage
  // ------------------------------------------
  IAssetStorage: Symbol.for('IAssetStorage'),

  // ------------------------------------------
  // Favicon Generator
  // ------------------------------------------
  IFaviconGenerator: Symbol.for('IFaviconGenerator'),
} as const

// Type for TYPES keys
export type TypesKey = keyof typeof TYPES

// Export individual symbols for convenience
export const {
  // Repositories
  IUserRepository,
  IStudentRepository,
  IDocumentRepository,
  IVerificationRepository,
  IIdentityVerificationRepository,
  IWalletRepository,
  IPaymentRepository,
  ICreditRepository,
  ICreditPackageRepository,
  ISubscriptionRepository,
  ITransactionRepository,
  INotificationRepository,
  ISponsorshipRepository,
  ISponsorInvitationRepository,
  IAttestationRepository,
  IDisbursementRepository,
  IBankAccountRepository,
  IApplicationRepository,
  IProgramRepository,
  IEnrollmentRepository,
  ISessionRepository,
  ILoginAttemptRepository,
  ITotpRepository,
  IUserSettingsRepository,
  IAuditLogRepository,
  IWebhookRepository,
  IBrandingConfigRepository,
  IPlatformSettingsRepository,

  // Services
  IPaymentService,
  IIdentityVerificationService,
  IBankingService,
  IAIService,
  IOCRService,
  ISMSService,
  IEmailService,
  IPushSubscriptionService,
  IAuthService,
  IAuthenticationService,
  ITotpService,
  IMagicLinkService,
  IDeviceFingerprintService,
  IPasswordService,
  ITokenService,
  IIpService,
  IPaymentPreferencesService,

  // Infrastructure
  IEventBus,
  IEventDispatcher,
  ILogger,
  IDatabase,
  ISupabaseClient,
  ICache,
  IConfig,

  // Read Models
  IWalletReadModel,
  IDocumentReadModel,
  INotificationReadModel,

  // Coordinators
  IUserOnboardingCoordinator,
  IPaymentCoordinator,
  IVerificationCoordinator,
  ISponsorshipCoordinator,

  // Asset Storage & Generators
  IAssetStorage,
  IFaviconGenerator,
} = TYPES
