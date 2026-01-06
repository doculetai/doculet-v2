/**
 * Entity Mappers
 *
 * Convert between domain entities and database row formats.
 */

export { IdentityVerificationMapper } from './identity-verification-mapper'
export type { IdentityVerificationPersistenceData } from './identity-verification-mapper'

export { UserMapper } from './user-mapper'
export type { UserPersistenceData } from './user-mapper'

export { DocumentMapper } from './document-mapper'
export type {
  DocumentPersistenceData,
  DocumentVersionPersistenceData,
  ShareLinkPersistenceData,
} from './document-mapper'

export { VerificationMapper } from './verification-mapper'
export type { VerificationPersistenceData } from './verification-mapper'

// Sponsorship mappers
export { SponsorshipMapper } from './sponsorship-mapper'
export type { SponsorshipPersistenceData } from './sponsorship-mapper'

export { InvitationMapper } from './invitation-mapper'
export type { InvitationPersistenceData } from './invitation-mapper'

export { AttestationMapper } from './attestation-mapper'
export type { AttestationRow, AttestationInsert, AttestationUpdate } from './attestation-mapper'

// University mappers
export { ApplicationMapper } from './application-mapper'
export type { ApplicationPersistenceData } from './application-mapper'

export { EnrollmentMapper } from './enrollment-mapper'
export type { EnrollmentPersistenceData } from './enrollment-mapper'

export { ProgramMapper } from './program-mapper'
export type { ProgramPersistenceData } from './program-mapper'

// Payment mappers
export { WalletMapper } from './wallet-mapper'
export type {
  WalletPersistenceData,
  CreditReservationPersistenceData,
} from './wallet-mapper'

export { TransactionMapper } from './transaction-mapper'
export type { TransactionPersistenceData } from './transaction-mapper'

export { SubscriptionMapper } from './subscription-mapper'
export type { SubscriptionPersistenceData } from './subscription-mapper'

export { CreditMapper } from './credit-mapper'
export type { CreditPersistenceData } from './credit-mapper'

export { CreditPackageMapper } from './credit-package-mapper'
export type { CreditPackagePersistenceData } from './credit-package-mapper'

// Banking mappers
export { BankAccountMapper } from './bank-account-mapper'
export type { BankAccountPersistenceData } from './bank-account-mapper'

// Student mapper
export { StudentMapper } from './student-mapper'
export type { StudentProfileRow, StudentDataJson } from './student-mapper'

// Audit mapper
export { AuditLogMapper } from './audit-log-mapper'
export type {
  AuditLogPersistenceData,
  AuditLogFullPersistenceData,
} from './audit-log-mapper'

// Notification mapper
export { NotificationMapper } from './notification-mapper'
export type { NotificationPersistenceData } from './notification-mapper'

// Payment mapper
export { PaymentMapper } from './payment-mapper'
export type { PaymentPersistenceData } from './payment-mapper'
