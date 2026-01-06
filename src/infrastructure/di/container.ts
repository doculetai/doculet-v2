/**
 * Dependency Injection Container
 *
 * InversifyJS container setup for the Doculet application.
 * This file defines the DI container structure and binds all implementations
 * to their interfaces.
 */

import 'reflect-metadata'
import {
  Container,
  ContainerModule as InversifyContainerModule,
  type ContainerOptions,
  type ServiceIdentifier,
  type BindingScope,
} from 'inversify'
import { TYPES } from './types'

// ============================================================================
// Repository Implementations
// ============================================================================

import { UserSupabaseRepository } from '../persistence/supabase/user-repository'
import { DocumentSupabaseRepository } from '../persistence/supabase/document-repository'
import { VerificationSupabaseRepository } from '../persistence/supabase/verification-repository'
import { StudentSupabaseRepository } from '../persistence/supabase/student-repository'
import { IdentityVerificationSupabaseRepository } from '../persistence/supabase/identity-verification-repository'
import { WalletSupabaseRepository } from '../persistence/supabase/wallet-repository'
import { PaymentSupabaseRepository } from '../persistence/supabase/payment-repository'
import { CreditSupabaseRepository } from '../persistence/supabase/credit-repository'
import { CreditPackageSupabaseRepository } from '../persistence/supabase/credit-package-repository'
import { SubscriptionSupabaseRepository } from '../persistence/supabase/subscription-repository'
import { TransactionSupabaseRepository } from '../persistence/supabase/transaction-repository'
import { NotificationSupabaseRepository } from '../persistence/supabase/notification-repository'
import { SponsorshipSupabaseRepository } from '../persistence/supabase/sponsorship-repository'
import { InvitationSupabaseRepository } from '../persistence/supabase/invitation-repository'
import { AttestationSupabaseRepository } from '../persistence/supabase/attestation-repository'
import { DisbursementSupabaseRepository } from '../persistence/supabase/disbursement-repository'
import { BankAccountSupabaseRepository } from '../persistence/supabase/bank-account-repository'
import { ApplicationSupabaseRepository } from '../persistence/supabase/application-repository'
import { ProgramSupabaseRepository } from '../persistence/supabase/program-repository'
import { EnrollmentSupabaseRepository } from '../persistence/supabase/enrollment-repository'
import { SupabaseAuditLogRepository } from '../persistence/supabase/audit-log-repository'
import { PlatformSettingsSupabaseRepository } from '../persistence/supabase/platform-settings-repository'
import {
  LoginAttemptRepository,
  TotpRepository,
  UserSettingsRepository,
} from '../persistence/supabase'

// ============================================================================
// Branding & Asset Infrastructure
// ============================================================================

import { SupabaseBrandingConfigRepository } from '../branding/supabase-branding-config-repository'
import { FilesystemAssetStorage } from '../branding/filesystem-asset-storage'
import { FaviconGeneratorService } from '../branding/favicon-generator'

// ============================================================================
// Service Implementations
// ============================================================================

import { createPaymentService } from '../services/paystack/paystack-adapter'
import { createIdentityService } from '../services/dojah'
import { PaymentPreferencesService } from '../services/payment-preferences-service'

// ============================================================================
// Infrastructure Implementations
// ============================================================================

import { eventBus } from '../events/event-bus'
import { repositoryEventDispatcher } from '../events/repository-event-dispatcher'
import { createConsoleLogger } from '../logging/console-logger'

// ============================================================================
// Coordinator Implementations
// ============================================================================

import {
  UserOnboardingCoordinator,
  createUserOnboardingCoordinator,
  PaymentCoordinator,
  createPaymentCoordinator,
  VerificationCoordinator,
  createVerificationCoordinator,
  SponsorshipCoordinator,
  createSponsorshipCoordinator,
} from '@/application/coordinators'

// ============================================================================
// Type Imports for Interface References
// ============================================================================

import type { IUserRepository } from '@/domain/user/repositories'
import type { IDocumentRepository } from '@/domain/document/repositories'
import type { IVerificationRepository } from '@/domain/verification/repositories'
import type { IStudentRepository } from '@/domain/student/repositories'
import type { IIdentityVerificationRepository } from '@/domain/identity/repositories'
import type {
  IWalletRepository,
  IPaymentRepository,
  ICreditRepository,
  ICreditPackageRepository,
  ISubscriptionRepository,
  ITransactionRepository,
} from '@/domain/payment/repositories'
import type { INotificationRepository } from '@/domain/notification/repositories'
import type {
  ISponsorshipRepository,
  ISponsorInvitationRepository,
  IAttestationRepository,
  IDisbursementRepository,
} from '@/domain/sponsorship/repositories'
import type { IBankAccountRepository } from '@/domain/banking/repositories'
import type {
  IApplicationRepository,
  IProgramRepository,
  IEnrollmentRepository,
} from '@/domain/university/repositories'
import type { IAuditLogRepository } from '@/domain/audit/repositories'
import type { IBrandingConfigRepository } from '@/domain/shared/branding/repositories'
import type { IPlatformSettingsRepository } from '@/domain/platform/repositories'
import type { IPaymentService } from '@/domain/payment/services'
import type { IIdentityVerificationService } from '@/domain/identity/services'
import type { IEventBus } from '@/application/shared/events'
import type { ILogger } from '@/application/shared/logging'
import type { SupabaseClient } from '@supabase/supabase-js'

// ============================================================================
// Container Configuration
// ============================================================================

export interface ContainerConfig {
  /**
   * Environment mode
   */
  environment: 'development' | 'test' | 'production'

  /**
   * Whether to enable debug logging for DI resolution
   */
  debug?: boolean

  /**
   * Default scope for bindings
   */
  defaultScope?: BindingScope

  /**
   * Whether to skip validation of bindings on container creation
   */
  skipValidation?: boolean

  /**
   * Supabase client for repository bindings
   */
  supabaseClient?: SupabaseClient
}

// ============================================================================
// Container Factory
// ============================================================================

/**
 * Create a new DI container with the specified configuration
 */
export function createContainer(config: ContainerConfig): Container {
  const containerOptions: ContainerOptions = {
    defaultScope: config.defaultScope ?? 'Singleton',
  }

  const container = new Container(containerOptions)

  // Set container metadata
  container.bind<ContainerConfig>(TYPES.IConfig).toConstantValue(config)

  if (config.debug) {
    console.log('[DI] Container created with config:', {
      environment: config.environment,
      defaultScope: config.defaultScope ?? 'Singleton',
    })
  }

  return container
}

// ============================================================================
// Container Module Interface
// ============================================================================

/**
 * Interface for container modules that configure bindings
 */
export interface ContainerModule {
  /**
   * Module name for debugging
   */
  name: string

  /**
   * Get the InversifyJS ContainerModule
   */
  getModule(): InversifyContainerModule
}

/**
 * Load modules into the container
 */
export async function loadModules(
  container: Container,
  modules: ContainerModule[]
): Promise<void> {
  let config: ContainerConfig | undefined

  try {
    config = container.get<ContainerConfig>(TYPES.IConfig)
  } catch {
    // Config not bound yet, use defaults
  }

  for (const module of modules) {
    if (config?.debug) {
      console.log(`[DI] Loading module: ${module.name}`)
    }

    await container.load(module.getModule())

    if (config?.debug) {
      console.log(`[DI] Module loaded: ${module.name}`)
    }
  }
}

/**
 * Load modules synchronously
 */
export function loadModulesSync(
  container: Container,
  modules: ContainerModule[]
): void {
  let config: ContainerConfig | undefined

  try {
    config = container.get<ContainerConfig>(TYPES.IConfig)
  } catch {
    // Config not bound yet, use defaults
  }

  for (const module of modules) {
    if (config?.debug) {
      console.log(`[DI] Loading module: ${module.name}`)
    }

    container.loadSync(module.getModule())

    if (config?.debug) {
      console.log(`[DI] Module loaded: ${module.name}`)
    }
  }
}

// ============================================================================
// Binding Modules
// ============================================================================

/**
 * Create the repository bindings module
 */
export function createRepositoryModule(supabaseClient: SupabaseClient): ContainerModule {
  return {
    name: 'RepositoryModule',
    getModule: () =>
      new InversifyContainerModule(({ bind }) => {
        // User Domain
        bind<IUserRepository>(TYPES.IUserRepository)
          .toDynamicValue(() => new UserSupabaseRepository(supabaseClient, repositoryEventDispatcher))
          .inRequestScope()

        // Student Domain
        bind<IStudentRepository>(TYPES.IStudentRepository)
          .toDynamicValue(() => new StudentSupabaseRepository(supabaseClient, repositoryEventDispatcher))
          .inRequestScope()

        // Document Domain
        bind<IDocumentRepository>(TYPES.IDocumentRepository)
          .toDynamicValue(() => new DocumentSupabaseRepository(supabaseClient, repositoryEventDispatcher))
          .inRequestScope()

        // Verification Domain
        bind<IVerificationRepository>(TYPES.IVerificationRepository)
          .toDynamicValue(() => new VerificationSupabaseRepository(supabaseClient, repositoryEventDispatcher))
          .inRequestScope()

        // Identity Domain
        bind<IIdentityVerificationRepository>(TYPES.IIdentityVerificationRepository)
          .toDynamicValue(() => new IdentityVerificationSupabaseRepository(supabaseClient, repositoryEventDispatcher))
          .inRequestScope()

        // Payment Domain
        bind<IWalletRepository>(TYPES.IWalletRepository)
          .toDynamicValue(() => new WalletSupabaseRepository(supabaseClient, repositoryEventDispatcher))
          .inRequestScope()

        bind<IPaymentRepository>(TYPES.IPaymentRepository)
          .toDynamicValue(() => new PaymentSupabaseRepository(supabaseClient, repositoryEventDispatcher))
          .inRequestScope()

        bind<ICreditRepository>(TYPES.ICreditRepository)
          .toDynamicValue(() => new CreditSupabaseRepository(supabaseClient, repositoryEventDispatcher))
          .inRequestScope()

        bind<ICreditPackageRepository>(TYPES.ICreditPackageRepository)
          .toDynamicValue(() => new CreditPackageSupabaseRepository(supabaseClient, repositoryEventDispatcher))
          .inRequestScope()

        bind<ISubscriptionRepository>(TYPES.ISubscriptionRepository)
          .toDynamicValue(() => new SubscriptionSupabaseRepository(supabaseClient, repositoryEventDispatcher))
          .inRequestScope()

        bind<ITransactionRepository>(TYPES.ITransactionRepository)
          .toDynamicValue(() => new TransactionSupabaseRepository(supabaseClient, repositoryEventDispatcher))
          .inRequestScope()

        // Notification Domain
        bind<INotificationRepository>(TYPES.INotificationRepository)
          .toDynamicValue(() => new NotificationSupabaseRepository(supabaseClient, repositoryEventDispatcher))
          .inRequestScope()

        // Sponsorship Domain
        bind<ISponsorshipRepository>(TYPES.ISponsorshipRepository)
          .toDynamicValue(() => new SponsorshipSupabaseRepository(supabaseClient, repositoryEventDispatcher))
          .inRequestScope()

        bind<ISponsorInvitationRepository>(TYPES.ISponsorInvitationRepository)
          .toDynamicValue(() => new InvitationSupabaseRepository(supabaseClient, repositoryEventDispatcher))
          .inRequestScope()

        bind<IAttestationRepository>(TYPES.IAttestationRepository)
          .toDynamicValue(() => new AttestationSupabaseRepository(supabaseClient, repositoryEventDispatcher))
          .inRequestScope()

        bind<IDisbursementRepository>(TYPES.IDisbursementRepository)
          .toDynamicValue(() => new DisbursementSupabaseRepository(supabaseClient))
          .inRequestScope()

        // Banking Domain
        bind<IBankAccountRepository>(TYPES.IBankAccountRepository)
          .toDynamicValue(() => new BankAccountSupabaseRepository(supabaseClient, repositoryEventDispatcher))
          .inRequestScope()

        // University Domain
        bind<IApplicationRepository>(TYPES.IApplicationRepository)
          .toDynamicValue(() => new ApplicationSupabaseRepository(supabaseClient, repositoryEventDispatcher))
          .inRequestScope()

        bind<IProgramRepository>(TYPES.IProgramRepository)
          .toDynamicValue(() => new ProgramSupabaseRepository(supabaseClient, repositoryEventDispatcher))
          .inRequestScope()

        bind<IEnrollmentRepository>(TYPES.IEnrollmentRepository)
          .toDynamicValue(() => new EnrollmentSupabaseRepository(supabaseClient, repositoryEventDispatcher))
          .inRequestScope()

        // Audit Domain
        bind<IAuditLogRepository>(TYPES.IAuditLogRepository)
          .toDynamicValue(() => new SupabaseAuditLogRepository(supabaseClient))
          .inRequestScope()

        // Branding Domain
        bind<IBrandingConfigRepository>(TYPES.IBrandingConfigRepository)
          .toDynamicValue(() => new SupabaseBrandingConfigRepository(supabaseClient))
          .inRequestScope()

        // Platform Domain
        bind<IPlatformSettingsRepository>(TYPES.IPlatformSettingsRepository)
          .toDynamicValue(() => new PlatformSettingsSupabaseRepository(supabaseClient, repositoryEventDispatcher))
          .inRequestScope()

        // Auth Domain Repositories
        bind(TYPES.ILoginAttemptRepository)
          .toDynamicValue(() => new LoginAttemptRepository(supabaseClient))
          .inRequestScope()

        bind(TYPES.ITotpRepository)
          .toDynamicValue(() => new TotpRepository(supabaseClient))
          .inRequestScope()

        bind(TYPES.IUserSettingsRepository)
          .toDynamicValue(() => new UserSettingsRepository(supabaseClient))
          .inRequestScope()

        // Supabase Client (for direct access when needed)
        bind<SupabaseClient>(TYPES.ISupabaseClient).toConstantValue(supabaseClient)
      }),
  }
}

/**
 * Create the services bindings module
 */
export function createServicesModule(supabaseClient: SupabaseClient): ContainerModule {
  return {
    name: 'ServicesModule',
    getModule: () =>
      new InversifyContainerModule(({ bind }) => {
        // Payment Service
        bind<IPaymentService>(TYPES.IPaymentService)
          .toDynamicValue(() => createPaymentService())
          .inSingletonScope()

        // Identity Verification Service
        bind<IIdentityVerificationService>(TYPES.IIdentityVerificationService)
          .toDynamicValue(() => createIdentityService())
          .inSingletonScope()

        // Payment Preferences Service
        bind(TYPES.IPaymentPreferencesService)
          .toDynamicValue(() => new PaymentPreferencesService(supabaseClient))
          .inRequestScope()
      }),
  }
}

/**
 * Create the infrastructure bindings module
 */
export function createInfrastructureModule(): ContainerModule {
  return {
    name: 'InfrastructureModule',
    getModule: () =>
      new InversifyContainerModule(({ bind }) => {
        // Event Bus (singleton - shared across all requests)
        // Cast is needed because EventBusImpl has compatible interface but different signature
        bind<IEventBus>(TYPES.IEventBus).toConstantValue(eventBus as unknown as IEventBus)

        // Event Dispatcher
        bind(TYPES.IEventDispatcher).toConstantValue(repositoryEventDispatcher)

        // Logger (factory - creates new logger instances)
        bind<ILogger>(TYPES.ILogger)
          .toDynamicValue(() => createConsoleLogger())
          .inTransientScope()

        // Asset Storage
        bind(TYPES.IAssetStorage)
          .toDynamicValue(() => new FilesystemAssetStorage())
          .inSingletonScope()

        // Favicon Generator
        bind(TYPES.IFaviconGenerator)
          .toDynamicValue(() => new FaviconGeneratorService())
          .inSingletonScope()
      }),
  }
}

/**
 * Create the coordinators bindings module
 */
export function createCoordinatorsModule(): ContainerModule {
  return {
    name: 'CoordinatorsModule',
    getModule: () =>
      new InversifyContainerModule(({ bind }) => {
        // User Onboarding Coordinator
        bind<UserOnboardingCoordinator>(TYPES.IUserOnboardingCoordinator)
          .toDynamicValue((context) => {
            return createUserOnboardingCoordinator({
              userRepository: context.get<IUserRepository>(TYPES.IUserRepository),
              identityVerificationRepository: context.get<IIdentityVerificationRepository>(
                TYPES.IIdentityVerificationRepository
              ),
              documentRepository: context.get<IDocumentRepository>(TYPES.IDocumentRepository),
              walletRepository: context.get<IWalletRepository>(TYPES.IWalletRepository),
              eventBus: context.get<IEventBus>(TYPES.IEventBus),
              logger: context.get<ILogger>(TYPES.ILogger),
            })
          })
          .inRequestScope()

        // Payment Coordinator
        bind<PaymentCoordinator>(TYPES.IPaymentCoordinator)
          .toDynamicValue((context) => {
            return createPaymentCoordinator({
              paymentRepository: context.get<IPaymentRepository>(TYPES.IPaymentRepository),
              walletRepository: context.get<IWalletRepository>(TYPES.IWalletRepository),
              creditRepository: context.get<ICreditRepository>(TYPES.ICreditRepository),
              subscriptionRepository: context.get<ISubscriptionRepository>(TYPES.ISubscriptionRepository),
              userRepository: context.get<IUserRepository>(TYPES.IUserRepository),
              eventBus: context.get<IEventBus>(TYPES.IEventBus),
              logger: context.get<ILogger>(TYPES.ILogger),
            })
          })
          .inRequestScope()

        // Verification Coordinator
        bind<VerificationCoordinator>(TYPES.IVerificationCoordinator)
          .toDynamicValue((context) => {
            return createVerificationCoordinator({
              verificationRepository: context.get<IVerificationRepository>(TYPES.IVerificationRepository),
              documentRepository: context.get<IDocumentRepository>(TYPES.IDocumentRepository),
              userRepository: context.get<IUserRepository>(TYPES.IUserRepository),
              eventBus: context.get<IEventBus>(TYPES.IEventBus),
              logger: context.get<ILogger>(TYPES.ILogger),
            })
          })
          .inRequestScope()

        // Sponsorship Coordinator
        bind<SponsorshipCoordinator>(TYPES.ISponsorshipCoordinator)
          .toDynamicValue((context) => {
            return createSponsorshipCoordinator({
              sponsorshipRepository: context.get<ISponsorshipRepository>(TYPES.ISponsorshipRepository),
              invitationRepository: context.get<ISponsorInvitationRepository>(
                TYPES.ISponsorInvitationRepository
              ),
              userRepository: context.get<IUserRepository>(TYPES.IUserRepository),
              notificationRepository: context.get<INotificationRepository>(TYPES.INotificationRepository),
              eventBus: context.get<IEventBus>(TYPES.IEventBus),
              logger: context.get<ILogger>(TYPES.ILogger),
            })
          })
          .inRequestScope()
      }),
  }
}

// ============================================================================
// Container Validation
// ============================================================================

/**
 * Required bindings that must be present for the application to function
 */
const REQUIRED_BINDINGS: symbol[] = [
  // Core repositories
  TYPES.IUserRepository,
  TYPES.IDocumentRepository,
  TYPES.IVerificationRepository,

  // Core services
  TYPES.IEventBus,
  TYPES.ILogger,
]

/**
 * Validate that all required bindings are present
 */
export function validateContainer(container: Container): void {
  const missing: string[] = []

  for (const binding of REQUIRED_BINDINGS) {
    if (!container.isBound(binding)) {
      missing.push(binding.toString())
    }
  }

  if (missing.length > 0) {
    throw new Error(
      `[DI] Missing required bindings:\n${missing.map((b) => `  - ${b}`).join('\n')}`
    )
  }
}

// ============================================================================
// Scoped Container Factory
// ============================================================================

/**
 * Create a scoped container for request-scoped dependencies
 * Note: InversifyJS 7.x uses binding scopes instead of child containers
 */
export function createRequestScope(parentContainer: Container): Container {
  // In InversifyJS 7.x, we use the same container with 'Request' scope bindings
  // The container handles scoping internally based on binding configuration
  return parentContainer
}

/**
 * Create a container for test isolation
 * Uses a fresh container with the same module configuration
 */
export function createTestContainer(config?: Partial<ContainerConfig>): Container {
  return createContainer({
    environment: 'test',
    debug: false,
    skipValidation: true,
    ...config,
  })
}

// ============================================================================
// Global Container Instance
// ============================================================================

let globalContainer: Container | null = null

/**
 * Get the global container instance
 * @throws Error if container has not been initialized
 */
export function getContainer(): Container {
  if (!globalContainer) {
    throw new Error(
      '[DI] Container not initialized. Call initializeContainer() first.'
    )
  }
  return globalContainer
}

/**
 * Initialize the global container with a Supabase client
 */
export function initializeContainer(
  config: ContainerConfig,
  supabaseClient?: SupabaseClient
): Container {
  if (globalContainer) {
    console.warn('[DI] Container already initialized. Returning existing instance.')
    return globalContainer
  }

  globalContainer = createContainer(config)

  // Load all modules if supabase client is provided
  if (supabaseClient) {
    loadModulesSync(globalContainer, [
      createRepositoryModule(supabaseClient),
      createServicesModule(supabaseClient),
      createInfrastructureModule(),
      createCoordinatorsModule(),
    ])
  } else {
    // Load only infrastructure module if no supabase client
    loadModulesSync(globalContainer, [createInfrastructureModule()])
  }

  return globalContainer
}

/**
 * Initialize container with modules for a specific request
 * Use this when you need request-scoped dependencies with a fresh Supabase client
 */
export function initializeRequestContainer(supabaseClient: SupabaseClient): Container {
  const container = createContainer({
    environment: (process.env.NODE_ENV as 'development' | 'test' | 'production') ?? 'development',
    debug: process.env.NODE_ENV === 'development',
  })

  loadModulesSync(container, [
    createRepositoryModule(supabaseClient),
    createServicesModule(supabaseClient),
    createInfrastructureModule(),
    createCoordinatorsModule(),
  ])

  return container
}

/**
 * Reset the global container (primarily for testing)
 */
export async function resetContainer(): Promise<void> {
  if (globalContainer) {
    await globalContainer.unbindAll()
    globalContainer = null
  }
}

/**
 * Reset the global container synchronously
 * Note: Uses a workaround since unbindAllSync doesn't exist in v7
 */
export function resetContainerSync(): void {
  if (globalContainer) {
    // Create a new container to replace the old one
    // This effectively unbinds everything
    globalContainer = null
  }
}

/**
 * Check if the container has been initialized
 */
export function isContainerInitialized(): boolean {
  return globalContainer !== null
}

// ============================================================================
// Dependency Resolution Helpers
// ============================================================================

/**
 * Resolve a dependency from the global container
 */
export function resolve<T>(serviceIdentifier: ServiceIdentifier<T>): T {
  return getContainer().get<T>(serviceIdentifier)
}

/**
 * Resolve all dependencies matching an identifier
 */
export function resolveAll<T>(serviceIdentifier: ServiceIdentifier<T>): T[] {
  return getContainer().getAll<T>(serviceIdentifier)
}

/**
 * Check if a binding exists
 */
export function isBound(serviceIdentifier: ServiceIdentifier<unknown>): boolean {
  return getContainer().isBound(serviceIdentifier)
}

/**
 * Try to resolve a dependency, returning undefined if not bound
 */
export function tryResolve<T>(
  serviceIdentifier: ServiceIdentifier<T>
): T | undefined {
  const container = getContainer()
  if (container.isBound(serviceIdentifier)) {
    return container.get<T>(serviceIdentifier)
  }
  return undefined
}

// ============================================================================
// Decorator Re-exports
// ============================================================================

// Re-export commonly used InversifyJS decorators for convenience
export { injectable, inject, optional, named, tagged, multiInject } from 'inversify'

// Re-export container types
export { Container, ContainerModule as InversifyContainerModule } from 'inversify'
export type { ServiceIdentifier, BindingScope } from 'inversify'
