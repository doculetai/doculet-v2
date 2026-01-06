/**
 * Dependency Injection Module
 *
 * Central export for the InversifyJS dependency injection setup.
 * Provides injection tokens, container management, and resolution helpers.
 */

// ============================================================================
// Types / Tokens
// ============================================================================

export { TYPES } from './types'
export type { TypesKey } from './types'

// Export individual tokens for convenience
export {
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
} from './types'

// ============================================================================
// Container
// ============================================================================

export {
  // Factory functions
  createContainer,
  loadModules,
  loadModulesSync,
  validateContainer,
  createRequestScope,
  createTestContainer,

  // Module factories
  createRepositoryModule,
  createServicesModule,
  createInfrastructureModule,
  createCoordinatorsModule,

  // Global container management
  getContainer,
  initializeContainer,
  initializeRequestContainer,
  resetContainer,
  resetContainerSync,
  isContainerInitialized,

  // Resolution helpers
  resolve,
  resolveAll,
  isBound,
  tryResolve,

  // InversifyJS decorators
  injectable,
  inject,
  optional,
  named,
  tagged,
  multiInject,

  // Container types
  Container,
  InversifyContainerModule,
} from './container'

export type {
  ContainerConfig,
  ContainerModule,
  ServiceIdentifier,
  BindingScope,
} from './container'
