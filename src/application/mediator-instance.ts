/**
 * Mediator Singleton Instance
 *
 * Provides a pre-configured mediator instance with Supabase repositories.
 * This is used by API routes to dispatch commands and queries.
 *
 * Usage:
 * ```typescript
 * import { getMediator } from '@/application/mediator-instance'
 *
 * const mediator = await getMediator()
 * const result = await mediator.query(new GetDocumentByIdQuery(id))
 * ```
 */

import 'server-only'

import { SimpleMediator } from './shared/cqrs/mediator'
// registerDocumentHandlers and DocumentHandlerDependencies - registration handled by mediator-factory
// import { registerDocumentHandlers, DocumentHandlerDependencies } from './document/register-handlers'
import { createConfiguredMediator, type HandlerDependencies } from './mediator-factory'

// Supabase Repositories
import { DocumentSupabaseRepository } from '@/infrastructure/persistence/supabase/document-repository'
import { VerificationSupabaseRepository } from '@/infrastructure/persistence/supabase/verification-repository'
import { UserSupabaseRepository } from '@/infrastructure/persistence/supabase/user-repository'
import { SponsorshipSupabaseRepository } from '@/infrastructure/persistence/supabase/sponsorship-repository'
import { InvitationSupabaseRepository } from '@/infrastructure/persistence/supabase/invitation-repository'
import { AttestationSupabaseRepository } from '@/infrastructure/persistence/supabase/attestation-repository'
import { DisbursementSupabaseRepository } from '@/infrastructure/persistence/supabase/disbursement-repository'
import { ApplicationSupabaseRepository } from '@/infrastructure/persistence/supabase/application-repository'
import { ProgramSupabaseRepository } from '@/infrastructure/persistence/supabase/program-repository'
import { EnrollmentSupabaseRepository } from '@/infrastructure/persistence/supabase/enrollment-repository'
import { WalletSupabaseRepository } from '@/infrastructure/persistence/supabase/wallet-repository'
import { TransactionSupabaseRepository } from '@/infrastructure/persistence/supabase/transaction-repository'
import { SubscriptionSupabaseRepository } from '@/infrastructure/persistence/supabase/subscription-repository'
import { PaymentSupabaseRepository } from '@/infrastructure/persistence/supabase/payment-repository'
import { CreditSupabaseRepository } from '@/infrastructure/persistence/supabase/credit-repository'
import { CreditPackageSupabaseRepository } from '@/infrastructure/persistence/supabase/credit-package-repository'
import { BankAccountSupabaseRepository } from '@/infrastructure/persistence/supabase/bank-account-repository'
import { IdentityVerificationSupabaseRepository } from '@/infrastructure/persistence/supabase/identity-verification-repository'
import { SupabaseBrandingConfigRepository } from '@/infrastructure/branding/supabase-branding-config-repository'
import { FilesystemAssetStorage } from '@/infrastructure/branding/filesystem-asset-storage'
import { FaviconGeneratorService } from '@/infrastructure/branding/favicon-generator'
import { PlatformSettingsSupabaseRepository } from '@/infrastructure/persistence/supabase/platform-settings-repository'

// Supabase Admin Client
import { createClient } from '@/lib/supabase/server'

// Event Infrastructure
import { repositoryEventDispatcher } from '@/infrastructure/events'

// Services
import { createPaymentService } from '@/infrastructure/services/paystack/paystack-adapter'
import { createIdentityService } from '@/infrastructure/services/dojah'
import { PaymentPreferencesService } from '@/infrastructure/services/payment-preferences-service'

/**
 * Cached mediator instance (per-request in serverless)
 *
 * Note: In serverless environments, this will be recreated per cold start.
 * For hot requests within the same Lambda/Edge instance, it's reused.
 * TODO: Implement caching when performance optimization is needed.
 */

/**
 * Get or create a mediator instance
 *
 * Creates repositories with a fresh Supabase client (for auth context)
 * but reuses the mediator registration if dependencies haven't changed.
 */
export async function getMediator(): Promise<SimpleMediator> {
  // Get fresh Supabase client for current request
  const supabase = await createClient()

  // Create repositories with the client and event dispatcher
  const dependencies: HandlerDependencies = {
    documentRepository: new DocumentSupabaseRepository(supabase, repositoryEventDispatcher),
    verificationRepository: new VerificationSupabaseRepository(supabase, repositoryEventDispatcher),
    userRepository: new UserSupabaseRepository(supabase, repositoryEventDispatcher),
    // Sponsorship context
    sponsorshipRepository: new SponsorshipSupabaseRepository(supabase, repositoryEventDispatcher),
    invitationRepository: new InvitationSupabaseRepository(supabase, repositoryEventDispatcher),
    attestationRepository: new AttestationSupabaseRepository(supabase, repositoryEventDispatcher),
    disbursementRepository: new DisbursementSupabaseRepository(supabase, repositoryEventDispatcher),
    // University context
    applicationRepository: new ApplicationSupabaseRepository(supabase, repositoryEventDispatcher),
    programRepository: new ProgramSupabaseRepository(supabase, repositoryEventDispatcher),
    enrollmentRepository: new EnrollmentSupabaseRepository(supabase, repositoryEventDispatcher),
    // Payment context
    walletRepository: new WalletSupabaseRepository(supabase, repositoryEventDispatcher),
    transactionRepository: new TransactionSupabaseRepository(supabase, repositoryEventDispatcher),
    subscriptionRepository: new SubscriptionSupabaseRepository(supabase, repositoryEventDispatcher),
    paymentRepository: new PaymentSupabaseRepository(supabase, repositoryEventDispatcher),
    creditRepository: new CreditSupabaseRepository(supabase, repositoryEventDispatcher),
    creditPackageRepository: new CreditPackageSupabaseRepository(supabase, repositoryEventDispatcher),
    paymentService: createPaymentService(),
    // Banking context
    bankAccountRepository: new BankAccountSupabaseRepository(supabase, repositoryEventDispatcher),
    // Identity context
    identityRepository: new IdentityVerificationSupabaseRepository(supabase, repositoryEventDispatcher),
    identityService: createIdentityService(),
    // Branding context
    brandingRepository: new SupabaseBrandingConfigRepository(supabase),
    assetStorage: new FilesystemAssetStorage(),
    faviconGenerator: new FaviconGeneratorService(),
    // Settings context
    paymentPreferencesService: new PaymentPreferencesService(supabase),
    // Platform settings context
    platformSettingsRepository: new PlatformSettingsSupabaseRepository(supabase, repositoryEventDispatcher),
    // System statistics
    supabaseClient: supabase,
  }

  // For now, always create fresh mediator with fresh dependencies
  // This ensures each request has proper auth context
  // TODO: Optimize by caching handler registration separately from repository instances
  const mediator = createConfiguredMediator(dependencies)

  return mediator
}

/**
 * Get mediator for admin operations (bypasses RLS)
 *
 * Use this sparingly, only for system operations like:
 * - Background jobs
 * - Cron tasks
 * - System-level queries
 */
export async function getAdminMediator(): Promise<SimpleMediator> {
  // Admin client would use service role key
  // For now, use the same client - will be enhanced when needed
  const supabase = await createClient()

  const dependencies: HandlerDependencies = {
    documentRepository: new DocumentSupabaseRepository(supabase, repositoryEventDispatcher),
    verificationRepository: new VerificationSupabaseRepository(supabase, repositoryEventDispatcher),
    userRepository: new UserSupabaseRepository(supabase, repositoryEventDispatcher),
    // Sponsorship context
    sponsorshipRepository: new SponsorshipSupabaseRepository(supabase, repositoryEventDispatcher),
    invitationRepository: new InvitationSupabaseRepository(supabase, repositoryEventDispatcher),
    attestationRepository: new AttestationSupabaseRepository(supabase, repositoryEventDispatcher),
    disbursementRepository: new DisbursementSupabaseRepository(supabase, repositoryEventDispatcher),
    // University context
    applicationRepository: new ApplicationSupabaseRepository(supabase, repositoryEventDispatcher),
    programRepository: new ProgramSupabaseRepository(supabase, repositoryEventDispatcher),
    enrollmentRepository: new EnrollmentSupabaseRepository(supabase, repositoryEventDispatcher),
    // Payment context
    walletRepository: new WalletSupabaseRepository(supabase, repositoryEventDispatcher),
    transactionRepository: new TransactionSupabaseRepository(supabase, repositoryEventDispatcher),
    subscriptionRepository: new SubscriptionSupabaseRepository(supabase, repositoryEventDispatcher),
    paymentRepository: new PaymentSupabaseRepository(supabase, repositoryEventDispatcher),
    creditRepository: new CreditSupabaseRepository(supabase, repositoryEventDispatcher),
    creditPackageRepository: new CreditPackageSupabaseRepository(supabase, repositoryEventDispatcher),
    paymentService: createPaymentService(),
    // Banking context
    bankAccountRepository: new BankAccountSupabaseRepository(supabase, repositoryEventDispatcher),
    // Identity context
    identityRepository: new IdentityVerificationSupabaseRepository(supabase, repositoryEventDispatcher),
    identityService: createIdentityService(),
    // Branding context
    brandingRepository: new SupabaseBrandingConfigRepository(supabase),
    assetStorage: new FilesystemAssetStorage(),
    faviconGenerator: new FaviconGeneratorService(),
    // Settings context
    paymentPreferencesService: new PaymentPreferencesService(supabase),
    // Platform settings context
    platformSettingsRepository: new PlatformSettingsSupabaseRepository(supabase, repositoryEventDispatcher),
    // System statistics
    supabaseClient: supabase,
  }

  return createConfiguredMediator(dependencies)
}
