# Doculet Fresh - Complete Reference for DDD Implementation

> **Purpose**: Comprehensive feature documentation from doculet-fresh for porting to doculet-v2 DDD architecture
> **Last Updated**: January 4, 2026
> **Source**: `/Users/goldmay/.claude-worktrees/doculet-fresh`

---

## Table of Contents

1. [Bounded Contexts Overview](#1-bounded-contexts-overview)
2. [Identity Context](#2-identity-context)
3. [Document Context](#3-document-context)
4. [Verification Context](#4-verification-context)
5. [User Context](#5-user-context)
6. [Sponsorship Context](#6-sponsorship-context)
7. [Banking Context](#7-banking-context)
8. [University Context](#8-university-context)
9. [Payment Context](#9-payment-context)
10. [Notification Context](#10-notification-context)
11. [Audit Context](#11-audit-context)
12. [Database Schema](#12-database-schema)
13. [API Endpoints](#13-api-endpoints)
14. [External Services](#14-external-services)
15. [Workflows & State Machines](#15-workflows--state-machines)
16. [Constants & Configuration](#16-constants--configuration)

---

## 1. Bounded Contexts Overview

| Context | Type | Purpose | V2 Status |
|---------|------|---------|-----------|
| **Identity** | Core | BVN/NIN/Liveness verification | ✅ Complete |
| **Document** | Core | File upload, OCR, storage | ✅ Complete |
| **Verification** | Core | Trust scoring, fraud detection | ✅ Complete |
| **User** | Supporting | Profiles, roles, permissions | ✅ Complete |
| **Sponsorship** | Supporting | Student-sponsor relationships | ⏳ TODO |
| **Banking** | Supporting | Bank account linking via Mono | ⏳ TODO |
| **University** | Supporting | Applications, programs, teams | ⏳ TODO |
| **Payment** | Generic | Credits, subscriptions, wallet | ⏳ TODO |
| **Notification** | Generic | Email, SMS, in-app alerts | ⏳ TODO |
| **Audit** | Generic | Activity logging, compliance | ⏳ TODO |

---

## 2. Identity Context

### 2.1 Overview

Handles KYC (Know Your Customer) verification via government ID systems and biometric checks.

### 2.2 Features

| Feature | Description | External Service |
|---------|-------------|------------------|
| BVN Verification | 11-digit Bank Verification Number lookup | Dojah |
| NIN Verification | 11-digit National Identification Number | Dojah |
| Liveness Detection | Selfie-based liveness check | Dojah |
| Face Matching | Compare face against ID photo | Dojah |
| OTP Verification | Phone number verification via SMS | Termii |

### 2.3 DDD Mapping

#### Aggregates

| Aggregate | Root Entity | Description |
|-----------|-------------|-------------|
| `IdentityVerification` | IdentityVerification | Tracks verification attempts and results |

#### Value Objects

| Value Object | Properties | Validation Rules |
|--------------|------------|------------------|
| `BVN` | value: string | Exactly 11 digits, numeric only |
| `NIN` | value: string | Exactly 11 digits, numeric only |
| `VerificationType` | type: enum | `bvn`, `nin`, `bvn_face`, `nin_face`, `liveness`, `full` |
| `VerificationStatus` | status: enum | State machine (see below) |
| `NameMatchResult` | score: number, matched: boolean | Levenshtein distance, threshold 0.8 |
| `BiometricData` | faceHash: string, livenessScore: number | Confidence 0-100 |

#### Domain Events

| Event | Trigger | Payload |
|-------|---------|---------|
| `IdentityVerificationStarted` | User initiates verification | userId, type, timestamp |
| `BVNVerified` | BVN lookup successful | userId, bvnData, confidence |
| `NINVerified` | NIN lookup successful | userId, ninData, confidence |
| `LivenessCheckPassed` | Liveness detection passed | userId, score, faceHash |
| `LivenessCheckFailed` | Liveness detection failed | userId, reason |
| `FaceMatchSucceeded` | Faces match above threshold | userId, matchScore |
| `FaceMatchFailed` | Faces don't match | userId, matchScore, reason |
| `IdentityVerificationCompleted` | All checks passed | userId, verificationId, tier |
| `IdentityVerificationFailed` | Verification failed | userId, reason, failedStep |

#### State Machine: VerificationStatus

```
pending → in_progress → completed
              ↓
           failed
              ↓
          can_retry (max 3 attempts)
```

#### Commands

| Command | Handler | Description |
|---------|---------|-------------|
| `StartBVNVerification` | StartBVNVerificationHandler | Initiate BVN lookup |
| `StartNINVerification` | StartNINVerificationHandler | Initiate NIN lookup |
| `PerformLivenessCheck` | PerformLivenessCheckHandler | Capture and verify liveness |
| `MatchFaces` | MatchFacesHandler | Compare selfie to ID photo |
| `CompleteIdentityVerification` | CompleteIdentityVerificationHandler | Finalize successful verification |
| `FailIdentityVerification` | FailIdentityVerificationHandler | Mark verification as failed |
| `RetryIdentityVerification` | RetryIdentityVerificationHandler | Allow retry (max 3) |

#### Queries

| Query | Handler | Returns |
|-------|---------|---------|
| `GetIdentityVerificationById` | GetIdentityVerificationByIdHandler | Full verification details |
| `GetIdentityVerificationByUserId` | GetIdentityVerificationByUserIdHandler | User's verification |
| `GetIdentityVerificationHistory` | GetIdentityVerificationHistoryHandler | All attempts for user |
| `CheckIdentityVerificationStatus` | CheckIdentityVerificationStatusHandler | Current status |

#### Repository Interface

```typescript
interface IIdentityVerificationRepository {
  findById(id: IdentityVerificationId): Promise<IdentityVerification | null>
  findByUserId(userId: UserId): Promise<IdentityVerification | null>
  findByReference(reference: string): Promise<IdentityVerification | null>
  findHistoryByUserId(userId: UserId): Promise<IdentityVerification[]>
  save(verification: IdentityVerification): Promise<void>
  delete(id: IdentityVerificationId): Promise<void>
}
```

### 2.4 Business Rules

1. BVN must be exactly 11 digits
2. NIN must be exactly 11 digits
3. Maximum 3 verification attempts per day per user
4. Maximum 5 OTP requests per day per phone number
5. Liveness score must be >= 70 to pass
6. Face match score must be >= 80% to pass
7. BVN/NIN data cached for 24 hours
8. Name matching uses Levenshtein distance with 0.8 threshold

### 2.5 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/verify/bvn` | Verify BVN |
| POST | `/api/verify/nin` | Verify NIN |
| POST | `/api/verify/liveness` | Liveness check |
| POST | `/api/otp/send` | Send OTP to phone |
| POST | `/api/otp/verify` | Verify OTP code |

---

## 3. Document Context

### 3.1 Overview

Manages document upload, storage, OCR extraction, and lifecycle.

### 3.2 Features

| Feature | Description |
|---------|-------------|
| Document Upload | PDF, JPG, PNG up to 10MB |
| OCR Extraction | Text extraction via Claude Vision |
| AI Analysis | Document type detection, data extraction |
| Version History | Track document versions |
| Share Links | Token-based document sharing |
| Batch Upload | Multiple documents at once |

### 3.3 DDD Mapping

#### Aggregates

| Aggregate | Root Entity | Description |
|-----------|-------------|-------------|
| `Document` | Document | Core document with versions and shares |

#### Entities (within Document aggregate)

| Entity | Description |
|--------|-------------|
| `DocumentVersion` | Version history tracking |
| `ExtractedData` | OCR/AI extracted information |
| `ShareLink` | Shareable access links |

#### Value Objects

| Value Object | Properties | Validation Rules |
|--------------|------------|------------------|
| `DocumentId` | value: UUID | Valid UUID format |
| `DocumentType` | type: enum | 12 supported types (see below) |
| `DocumentStatus` | status: enum | State machine |
| `FileHash` | sha256: string, md5: string | Integrity verification |
| `FileSize` | bytes: number | Max 10MB (10,485,760 bytes) |
| `MimeType` | type: string | `application/pdf`, `image/jpeg`, `image/png` |
| `ShareToken` | token: string | Cryptographically random, 32 chars |
| `ShareSettings` | expiresAt, maxViews, password | Share link configuration |

#### Document Types (enum)

```
bank_statement
employment_letter
transcript
birth_certificate
passport
id_card
utility_bill
sponsor_letter
fixed_deposit
tax_return
scholarship_letter
other
```

#### Domain Events

| Event | Trigger | Payload |
|-------|---------|---------|
| `DocumentUploaded` | File uploaded successfully | documentId, userId, type, fileUrl |
| `DocumentAnalysisStarted` | OCR/AI processing begins | documentId, analysisType |
| `DocumentAnalysisCompleted` | Analysis finished | documentId, extractedData |
| `DocumentVerified` | Document marked verified | documentId, verifiedBy, tier |
| `DocumentRejected` | Document rejected | documentId, reason, rejectedBy |
| `DocumentArchived` | Document archived | documentId, archivedBy |
| `DocumentDeleted` | Document deleted | documentId, deletedBy |
| `ShareLinkCreated` | Share link generated | documentId, shareToken, settings |
| `ShareLinkAccessed` | Someone viewed share link | shareToken, viewerInfo |
| `ShareLinkRevoked` | Share link deactivated | shareToken, revokedBy |
| `DocumentVersionAdded` | New version uploaded | documentId, version, changes |

#### State Machine: DocumentStatus

```
draft → submitted → processing → analyzed → verified
                        ↓            ↓          ↓
                     failed      rejected   archived
```

#### Commands

| Command | Handler | Description |
|---------|---------|-------------|
| `UploadDocument` | UploadDocumentHandler | Upload new document |
| `StartDocumentAnalysis` | StartDocumentAnalysisHandler | Begin OCR/AI processing |
| `RecordExtractedData` | RecordExtractedDataHandler | Store analysis results |
| `MarkDocumentVerified` | MarkDocumentVerifiedHandler | Mark as verified |
| `RejectDocument` | RejectDocumentHandler | Reject with reason |
| `ArchiveDocument` | ArchiveDocumentHandler | Archive document |
| `DeleteDocument` | DeleteDocumentHandler | Soft delete |
| `RestoreDocument` | RestoreDocumentHandler | Restore deleted |
| `CreateShareLink` | CreateShareLinkHandler | Generate share link |
| `RevokeShareLink` | RevokeShareLinkHandler | Deactivate share link |
| `RecordShareLinkAccess` | RecordShareLinkAccessHandler | Log view event |
| `AddDocumentVersion` | AddDocumentVersionHandler | Upload new version |
| `UpdateDocumentMetadata` | UpdateDocumentMetadataHandler | Update metadata |
| `BulkUploadDocuments` | BulkUploadDocumentsHandler | Batch upload |
| `BulkDeleteDocuments` | BulkDeleteDocumentsHandler | Batch delete |

#### Queries

| Query | Handler | Returns |
|-------|---------|---------|
| `GetDocumentById` | GetDocumentByIdHandler | Document with details |
| `GetUserDocuments` | GetUserDocumentsHandler | Paginated list |
| `GetDocumentVersions` | GetDocumentVersionsHandler | Version history |
| `GetShareLink` | GetShareLinkHandler | Share link details |
| `GetShareLinkByToken` | GetShareLinkByTokenHandler | Public access |
| `GetDocumentStatistics` | GetDocumentStatisticsHandler | Admin stats |
| `FindDuplicateDocuments` | FindDuplicateDocumentsHandler | Hash-based duplicates |
| `GetDocumentsByType` | GetDocumentsByTypeHandler | Filter by type |

#### Repository Interface

```typescript
interface IDocumentRepository {
  findById(id: DocumentId): Promise<Document | null>
  findByUserId(userId: UserId, pagination?: Pagination): Promise<Document[]>
  findByHash(hash: FileHash): Promise<Document[]>
  findByType(userId: UserId, type: DocumentType): Promise<Document[]>
  save(document: Document): Promise<void>
  delete(id: DocumentId): Promise<void>
}

interface IShareLinkRepository {
  findByToken(token: ShareToken): Promise<ShareLink | null>
  findByDocumentId(documentId: DocumentId): Promise<ShareLink[]>
  save(shareLink: ShareLink): Promise<void>
  delete(id: ShareLinkId): Promise<void>
}
```

### 3.4 Business Rules

1. Maximum file size: 10MB
2. Allowed types: PDF, JPG, PNG
3. Documents automatically expire after 1 year if not verified
4. Share links default expiry: 30 days
5. Maximum 100 views per share link (configurable)
6. Password-protected shares use bcrypt hashing
7. Duplicate detection via SHA256 hash
8. Version history retained for 90 days

### 3.5 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/documents` | List user's documents |
| POST | `/api/documents/upload` | Upload document |
| POST | `/api/documents/batch` | Batch upload |
| GET | `/api/documents/[id]` | Get document details |
| PUT | `/api/documents/[id]` | Update document |
| DELETE | `/api/documents/[id]` | Delete document |
| POST | `/api/documents/[id]/restore` | Restore deleted |
| GET | `/api/documents/[id]/history` | Version history |
| POST | `/api/documents/bulk-delete` | Bulk delete |
| POST | `/api/documents/export` | Export documents |

---

## 4. Verification Context

### 4.1 Overview

Core business logic for document verification, trust scoring, and fraud detection.

### 4.2 Features

| Feature | Description |
|---------|-------------|
| Multi-tier Verification | AI-only, Bank-confirmed, Full |
| Trust Score Calculation | 0-100 composite score |
| Fraud Detection | AI-based fraud signal detection |
| Risk Assessment | Low/Medium/High/Critical levels |
| Manual Review Queue | Admin fraud review workflow |
| Certificate Generation | Digital credentials on full verification |

### 4.3 Verification Tiers

| Tier | Name | Time | Confidence | Cost (Kobo) |
|------|------|------|------------|-------------|
| 1 | AI Pre-Verification | 30s - 5min | 70-85% | 50,000 (₦500) |
| 2 | Bank Confirmation | 1-48 hours | 95% | 200,000 (₦2,000) |
| 3 | Full Verification | 1-7 days | 99% | 500,000 (₦5,000) |

### 4.4 DDD Mapping

#### Aggregates

| Aggregate | Root Entity | Description |
|-----------|-------------|-------------|
| `Verification` | Verification | Verification workflow and results |

#### Entities (within Verification aggregate)

| Entity | Description |
|--------|-------------|
| `AIResult` | AI analysis results |
| `BankResult` | Bank verification results |
| `FraudSignal` | Detected fraud indicators |
| `Certificate` | Generated certificate |

#### Value Objects

| Value Object | Properties | Validation Rules |
|--------------|------------|------------------|
| `VerificationId` | value: UUID | Valid UUID |
| `VerificationTier` | tier: enum | `ai_only`, `bank_confirmed`, `full` |
| `VerificationStatus` | status: enum | 9-state machine |
| `TrustScore` | score: number, components: object | 0-100, breakdown by category |
| `RiskLevel` | level: enum | `low`, `medium`, `high`, `critical` |
| `AIConfidence` | score: number | 0-100 percentage |
| `CertificateId` | value: string | Unique certificate identifier |

#### Verification Statuses (enum)

```
pending
processing
pre_verified
awaiting_bank
bank_confirmed
awaiting_sponsor
fully_verified
failed
expired
```

#### Domain Events

| Event | Trigger | Payload |
|-------|---------|---------|
| `VerificationStarted` | User initiates verification | verificationId, documentId, tier |
| `AIAnalysisCompleted` | AI processing done | verificationId, confidence, extractedData |
| `FraudSignalDetected` | Fraud indicator found | verificationId, signal, severity |
| `TrustScoreCalculated` | Score computed | verificationId, score, components |
| `BankVerificationRequested` | Tier 2 initiated | verificationId, accountId |
| `BankVerificationCompleted` | Bank confirmed | verificationId, bankResult |
| `SponsorAttestationRequested` | Tier 3 initiated | verificationId, sponsorId |
| `VerificationCompleted` | Successfully verified | verificationId, tier, certificateId |
| `VerificationFailed` | Verification failed | verificationId, reason |
| `VerificationExpired` | Past expiry date | verificationId |
| `ManualReviewRequested` | Flagged for admin | verificationId, reason |
| `ManualReviewCompleted` | Admin reviewed | verificationId, decision, reviewerId |
| `CertificateGenerated` | Certificate created | verificationId, certificateId, certificateUrl |

#### State Machine: VerificationStatus

```
pending → processing → pre_verified → awaiting_bank → bank_confirmed → awaiting_sponsor → fully_verified
              ↓              ↓              ↓               ↓                ↓
           failed         failed        failed          failed           failed
                                                                            ↓
                                                                        expired
```

#### Commands

| Command | Handler | Description |
|---------|---------|-------------|
| `StartVerification` | StartVerificationHandler | Begin verification process |
| `RecordAIResult` | RecordAIResultHandler | Store AI analysis |
| `RecordFraudSignal` | RecordFraudSignalHandler | Log fraud indicator |
| `CalculateTrustScore` | CalculateTrustScoreHandler | Compute trust score |
| `RequestBankVerification` | RequestBankVerificationHandler | Initiate bank check |
| `RecordBankResult` | RecordBankResultHandler | Store bank verification |
| `CompleteVerification` | CompleteVerificationHandler | Mark verified |
| `FailVerification` | FailVerificationHandler | Mark failed |
| `ExpireVerification` | ExpireVerificationHandler | Handle expiration |
| `RequestManualReview` | RequestManualReviewHandler | Flag for admin |
| `CompleteManualReview` | CompleteManualReviewHandler | Admin decision |
| `GenerateCertificate` | GenerateCertificateHandler | Create certificate |
| `UpgradeVerificationTier` | UpgradeVerificationTierHandler | Move to higher tier |

#### Queries

| Query | Handler | Returns |
|-------|---------|---------|
| `GetVerificationById` | GetVerificationByIdHandler | Full verification |
| `GetVerificationByDocumentId` | GetVerificationByDocumentIdHandler | Document's verification |
| `GetUserVerifications` | GetUserVerificationsHandler | User's verifications |
| `GetVerificationStatus` | GetVerificationStatusHandler | Current status |
| `GetPendingReviews` | GetPendingReviewsHandler | Admin queue |
| `GetVerificationStatistics` | GetVerificationStatisticsHandler | Platform stats |
| `GetFraudSignals` | GetFraudSignalsHandler | Fraud indicators |
| `GetCertificate` | GetCertificateHandler | Certificate details |

#### Domain Service: TrustScoreCalculator

```typescript
interface ITrustScoreCalculator {
  calculate(verification: Verification): TrustScore
}

// Score Components (weights)
- Document Quality: 20%
- Data Consistency: 25%
- Identity Match: 20%
- Financial Stability: 20%
- Fraud Signals: 15% (negative)
```

### 4.5 Fraud Detection

#### Fraud Signal Categories

| Category | Signals | Score Impact |
|----------|---------|--------------|
| **Document** | Photoshopped, fake templates, altered data | +10-20 |
| **Balance** | Sudden spikes, round numbers, borrowed money | +10-25 |
| **Identity** | Name mismatch, fake credentials, multiple IDs | +25-30 |
| **Transaction** | Inconsistent patterns, suspicious timing | +15-20 |
| **Collusion** | Money pooling, circular transfers, fake employment | +5-20 |

#### Risk Level Thresholds

| Risk Level | Score Range | Action |
|------------|-------------|--------|
| Low | 0-30 | Auto-proceed |
| Medium | 31-60 | Flag for review |
| High | 61-80 | Require manual review |
| Critical | 81-100 | Auto-reject, flag user |

### 4.6 Business Rules

1. Free tier: 3 AI verifications per month per user
2. Verifications expire after 12 months
3. High-risk documents require manual review
4. Critical risk auto-rejects and flags user account
5. Bank verification requires linked Mono account
6. Full verification requires sponsor attestation
7. Certificate generated only on full verification
8. Trust score recalculated on each tier upgrade

### 4.7 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/verify/analyze` | AI document analysis |
| POST | `/api/verify/fraud` | Fraud detection |
| POST | `/api/verify/save` | Save verification |
| POST | `/api/verify/upgrade` | Upgrade tier |
| GET | `/api/verifications/[id]` | Get verification |
| POST | `/api/verifications/[id]` | Update verification |
| GET | `/api/admin/fraud-queue` | Admin fraud queue |

---

## 5. User Context

### 5.1 Overview

User registration, profiles, roles, and access management.

### 5.2 Features

| Feature | Description |
|---------|-------------|
| Multi-role System | Student, Sponsor, University, Admin |
| Profile Management | Personal info, avatar, settings |
| 2FA Authentication | TOTP, SMS, Email backup |
| Session Management | Multi-device, session tracking |
| Onboarding Flow | Role-specific onboarding steps |
| Admin Impersonation | View app as other users |

### 5.3 User Roles

| Role | Description | Key Permissions |
|------|-------------|-----------------|
| `student` | Primary user uploading documents | Upload, verify, share, sponsor |
| `sponsor` | Financial sponsors of students | View students, attest, gift credits |
| `university` | Educational institutions | Review applications, API access |
| `admin` | Platform administrators | Full access, fraud review |

### 5.4 DDD Mapping

#### Aggregates

| Aggregate | Root Entity | Description |
|-----------|-------------|-------------|
| `User` | User | Core user with profile and settings |

#### Entities (within User aggregate)

| Entity | Description |
|--------|-------------|
| `Profile` | User profile data |
| `Settings` | User preferences |
| `Session` | Active sessions |
| `OnboardingProgress` | Onboarding completion |

#### Value Objects

| Value Object | Properties | Validation Rules |
|--------------|------------|------------------|
| `UserId` | value: UUID | Valid UUID |
| `Email` | value: string | Valid email, domain extraction |
| `PhoneNumber` | value: string | Nigerian format (+234) |
| `UserRole` | role: enum, permissions: string[] | Valid role with permissions |
| `ProfileStatus` | status: enum | State machine |
| `AdminLevel` | level: enum | `super_admin`, `admin`, `moderator` |
| `TwoFactorMethod` | method: enum | `totp`, `sms`, `email` |

#### Domain Events

| Event | Trigger | Payload |
|-------|---------|---------|
| `UserRegistered` | New user signup | userId, email, role |
| `UserEmailVerified` | Email confirmed | userId |
| `UserProfileUpdated` | Profile changed | userId, changes |
| `UserRoleChanged` | Role modified | userId, oldRole, newRole |
| `UserActivated` | Account activated | userId |
| `UserDeactivated` | Account deactivated | userId, reason |
| `UserSuspended` | Account suspended | userId, reason, suspendedBy |
| `UserDeleted` | Account deleted | userId, deletedBy |
| `TwoFactorEnabled` | 2FA turned on | userId, method |
| `TwoFactorDisabled` | 2FA turned off | userId |
| `SessionCreated` | New login | userId, sessionId, device |
| `SessionTerminated` | Logout/expired | userId, sessionId |
| `OnboardingStepCompleted` | Step finished | userId, step |
| `OnboardingCompleted` | All steps done | userId |
| `PasswordChanged` | Password updated | userId |
| `AvatarUpdated` | Avatar changed | userId, avatarUrl |

#### Commands

| Command | Handler | Description |
|---------|---------|-------------|
| `CreateUser` | CreateUserHandler | Register new user |
| `UpdateProfile` | UpdateProfileHandler | Update profile info |
| `UpdateSettings` | UpdateSettingsHandler | Change preferences |
| `ChangePassword` | ChangePasswordHandler | Update password |
| `EnableTwoFactor` | EnableTwoFactorHandler | Setup 2FA |
| `DisableTwoFactor` | DisableTwoFactorHandler | Remove 2FA |
| `VerifyTwoFactor` | VerifyTwoFactorHandler | Verify 2FA code |
| `CompleteOnboardingStep` | CompleteOnboardingStepHandler | Mark step done |
| `ActivateUser` | ActivateUserHandler | Activate account |
| `DeactivateUser` | DeactivateUserHandler | Deactivate account |
| `SuspendUser` | SuspendUserHandler | Suspend account |
| `ChangeUserRole` | ChangeUserRoleHandler | Admin role change |
| `DeleteUser` | DeleteUserHandler | Delete account |
| `UpdateAvatar` | UpdateAvatarHandler | Change avatar |
| `CreateSession` | CreateSessionHandler | Log new session |
| `TerminateSession` | TerminateSessionHandler | End session |
| `ImpersonateUser` | ImpersonateUserHandler | Admin impersonation |

#### Queries

| Query | Handler | Returns |
|-------|---------|---------|
| `GetUserById` | GetUserByIdHandler | Full user details |
| `GetUserByEmail` | GetUserByEmailHandler | User by email |
| `GetUserProfile` | GetUserProfileHandler | Profile data |
| `GetUserSettings` | GetUserSettingsHandler | User settings |
| `GetOnboardingStatus` | GetOnboardingStatusHandler | Onboarding progress |
| `GetUserSessions` | GetUserSessionsHandler | Active sessions |
| `ListUsers` | ListUsersHandler | Admin user list |
| `GetUserStatistics` | GetUserStatisticsHandler | Platform stats |
| `GetTwoFactorStatus` | GetTwoFactorStatusHandler | 2FA status |

### 5.5 Onboarding Steps by Role

#### Student Onboarding
1. Email verification
2. Profile completion (name, phone)
3. Identity verification (BVN/NIN)
4. First document upload
5. Bank account linking (optional)

#### Sponsor Onboarding
1. Email verification
2. Profile completion
3. Identity verification
4. Accept sponsorship invitation

#### University Onboarding
1. Organization setup
2. Admin profile completion
3. Program configuration
4. Team invitation

### 5.6 Business Rules

1. Email must be verified within 24 hours
2. Phone must be Nigerian format (+234)
3. 2FA required for admin accounts
4. Sessions expire after 30 days of inactivity
5. Maximum 10 active sessions per user
6. Password minimum 8 characters, 1 number, 1 special char
7. Account deletion has 30-day grace period
8. Impersonation logged to audit trail

### 5.7 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/profile` | Get profile |
| POST | `/api/profile` | Update profile |
| POST | `/api/profile/avatar` | Upload avatar |
| POST | `/api/auth/2fa/setup` | Setup 2FA |
| POST | `/api/auth/2fa/verify` | Verify 2FA |
| POST | `/api/auth/2fa/disable` | Disable 2FA |
| GET | `/api/auth/2fa/status` | Check 2FA status |
| POST | `/api/auth/change-password` | Change password |
| GET | `/api/auth/sessions` | List sessions |
| POST | `/api/auth/resend-verification` | Resend email |

---

## 6. Sponsorship Context

### 6.1 Overview

Manages student-sponsor relationships, invitations, and attestations.

### 6.2 Features

| Feature | Description |
|---------|-------------|
| Sponsor Invitation | Student invites sponsor via email |
| Relationship Types | Parent, sibling, employer, etc. |
| Attestation Signing | Digital attestation with signature |
| Credit Gifting | Sponsor can gift credits to student |
| Document Access | Sponsor views student documents |

### 6.3 DDD Mapping

#### Aggregates

| Aggregate | Root Entity | Description |
|-----------|-------------|-------------|
| `Sponsorship` | Sponsorship | Student-sponsor relationship |
| `Attestation` | Attestation | Signed financial attestation |

#### Value Objects

| Value Object | Properties | Validation Rules |
|--------------|------------|------------------|
| `SponsorshipId` | value: UUID | Valid UUID |
| `SponsorshipStatus` | status: enum | State machine |
| `SponsorRelationship` | type: enum | 8 valid types |
| `InvitationToken` | token: string | Unique, expires 7 days |
| `CommittedAmount` | amount: number, currency: string | Positive, USD |
| `AttestationId` | value: UUID | Valid UUID |
| `SignatureHash` | hash: string | SHA256 of signature data |
| `AttestationText` | text: string | Attestation statement |

#### Sponsor Relationships (enum)

```
parent
sibling
grandparent
uncle_aunt
employer
scholarship
government
other
```

#### Sponsorship Statuses (enum)

```
pending      - Invitation sent, awaiting response
accepted     - Sponsor accepted
declined     - Sponsor declined
revoked      - Student or sponsor revoked
```

#### Domain Events

| Event | Trigger | Payload |
|-------|---------|---------|
| `SponsorInvitationSent` | Student invites sponsor | sponsorshipId, studentId, email |
| `SponsorInvitationAccepted` | Sponsor accepts | sponsorshipId, sponsorId |
| `SponsorInvitationDeclined` | Sponsor declines | sponsorshipId, reason |
| `SponsorshipRevoked` | Relationship ended | sponsorshipId, revokedBy, reason |
| `AttestationRequested` | Student requests attestation | attestationId, documentId |
| `AttestationSigned` | Sponsor signs attestation | attestationId, signatureHash |
| `AttestationWithdrawn` | Sponsor withdraws | attestationId, reason |
| `CreditsGifted` | Sponsor gifts credits | sponsorshipId, amount |
| `CommitmentUpdated` | Amount changed | sponsorshipId, newAmount |

#### State Machine: SponsorshipStatus

```
pending → accepted
    ↓        ↓
declined  revoked
```

#### Commands

| Command | Handler | Description |
|---------|---------|-------------|
| `InviteSponsor` | InviteSponsorHandler | Send invitation |
| `AcceptInvitation` | AcceptInvitationHandler | Accept sponsorship |
| `DeclineInvitation` | DeclineInvitationHandler | Decline sponsorship |
| `RevokeSponsoreship` | RevokeSponsorshipHandler | End relationship |
| `RequestAttestation` | RequestAttestationHandler | Request signature |
| `SignAttestation` | SignAttestationHandler | Sign attestation |
| `WithdrawAttestation` | WithdrawAttestationHandler | Revoke attestation |
| `GiftCredits` | GiftCreditsHandler | Send credits |
| `UpdateCommitment` | UpdateCommitmentHandler | Change amount |

#### Queries

| Query | Handler | Returns |
|-------|---------|---------|
| `GetSponsorshipById` | GetSponsorshipByIdHandler | Full sponsorship |
| `GetStudentSponsors` | GetStudentSponsorsHandler | Student's sponsors |
| `GetSponsoredStudents` | GetSponsoredStudentsHandler | Sponsor's students |
| `GetInvitationByToken` | GetInvitationByTokenHandler | Invitation details |
| `GetAttestationById` | GetAttestationByIdHandler | Attestation details |
| `GetDocumentAttestations` | GetDocumentAttestationsHandler | Document's attestations |

#### Repository Interface

```typescript
interface ISponsorshipRepository {
  findById(id: SponsorshipId): Promise<Sponsorship | null>
  findByStudentId(studentId: UserId): Promise<Sponsorship[]>
  findBySponsorId(sponsorId: UserId): Promise<Sponsorship[]>
  findByInvitationToken(token: InvitationToken): Promise<Sponsorship | null>
  save(sponsorship: Sponsorship): Promise<void>
  delete(id: SponsorshipId): Promise<void>
}

interface IAttestationRepository {
  findById(id: AttestationId): Promise<Attestation | null>
  findBySponsorshipId(sponsorshipId: SponsorshipId): Promise<Attestation[]>
  findByDocumentId(documentId: DocumentId): Promise<Attestation[]>
  save(attestation: Attestation): Promise<void>
}
```

### 6.4 Business Rules

1. Maximum 5 sponsors per student
2. Sponsor must complete identity verification before attesting
3. Invitation expires after 7 days
4. Attestation cannot be modified after signing
5. Attestation can be withdrawn before student uses it
6. Credit gifts are non-refundable
7. Sponsor relationship verified via KYC
8. Sponsor can view student documents only after acceptance

### 6.5 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/student/sponsors` | List sponsors |
| POST | `/api/student/sponsors/invite` | Invite sponsor |
| GET | `/api/student/sponsors/invitation/[token]` | Check invitation |
| POST | `/api/student/sponsors/invitation/[token]/accept` | Accept |
| GET | `/api/sponsor/students` | Sponsored students |
| GET | `/api/sponsor/students/[id]/documents` | Student docs |
| POST | `/api/sponsor/attestations` | Get attestations |
| POST | `/api/sponsor/attestations/[id]` | Sign attestation |
| POST | `/api/sponsor/gift-credits` | Gift credits |
| GET | `/api/sponsor/dashboard` | Sponsor dashboard |

---

## 7. Banking Context

### 7.1 Overview

Bank account linking and financial analysis via Mono API.

### 7.2 Features

| Feature | Description |
|---------|-------------|
| Account Linking | Connect bank via Mono widget |
| Identity Verification | BVN from bank account |
| Transaction History | 6-month transaction fetch |
| Statement Analysis | Income/expense patterns |
| Trust Score Component | Financial stability score |

### 7.3 DDD Mapping

#### Aggregates

| Aggregate | Root Entity | Description |
|-----------|-------------|-------------|
| `LinkedAccount` | LinkedAccount | Connected bank account |
| `BankStatement` | BankStatement | Analyzed statement data |

#### Value Objects

| Value Object | Properties | Validation Rules |
|--------------|------------|------------------|
| `LinkedAccountId` | value: UUID | Valid UUID |
| `MonoAccountId` | value: string | Mono's account ID |
| `BankCode` | code: string | Valid bank code |
| `AccountNumber` | number: string | 10-digit NUBAN |
| `AccountBalance` | amount: Money | Current balance |
| `TransactionId` | value: string | Unique transaction ID |
| `FinancialMetrics` | object | Calculated metrics |

#### Entities (within BankStatement aggregate)

| Entity | Description |
|--------|-------------|
| `Transaction` | Individual bank transaction |
| `IncomeSource` | Identified income pattern |
| `ExpenseCategory` | Categorized expense |

#### Domain Events

| Event | Trigger | Payload |
|-------|---------|---------|
| `BankAccountLinked` | Account connected | linkedAccountId, userId, bankCode |
| `BankAccountUnlinked` | Account disconnected | linkedAccountId |
| `StatementFetched` | Statement retrieved | linkedAccountId, period |
| `StatementAnalyzed` | Analysis complete | linkedAccountId, metrics |
| `BalanceUpdated` | Balance refreshed | linkedAccountId, newBalance |
| `SuspiciousActivityDetected` | Fraud indicator | linkedAccountId, signal |

#### Commands

| Command | Handler | Description |
|---------|---------|-------------|
| `LinkBankAccount` | LinkBankAccountHandler | Connect via Mono |
| `UnlinkBankAccount` | UnlinkBankAccountHandler | Disconnect account |
| `FetchStatement` | FetchStatementHandler | Get 6-month statement |
| `AnalyzeStatement` | AnalyzeStatementHandler | Run financial analysis |
| `RefreshBalance` | RefreshBalanceHandler | Update balance |
| `VerifyAccountOwnership` | VerifyAccountOwnershipHandler | Confirm BVN match |

#### Queries

| Query | Handler | Returns |
|-------|---------|---------|
| `GetLinkedAccounts` | GetLinkedAccountsHandler | User's linked accounts |
| `GetAccountDetails` | GetAccountDetailsHandler | Account info |
| `GetStatementAnalysis` | GetStatementAnalysisHandler | Financial metrics |
| `GetTransactionHistory` | GetTransactionHistoryHandler | Transaction list |
| `GetFinancialScore` | GetFinancialScoreHandler | Trust score component |

#### Domain Service: StatementAnalyzer

```typescript
interface IStatementAnalyzer {
  analyze(statement: BankStatement): FinancialMetrics
}

// FinancialMetrics structure
{
  averageMonthlyIncome: Money
  averageMonthlyExpenses: Money
  averageBalance: Money
  lowestBalance: Money
  highestBalance: Money
  transactionConsistency: number (0-100)
  savingsRate: number (percentage)
  incomeSources: IncomeSource[]
  expenseBreakdown: ExpenseCategory[]
  fraudIndicators: FraudSignal[]
  financialScore: number (0-100)
}
```

### 7.4 Business Rules

1. Maximum 3 linked accounts per user
2. Account must have 6 months history
3. Balance must be positive for verification
4. BVN from account must match registered BVN
5. Statement refresh once per 24 hours
6. Transactions older than 6 months not fetched
7. Suspicious patterns flagged automatically

### 7.5 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/mono/exchange` | Exchange auth code |
| GET | `/api/mono/accounts` | List linked accounts |
| GET | `/api/mono/accounts/[id]` | Account details |
| POST | `/api/mono/accounts/[id]/statement` | Fetch statement |
| DELETE | `/api/mono/accounts/[id]` | Unlink account |

---

## 8. University Context

### 8.1 Overview

Educational institution management, programs, applications, and team collaboration.

### 8.2 Features

| Feature | Description |
|---------|-------------|
| Organization Setup | University profile, SEVIS code |
| Program Management | Academic programs, requirements |
| Application Tracking | Student application workflow |
| Team Management | Staff roles and permissions |
| API Access | Integration keys for systems |
| Analytics Dashboard | Admission statistics |
| Batch Import | Bulk student data import |

### 8.3 DDD Mapping

#### Aggregates

| Aggregate | Root Entity | Description |
|-----------|-------------|-------------|
| `University` | University | Institution with programs |
| `Application` | Application | Student application |
| `ApiKey` | ApiKey | Integration access key |

#### Entities (within University aggregate)

| Entity | Description |
|--------|-------------|
| `Program` | Academic program |
| `TeamMember` | Staff member |
| `TeamInvitation` | Pending invitation |

#### Value Objects

| Value Object | Properties | Validation Rules |
|--------------|------------|------------------|
| `UniversityId` | value: UUID | Valid UUID |
| `SEVISCode` | code: string | Valid SEVIS format |
| `ProgramId` | value: UUID | Valid UUID |
| `ProgramType` | type: enum | `undergraduate`, `masters`, `phd`, `certificate` |
| `ApplicationId` | value: UUID | Valid UUID |
| `ApplicationStatus` | status: enum | State machine |
| `TeamRole` | role: enum | `owner`, `admin`, `reviewer`, `viewer` |
| `ApiKeyId` | value: UUID | Valid UUID |
| `ApiKeyHash` | hash: string | Hashed key value |
| `RateLimit` | limit: number, window: string | Requests per window |

#### Application Statuses (enum)

```
draft
submitted
under_review
accepted
rejected
enrolled
withdrawn
```

#### Domain Events

| Event | Trigger | Payload |
|-------|---------|---------|
| `UniversityCreated` | New university registered | universityId, name |
| `UniversityUpdated` | Details changed | universityId, changes |
| `ProgramCreated` | New program added | programId, universityId |
| `ProgramUpdated` | Program modified | programId, changes |
| `ApplicationSubmitted` | Student applies | applicationId, studentId, programId |
| `ApplicationReviewed` | Reviewer assessed | applicationId, reviewerId |
| `ApplicationDecisionMade` | Accept/reject | applicationId, decision |
| `TeamMemberInvited` | Staff invited | universityId, email, role |
| `TeamMemberJoined` | Invitation accepted | universityId, memberId |
| `TeamMemberRemoved` | Staff removed | universityId, memberId |
| `ApiKeyCreated` | Key generated | apiKeyId, universityId |
| `ApiKeyRevoked` | Key deactivated | apiKeyId |

#### State Machine: ApplicationStatus

```
draft → submitted → under_review → accepted → enrolled
                         ↓             ↓
                     rejected      withdrawn
```

#### Commands

| Command | Handler | Description |
|---------|---------|-------------|
| `CreateUniversity` | CreateUniversityHandler | Register university |
| `UpdateUniversity` | UpdateUniversityHandler | Update details |
| `CreateProgram` | CreateProgramHandler | Add program |
| `UpdateProgram` | UpdateProgramHandler | Modify program |
| `DeleteProgram` | DeleteProgramHandler | Remove program |
| `SubmitApplication` | SubmitApplicationHandler | Student applies |
| `ReviewApplication` | ReviewApplicationHandler | Add review |
| `MakeApplicationDecision` | MakeApplicationDecisionHandler | Accept/reject |
| `RequestDocuments` | RequestDocumentsHandler | Ask for more docs |
| `InviteTeamMember` | InviteTeamMemberHandler | Add staff |
| `RemoveTeamMember` | RemoveTeamMemberHandler | Remove staff |
| `CreateApiKey` | CreateApiKeyHandler | Generate key |
| `RevokeApiKey` | RevokeApiKeyHandler | Deactivate key |
| `ImportStudents` | ImportStudentsHandler | Bulk import |

#### Queries

| Query | Handler | Returns |
|-------|---------|---------|
| `GetUniversityById` | GetUniversityByIdHandler | University details |
| `GetUniversityPrograms` | GetUniversityProgramsHandler | Program list |
| `GetApplicationById` | GetApplicationByIdHandler | Application details |
| `GetUniversityApplications` | GetUniversityApplicationsHandler | All applications |
| `GetTeamMembers` | GetTeamMembersHandler | Staff list |
| `GetApiKeys` | GetApiKeysHandler | API keys |
| `GetUniversityAnalytics` | GetUniversityAnalyticsHandler | Statistics |
| `GetStudentVerifications` | GetStudentVerificationsHandler | Student docs |

### 8.4 Business Rules

1. University must have valid SEVIS code (optional)
2. Programs require minimum funding amount
3. Application requires at least 1 verified document
4. Only owner can delete university
5. API keys rotate every 90 days
6. Rate limit: 1000 requests per hour per key
7. Team invitations expire after 7 days
8. Reviewers can only view, not decide

### 8.5 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/university/dashboard` | Dashboard |
| GET | `/api/university/analytics` | Analytics |
| GET | `/api/university/programs` | List programs |
| POST | `/api/university/programs` | Create program |
| PUT | `/api/university/programs/[id]` | Update program |
| GET | `/api/university/students` | List students |
| POST | `/api/university/students/import` | Bulk import |
| GET | `/api/university/applications` | Applications |
| GET | `/api/university/team` | Team members |
| POST | `/api/university/team` | Add member |
| GET | `/api/university/api-keys` | API keys |
| POST | `/api/university/api-keys` | Create key |
| GET | `/api/university/verifications` | Verifications |

---

## 9. Payment Context

### 9.1 Overview

Credits, wallet, subscriptions, and payment processing via Paystack.

### 9.2 Features

| Feature | Description |
|---------|-------------|
| Wallet System | Kobo-based wallet balance |
| Credit Packages | Bulk credit purchase with discounts |
| Subscriptions | Monthly/yearly plans |
| Transaction History | Payment records |
| Free Tier | 3 free verifications per month |
| Verification Pricing | Tier-based pricing |

### 9.3 Pricing Structure

#### Verification Tiers (in Kobo)

| Tier | Price | NGN Equivalent |
|------|-------|----------------|
| AI Only | 50,000 | ₦500 |
| Bank Confirmed | 200,000 | ₦2,000 |
| Full Verification | 500,000 | ₦5,000 |

#### Credit Packages

| Package | Credits | Price | Discount |
|---------|---------|-------|----------|
| Starter | ₦5,000 | ₦5,000 | 0% |
| Basic | ₦10,000 | ₦9,500 | 5% |
| Popular | ₦25,000 | ₦22,500 | 10% |
| Pro | ₦50,000 | ₦42,500 | 15% |
| Enterprise | ₦100,000 | ₦80,000 | 20% |

#### Subscription Plans

| Plan | Monthly | Yearly | Features |
|------|---------|--------|----------|
| Free | ₦0 | ₦0 | 3 verifications, 1 share link, 100MB |
| Basic | ₦5,000 | ₦50,000 | 10 verifications, 5 shares, 1GB |
| Professional | ₦15,000 | ₦150,000 | Unlimited, API access, 10GB |
| Enterprise | Custom | Custom | Dedicated support, SLA |

### 9.4 DDD Mapping

#### Aggregates

| Aggregate | Root Entity | Description |
|-----------|-------------|-------------|
| `Wallet` | Wallet | User's credit balance |
| `Transaction` | Transaction | Payment record |
| `Subscription` | Subscription | Active plan |

#### Value Objects

| Value Object | Properties | Validation Rules |
|--------------|------------|------------------|
| `WalletId` | value: UUID | Valid UUID |
| `WalletBalance` | kobo: number | Non-negative |
| `TransactionId` | value: UUID | Valid UUID |
| `TransactionType` | type: enum | 8 valid types |
| `TransactionStatus` | status: enum | State machine |
| `SubscriptionId` | value: UUID | Valid UUID |
| `PlanCode` | code: string | Valid plan identifier |
| `PaystackReference` | reference: string | Unique reference |

#### Transaction Types (enum)

```
verification_payment
wallet_topup
refund
sponsor_payment
credit_purchase
verification_debit
credit_gift
credit_refund
```

#### Transaction Statuses (enum)

```
pending
completed
failed
refunded
```

#### Domain Events

| Event | Trigger | Payload |
|-------|---------|---------|
| `WalletCreated` | User registered | walletId, userId |
| `WalletFunded` | Credits added | walletId, amount, source |
| `WalletDebited` | Credits used | walletId, amount, reason |
| `TransactionCreated` | Payment initiated | transactionId, type, amount |
| `TransactionCompleted` | Payment successful | transactionId |
| `TransactionFailed` | Payment failed | transactionId, reason |
| `TransactionRefunded` | Refund processed | transactionId, refundAmount |
| `SubscriptionCreated` | Plan subscribed | subscriptionId, planCode |
| `SubscriptionRenewed` | Auto-renewed | subscriptionId |
| `SubscriptionCancelled` | User cancelled | subscriptionId |
| `SubscriptionExpired` | Plan ended | subscriptionId |
| `FreeVerificationUsed` | Free tier used | userId, remaining |
| `CreditPackagePurchased` | Bulk purchase | userId, packageId, credits |
| `CreditsGiftReceived` | From sponsor | userId, amount, sponsorId |

#### Commands

| Command | Handler | Description |
|---------|---------|-------------|
| `CreateWallet` | CreateWalletHandler | Initialize wallet |
| `FundWallet` | FundWalletHandler | Add credits |
| `DebitWallet` | DebitWalletHandler | Use credits |
| `ProcessPayment` | ProcessPaymentHandler | Paystack payment |
| `VerifyPayment` | VerifyPaymentHandler | Confirm payment |
| `RefundPayment` | RefundPaymentHandler | Process refund |
| `CreateSubscription` | CreateSubscriptionHandler | Subscribe to plan |
| `CancelSubscription` | CancelSubscriptionHandler | Cancel plan |
| `RenewSubscription` | RenewSubscriptionHandler | Auto-renew |
| `PurchaseCreditPackage` | PurchaseCreditPackageHandler | Bulk buy |
| `DebitVerification` | DebitVerificationHandler | Charge for verification |
| `GiftCredits` | GiftCreditsHandler | Sponsor to student |
| `CheckFreeVerifications` | CheckFreeVerificationsHandler | Check free tier |

#### Queries

| Query | Handler | Returns |
|-------|---------|---------|
| `GetWalletBalance` | GetWalletBalanceHandler | Current balance |
| `GetTransactionHistory` | GetTransactionHistoryHandler | User transactions |
| `GetSubscription` | GetSubscriptionHandler | Active subscription |
| `GetCreditPackages` | GetCreditPackagesHandler | Available packages |
| `GetVerificationPricing` | GetVerificationPricingHandler | Tier prices |
| `GetFreeVerificationsRemaining` | GetFreeVerificationsRemainingHandler | Free count |
| `GetPaymentMethods` | GetPaymentMethodsHandler | Saved cards |

#### Domain Service: VerificationBilling

```typescript
interface IVerificationBilling {
  calculateCost(tier: VerificationTier): Money
  checkFreeAvailable(userId: UserId): boolean
  debitForVerification(userId: UserId, tier: VerificationTier): Result<void, PaymentError>
}
```

### 9.5 Business Rules

1. Free tier: 3 AI verifications per month per user
2. Wallet balance cannot go negative
3. Subscriptions auto-renew unless cancelled
4. Refunds within 7 days of purchase
5. Credits never expire
6. Sponsor gifts are non-refundable
7. Failed payments retry 3 times
8. Transaction history retained for 7 years

### 9.6 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/wallet/balance` | Check balance |
| POST | `/api/wallet/fund` | Fund wallet |
| GET | `/api/credits/check` | Check credits |
| POST | `/api/credits/packages` | Get packages |
| GET | `/api/credits/pricing` | Tier pricing |
| POST | `/api/payments/subscribe` | Subscribe |
| POST | `/api/payments/verify` | Verify payment |
| POST | `/api/payments/webhook` | Webhook |
| GET | `/api/payments/methods` | Payment methods |
| GET | `/api/payments/transactions` | History |

---

## 10. Notification Context

### 10.1 Overview

Multi-channel notification delivery and preferences.

### 10.2 Features

| Feature | Description |
|---------|-------------|
| Email Notifications | Transactional emails via Resend |
| SMS Notifications | OTP and alerts via Termii |
| In-App Notifications | Real-time notification center |
| Preferences | User notification settings |
| Templates | Reusable email templates |

### 10.3 Email Templates

| Template | Trigger | Recipient |
|----------|---------|-----------|
| Welcome | User signup | New user |
| Email Verification | Signup/change email | User |
| Password Reset | Reset request | User |
| Document Verified | Verification complete | Document owner |
| Document Rejected | Verification failed | Document owner |
| Sponsor Invitation | Student invites | Sponsor |
| Sponsorship Accepted | Sponsor accepts | Student |
| Attestation Request | Student requests | Sponsor |
| Attestation Signed | Sponsor signs | Student |
| Payment Receipt | Payment successful | Payer |
| Payment Failed | Payment failed | Payer |
| Subscription Renewal | Auto-renew | Subscriber |
| Share Link Accessed | Link viewed | Document owner |
| Fraud Alert | High-risk detected | Admin |
| Certificate Ready | Certificate generated | User |
| Admin Daily Digest | Daily summary | Admin |

### 10.4 DDD Mapping

#### Aggregates

| Aggregate | Root Entity | Description |
|-----------|-------------|-------------|
| `Notification` | Notification | Individual notification |
| `NotificationPreference` | NotificationPreference | User settings |

#### Value Objects

| Value Object | Properties | Validation Rules |
|--------------|------------|------------------|
| `NotificationId` | value: UUID | Valid UUID |
| `NotificationType` | type: enum | Valid notification type |
| `NotificationChannel` | channel: enum | `email`, `sms`, `in_app`, `push` |
| `NotificationStatus` | status: enum | `pending`, `sent`, `failed`, `read` |
| `EmailTemplate` | templateId: string | Valid template |

#### Domain Events

| Event | Trigger | Payload |
|-------|---------|---------|
| `NotificationCreated` | Event triggers notification | notificationId, type, userId |
| `NotificationSent` | Successfully delivered | notificationId, channel |
| `NotificationFailed` | Delivery failed | notificationId, reason |
| `NotificationRead` | User read notification | notificationId |
| `PreferencesUpdated` | User changes settings | userId, preferences |
| `EmailBounced` | Email bounced | userId, email, reason |
| `SMSDelivered` | SMS confirmed | userId, phone |

#### Commands

| Command | Handler | Description |
|---------|---------|-------------|
| `CreateNotification` | CreateNotificationHandler | Queue notification |
| `SendNotification` | SendNotificationHandler | Deliver notification |
| `MarkAsRead` | MarkAsReadHandler | Mark notification read |
| `UpdatePreferences` | UpdatePreferencesHandler | Change settings |
| `SendEmail` | SendEmailHandler | Send email |
| `SendSMS` | SendSMSHandler | Send SMS |
| `SendPushNotification` | SendPushNotificationHandler | Send push |

#### Queries

| Query | Handler | Returns |
|-------|---------|---------|
| `GetUserNotifications` | GetUserNotificationsHandler | User's notifications |
| `GetUnreadCount` | GetUnreadCountHandler | Unread count |
| `GetPreferences` | GetPreferencesHandler | User preferences |

### 10.5 Business Rules

1. User can opt out of non-essential emails
2. Security emails always sent
3. SMS limited to OTP and critical alerts
4. In-app notifications retained 30 days
5. Email retry 3 times on failure
6. Bounced emails disable delivery

### 10.6 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/notifications` | List notifications |
| PUT | `/api/notifications/[id]/read` | Mark read |
| GET | `/api/notifications/preferences` | Get preferences |
| PUT | `/api/notifications/preferences` | Update preferences |

---

## 11. Audit Context

### 11.1 Overview

Activity logging, compliance tracking, and security audit trail.

### 11.2 Features

| Feature | Description |
|---------|-------------|
| Activity Logging | All user actions logged |
| Resource Tracking | Changes to entities |
| IP & Device Logging | Security tracking |
| Admin Actions | Administrative activity |
| Compliance Export | Audit trail export |

### 11.3 DDD Mapping

#### Aggregates

| Aggregate | Root Entity | Description |
|-----------|-------------|-------------|
| `AuditLog` | AuditLog | Immutable log entry |

#### Value Objects

| Value Object | Properties | Validation Rules |
|--------------|------------|------------------|
| `AuditLogId` | value: UUID | Valid UUID |
| `AuditAction` | action: string | Valid action type |
| `ResourceType` | type: string | Valid resource |
| `ResourceId` | id: string | Resource identifier |
| `IpAddress` | ip: string | Valid IP format |
| `UserAgent` | agent: string | Browser/device info |

#### Audit Actions (examples)

```
user.login
user.logout
user.password_changed
document.uploaded
document.deleted
verification.started
verification.completed
payment.processed
sponsorship.created
admin.user_suspended
admin.impersonation_started
```

#### Domain Events

| Event | Trigger | Payload |
|-------|---------|---------|
| `AuditLogCreated` | Any auditable action | logId, action, userId, resource |

#### Commands

| Command | Handler | Description |
|---------|---------|-------------|
| `LogAction` | LogActionHandler | Create audit entry |
| `ExportAuditLogs` | ExportAuditLogsHandler | Export for compliance |

#### Queries

| Query | Handler | Returns |
|-------|---------|---------|
| `GetAuditLogs` | GetAuditLogsHandler | Paginated logs |
| `GetUserAuditTrail` | GetUserAuditTrailHandler | User's activity |
| `GetResourceHistory` | GetResourceHistoryHandler | Resource changes |
| `SearchAuditLogs` | SearchAuditLogsHandler | Filter logs |

### 11.4 Business Rules

1. Audit logs are immutable (never modified/deleted)
2. Retained for 7 years minimum
3. All admin actions logged with extra detail
4. IP and user agent captured
5. Sensitive data (passwords) never logged
6. Export available for compliance requests

### 11.5 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/admin/audit-logs` | List logs |
| GET | `/api/admin/audit-logs/export` | Export logs |
| GET | `/api/admin/audit-logs/user/[id]` | User trail |

---

## 12. Database Schema

### 12.1 Core Tables

#### profiles
```sql
CREATE TABLE profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  first_name TEXT,
  last_name TEXT,
  full_name TEXT GENERATED ALWAYS AS (first_name || ' ' || last_name) STORED,
  phone TEXT,
  avatar_url TEXT,
  role user_role NOT NULL DEFAULT 'student',
  admin_level admin_level,
  bvn_verified BOOLEAN DEFAULT FALSE,
  nin_verified BOOLEAN DEFAULT FALSE,
  bvn_data JSONB,
  nin_data JSONB,
  wallet_balance BIGINT DEFAULT 0, -- kobo
  fraud_flagged BOOLEAN DEFAULT FALSE,
  suspended_at TIMESTAMPTZ,
  onboarding_completed BOOLEAN DEFAULT FALSE,
  two_factor_enabled BOOLEAN DEFAULT FALSE,
  two_factor_method TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

#### documents
```sql
CREATE TABLE documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  type document_type NOT NULL,
  file_url TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_size BIGINT NOT NULL,
  mime_type TEXT NOT NULL,
  file_hash TEXT, -- SHA256
  bank_id UUID REFERENCES banks(id),
  account_number TEXT,
  extracted_data JSONB,
  balance_ngn DECIMAL(15,2),
  balance_usd DECIMAL(15,2),
  status document_status DEFAULT 'pending',
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

#### verifications
```sql
CREATE TABLE verifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID REFERENCES documents(id) ON DELETE CASCADE,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  tier verification_tier NOT NULL DEFAULT 'ai_only',
  status verification_status NOT NULL DEFAULT 'pending',
  ai_verified_at TIMESTAMPTZ,
  ai_confidence DECIMAL(5,2),
  ai_result JSONB,
  bank_verified_at TIMESTAMPTZ,
  bank_result JSONB,
  sponsor_verified_at TIMESTAMPTZ,
  sponsor_id UUID REFERENCES profiles(id),
  risk_level risk_level DEFAULT 'low',
  risk_score INTEGER DEFAULT 0, -- 0-100
  fraud_signals JSONB DEFAULT '[]'::jsonb,
  certificate_id TEXT,
  certificate_url TEXT,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

#### sponsorships
```sql
CREATE TABLE sponsorships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  sponsor_id UUID REFERENCES profiles(id),
  relationship sponsor_relationship NOT NULL,
  status sponsorship_status DEFAULT 'pending',
  invitation_email TEXT NOT NULL,
  invitation_token TEXT UNIQUE,
  invitation_sent_at TIMESTAMPTZ,
  invitation_accepted_at TIMESTAMPTZ,
  committed_amount_usd DECIMAL(15,2),
  commitment_period INTEGER, -- months
  revoked_at TIMESTAMPTZ,
  revoked_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

#### attestations
```sql
CREATE TABLE attestations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sponsorship_id UUID REFERENCES sponsorships(id) ON DELETE CASCADE,
  document_id UUID REFERENCES documents(id),
  sponsor_id UUID REFERENCES profiles(id),
  attested_at TIMESTAMPTZ,
  attestation_text TEXT,
  signature_hash TEXT NOT NULL,
  ip_address INET,
  user_agent TEXT,
  sponsor_bank_verified BOOLEAN DEFAULT FALSE,
  withdrawn_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

#### transactions
```sql
CREATE TABLE transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  type transaction_type NOT NULL,
  amount BIGINT NOT NULL, -- kobo
  currency TEXT DEFAULT 'NGN',
  status transaction_status DEFAULT 'pending',
  provider TEXT, -- paystack, mono, etc
  provider_reference TEXT,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

#### share_links
```sql
CREATE TABLE share_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  verification_id UUID REFERENCES verifications(id) ON DELETE CASCADE,
  token TEXT UNIQUE NOT NULL,
  expires_at TIMESTAMPTZ,
  max_views INTEGER,
  password_hash TEXT,
  view_count INTEGER DEFAULT 0,
  last_viewed_at TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT TRUE,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

#### organizations
```sql
CREATE TABLE organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE,
  type organization_type NOT NULL, -- university, company
  sevis_code TEXT,
  website TEXT,
  logo_url TEXT,
  min_funds_required DECIMAL(15,2),
  funding_period INTEGER, -- months
  required_documents TEXT[],
  settings JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

#### organization_members
```sql
CREATE TABLE organization_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  role team_role NOT NULL DEFAULT 'viewer',
  status member_status DEFAULT 'pending',
  invited_by UUID REFERENCES profiles(id),
  invited_at TIMESTAMPTZ DEFAULT NOW(),
  joined_at TIMESTAMPTZ,
  UNIQUE(organization_id, user_id)
);
```

#### university_programs
```sql
CREATE TABLE university_programs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  university_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  code TEXT,
  type program_type NOT NULL,
  description TEXT,
  tuition_usd DECIMAL(15,2),
  funding_required_usd DECIMAL(15,2),
  required_documents TEXT[],
  application_deadline DATE,
  start_date DATE,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

#### applications
```sql
CREATE TABLE applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  university_id UUID REFERENCES organizations(id),
  program_id UUID REFERENCES university_programs(id),
  status application_status DEFAULT 'draft',
  submitted_at TIMESTAMPTZ,
  reviewed_at TIMESTAMPTZ,
  decision_at TIMESTAMPTZ,
  reviewer_id UUID REFERENCES profiles(id),
  review_notes TEXT,
  total_funds_usd DECIMAL(15,2),
  meets_requirements BOOLEAN,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

#### notifications
```sql
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT,
  data JSONB,
  document_id UUID REFERENCES documents(id),
  verification_id UUID REFERENCES verifications(id),
  sponsorship_id UUID REFERENCES sponsorships(id),
  read BOOLEAN DEFAULT FALSE,
  read_at TIMESTAMPTZ,
  email_sent BOOLEAN DEFAULT FALSE,
  sms_sent BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

#### audit_logs
```sql
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id),
  action TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  resource_id TEXT,
  old_data JSONB,
  new_data JSONB,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### 12.2 Enum Types

```sql
CREATE TYPE user_role AS ENUM ('student', 'sponsor', 'university', 'admin');
CREATE TYPE admin_level AS ENUM ('super_admin', 'admin', 'moderator');
CREATE TYPE document_type AS ENUM ('bank_statement', 'employment_letter', 'transcript', 'birth_certificate', 'passport', 'id_card', 'utility_bill', 'sponsor_letter', 'fixed_deposit', 'tax_return', 'scholarship_letter', 'other');
CREATE TYPE document_status AS ENUM ('pending', 'submitted', 'processing', 'analyzed', 'verified', 'rejected', 'archived');
CREATE TYPE verification_tier AS ENUM ('ai_only', 'bank_confirmed', 'full');
CREATE TYPE verification_status AS ENUM ('pending', 'processing', 'pre_verified', 'awaiting_bank', 'bank_confirmed', 'awaiting_sponsor', 'fully_verified', 'failed', 'expired');
CREATE TYPE risk_level AS ENUM ('low', 'medium', 'high', 'critical');
CREATE TYPE sponsorship_status AS ENUM ('pending', 'accepted', 'declined', 'revoked');
CREATE TYPE sponsor_relationship AS ENUM ('parent', 'sibling', 'grandparent', 'uncle_aunt', 'employer', 'scholarship', 'government', 'other');
CREATE TYPE transaction_type AS ENUM ('verification_payment', 'wallet_topup', 'refund', 'sponsor_payment', 'credit_purchase', 'verification_debit', 'credit_gift', 'credit_refund');
CREATE TYPE transaction_status AS ENUM ('pending', 'completed', 'failed', 'refunded');
CREATE TYPE organization_type AS ENUM ('university', 'company');
CREATE TYPE team_role AS ENUM ('owner', 'admin', 'reviewer', 'viewer');
CREATE TYPE member_status AS ENUM ('pending', 'active', 'suspended', 'removed');
CREATE TYPE program_type AS ENUM ('undergraduate', 'masters', 'phd', 'certificate');
CREATE TYPE application_status AS ENUM ('draft', 'submitted', 'under_review', 'accepted', 'rejected', 'enrolled', 'withdrawn');
```

---

## 13. API Endpoints

### 13.1 Complete Endpoint Reference

See individual context sections above for detailed endpoint documentation.

### 13.2 API Patterns

#### Authentication
- Bearer token via Supabase Auth
- Session cookies for web
- API keys for university integrations

#### Response Format
```typescript
// Success
{
  success: true,
  data: T,
  meta?: {
    page: number,
    limit: number,
    total: number
  }
}

// Error
{
  success: false,
  error: {
    code: string,
    message: string,
    details?: object
  }
}
```

#### Rate Limiting
- Default: 100 requests/minute
- Auth endpoints: 10 requests/minute
- Verification endpoints: 5 requests/minute
- API keys: Configurable per key

---

## 14. External Services

### 14.1 Dojah (Identity Verification)

**Base URL**: `https://api.dojah.io`
**Auth**: App ID + Secret Key headers

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/v1/kyc/bvn` | GET | BVN lookup |
| `/api/v1/kyc/nin` | GET | NIN lookup |
| `/api/v1/ml/liveness` | POST | Liveness detection |
| `/api/v1/ml/face-compare` | POST | Face matching |

**Environment Variables**:
```
DOJAH_APP_ID
DOJAH_SECRET_KEY
DOJAH_BASE_URL
```

### 14.2 Mono (Banking)

**Base URL**: `https://api.withmono.com`
**Auth**: Secret Key header

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/account/auth` | POST | Exchange auth code |
| `/accounts/{id}` | GET | Account details |
| `/accounts/{id}/identity` | GET | BVN from account |
| `/accounts/{id}/transactions` | GET | Transaction history |
| `/accounts/{id}/statement` | GET | Full statement |

**Environment Variables**:
```
MONO_SECRET_KEY
MONO_BASE_URL
```

### 14.3 Paystack (Payments)

**Base URL**: `https://api.paystack.co`
**Auth**: Secret Key header

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/transaction/initialize` | POST | Start payment |
| `/transaction/verify/{ref}` | GET | Verify payment |
| `/subscription` | POST | Create subscription |
| `/subscription/disable` | POST | Cancel subscription |

**Environment Variables**:
```
PAYSTACK_PUBLIC_KEY
PAYSTACK_SECRET_KEY
PAYSTACK_BASIC_MONTHLY_PLAN
PAYSTACK_BASIC_YEARLY_PLAN
PAYSTACK_PRO_MONTHLY_PLAN
PAYSTACK_PRO_YEARLY_PLAN
```

### 14.4 Resend (Email)

**Base URL**: `https://api.resend.com`
**Auth**: API Key header

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/emails` | POST | Send email |

**Environment Variables**:
```
RESEND_API_KEY
FROM_EMAIL
```

### 14.5 Termii (SMS/OTP)

**Base URL**: `https://api.ng.termii.com`
**Auth**: API Key in body

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/sms/otp/send` | POST | Send OTP |
| `/api/sms/otp/verify` | POST | Verify OTP |

**Environment Variables**:
```
TERMII_API_KEY
```

### 14.6 Anthropic (AI)

**Base URL**: `https://api.anthropic.com`
**Auth**: API Key header

| Model | Purpose |
|-------|---------|
| `claude-sonnet-4` | Document analysis, fraud detection |
| `claude-vision` | OCR extraction |

**Environment Variables**:
```
ANTHROPIC_API_KEY
```

---

## 15. Workflows & State Machines

### 15.1 Document Verification Workflow

```
┌─────────────────────────────────────────────────────────────────┐
│                     DOCUMENT VERIFICATION                        │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  1. UPLOAD                                                       │
│     └─→ Validate file (type, size)                              │
│     └─→ Upload to Supabase Storage                              │
│     └─→ Create document record                                  │
│     └─→ Status: pending                                         │
│                                                                  │
│  2. PROCESSING                                                   │
│     └─→ OCR extraction (Claude Vision)                          │
│     └─→ Document type detection                                 │
│     └─→ Data extraction (dates, amounts, names)                 │
│     └─→ Status: processing                                      │
│                                                                  │
│  3. AI ANALYSIS                                                  │
│     └─→ Run fraud detection                                     │
│     └─→ Calculate risk score                                    │
│     └─→ Determine risk level                                    │
│     └─→ Store AI result + confidence                            │
│                                                                  │
│  4. DECISION POINT                                               │
│     ├─→ Low/Medium risk → Status: pre_verified (Tier 1 done)    │
│     ├─→ High risk → Status: awaiting_review (Manual queue)      │
│     └─→ Critical risk → Status: failed (Auto-reject)            │
│                                                                  │
│  5. BANK VERIFICATION (Tier 2)                                   │
│     └─→ User linked Mono account?                               │
│         ├─→ Yes: Fetch statement, verify balance                │
│         │       Status: bank_confirmed                          │
│         └─→ No: Prompt to link account                          │
│                                                                  │
│  6. SPONSOR ATTESTATION (Tier 3)                                 │
│     └─→ Request sponsor attestation                             │
│     └─→ Sponsor reviews and signs                               │
│     └─→ Status: fully_verified                                  │
│                                                                  │
│  7. CERTIFICATE GENERATION                                       │
│     └─→ Generate digital certificate                            │
│     └─→ QR code, signature, public link                         │
│     └─→ Email notification                                      │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### 15.2 Sponsorship Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                     SPONSORSHIP WORKFLOW                         │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  STUDENT                           SPONSOR                       │
│  ───────                           ───────                       │
│                                                                  │
│  1. Select relationship type                                     │
│     │                                                            │
│  2. Enter sponsor email ────────→ 3. Receive invitation email   │
│     │                                   │                        │
│     │ Status: pending                   │                        │
│     │                                   ▼                        │
│     │                            4. Click invitation link        │
│     │                                   │                        │
│     │                            5. Create account (if new)      │
│     │                                   │                        │
│     │                            6. Complete KYC (BVN/NIN)       │
│     │                                   │                        │
│     │                            7. Accept/Decline               │
│     │                                   │                        │
│     │                            ┌──────┴──────┐                 │
│     │                            │             │                 │
│     │                         Accept        Decline              │
│     │                            │             │                 │
│     ▼                            ▼             ▼                 │
│  8. Receive notification   Status: accepted  Status: declined   │
│     │                            │                               │
│  9. Upload documents             │                               │
│     │                            │                               │
│     └─────────────────────────→  │                               │
│                                  │                               │
│                            10. Review documents                  │
│                                  │                               │
│                            11. Sign attestation                  │
│                                  │                               │
│  12. Receive attestation  ←──────┘                               │
│      notification                                                │
│                                                                  │
│  13. Use for Tier 3 verification                                 │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### 15.3 Payment Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                     PAYMENT WORKFLOW                             │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  VERIFICATION PAYMENT                                            │
│  ────────────────────                                            │
│                                                                  │
│  1. User initiates verification                                  │
│     │                                                            │
│  2. Check free verifications remaining                           │
│     │                                                            │
│     ├─→ Free available: Use free (no payment)                   │
│     │                                                            │
│     └─→ No free: Check wallet balance                           │
│         │                                                        │
│         ├─→ Sufficient: Debit wallet                            │
│         │                                                        │
│         └─→ Insufficient: Prompt to fund                        │
│                                                                  │
│  WALLET FUNDING                                                  │
│  ─────────────                                                   │
│                                                                  │
│  1. User selects amount / credit package                         │
│     │                                                            │
│  2. Initialize Paystack transaction                              │
│     │                                                            │
│  3. Redirect to Paystack checkout                                │
│     │                                                            │
│  4. User completes payment                                       │
│     │                                                            │
│  5. Paystack webhook received                                    │
│     │                                                            │
│  6. Verify transaction                                           │
│     │                                                            │
│     ├─→ Success: Credit wallet, create transaction record       │
│     │                                                            │
│     └─→ Failed: Mark transaction failed, notify user            │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## 16. Constants & Configuration

### 16.1 Feature Flags

```typescript
const FEATURES = {
  // Core Verification
  IDENTITY_VERIFICATION: 'identity_verification',
  DOCUMENT_VERIFICATION: 'document_verification',
  FRAUD_DETECTION: 'fraud_detection',
  LIVENESS_CHECK: 'liveness_check',

  // Financial
  BANK_LINKING: 'bank_linking',
  STATEMENT_ANALYSIS: 'statement_analysis',
  PAYMENT_PROCESSING: 'payment_processing',

  // Sharing
  SHARE_LINKS: 'share_links',
  CERTIFICATE_GENERATION: 'certificate_generation',

  // Sponsorship
  SPONSORSHIP_SYSTEM: 'sponsorship_system',
  ATTESTATION_SIGNING: 'attestation_signing',
  CREDIT_GIFTING: 'credit_gifting',

  // University
  APPLICATION_SYSTEM: 'application_system',
  TEAM_MANAGEMENT: 'team_management',
  API_ACCESS: 'api_access',

  // Admin
  ADMIN_DASHBOARD: 'admin_dashboard',
  FRAUD_QUEUE: 'fraud_queue',
  IMPERSONATION: 'impersonation',

  // Premium
  BULK_OPERATIONS: 'bulk_operations',
  UNLIMITED_SHARES: 'unlimited_shares',
  SSO_INTEGRATION: 'sso_integration',
  WHITE_LABEL: 'white_label',
}
```

### 16.2 Rate Limits

```typescript
const RATE_LIMITS = {
  // Per user per day
  identity_verification: 5,
  bank_linking: 3,
  document_upload: 20,
  share_link_create: 50,
  otp_send: 5,

  // Per minute
  api_requests: 100,
  auth_requests: 10,
}
```

### 16.3 File Constraints

```typescript
const FILE_LIMITS = {
  maxSizeBytes: 10 * 1024 * 1024, // 10MB
  allowedTypes: ['application/pdf', 'image/jpeg', 'image/png'],
  allowedExtensions: ['.pdf', '.jpg', '.jpeg', '.png'],
}
```

### 16.4 Timing Constants

```typescript
const TIMING = {
  // Expiration
  invitationExpiryDays: 7,
  shareLinkDefaultExpiryDays: 30,
  verificationExpiryMonths: 12,
  sessionExpiryDays: 30,
  emailVerificationHours: 24,

  // Retention
  auditLogRetentionYears: 7,
  notificationRetentionDays: 30,
  deletedUserGracePeriodDays: 30,

  // Cache
  bvnCacheHours: 24,
  statementCacheHours: 24,
}
```

---

## Appendix: V2 Implementation Checklist

### Completed (✅)

- [x] Identity Context - Full DDD implementation
- [x] Document Context - Full DDD implementation
- [x] Verification Context - Full DDD implementation
- [x] User Context - Full DDD implementation
- [x] Infrastructure - Supabase repositories
- [x] Infrastructure - Dojah adapter
- [x] Application - CQRS mediator
- [x] Application - All commands/queries for completed contexts

### Remaining (⏳)

- [ ] Sponsorship Context - Domain, infrastructure, application
- [ ] Banking Context - Domain, infrastructure (Mono adapter)
- [ ] University Context - Domain, infrastructure, application
- [ ] Payment Context - Domain, infrastructure (Paystack adapter)
- [ ] Notification Context - Domain, infrastructure (Resend adapter)
- [ ] Audit Context - Domain, infrastructure
- [ ] Interface Layer - API routes
- [ ] Interface Layer - React components
- [ ] Interface Layer - Dashboard pages
- [ ] External Services - Mono adapter
- [ ] External Services - Paystack adapter
- [ ] External Services - Resend adapter
- [ ] External Services - Termii adapter

---

*This document serves as the single source of truth for porting doculet-fresh features to doculet-v2 DDD architecture.*
