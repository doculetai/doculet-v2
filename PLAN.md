# Doculet V2 - Master Implementation Plan

> **Architecture**: Clean Architecture (CA) with Domain-Driven Design (DDD)
> **Pattern**: Full CQRS with Mediator
> **Last Updated**: January 5, 2026 (Session 5 - Marketing/Public Pages Complete)

---

## Project Overview

**Goal**: Build a production-ready document verification platform using:
- Clean Architecture with Domain-Driven Design (DDD)
- Full CQRS pattern with Mediator
- Zero TypeScript/ESLint errors
- Type safety from database to UI

**Reference**: doculet-fresh (`/Users/goldmay/doculet-fresh`)

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Framework | Next.js 15 (App Router) |
| Runtime | React 19 |
| Database | Supabase (PostgreSQL + Auth) |
| Styling | Tailwind CSS 4 |
| State | React Query (TanStack Query) |
| Validation | Zod |
| Language | TypeScript (strict mode) |
| Background Jobs | Inngest |
| AI/ML | Claude (Anthropic) + OpenAI fallback |
| OCR | Tesseract.js |

---

## Gap Analysis Summary (vs doculet-fresh)

| Metric | doculet-fresh | doculet-v2 | Gap |
|--------|--------------|------------|-----|
| Pages | 115 | 71 | -44 pages |
| Components | 341 | 108 | -233 components |
| API Groups | 50+ | 20 | -30 groups |
| Admin Pages | 23+ | 7 | -16 pages |
| Lib Utilities | 56 dirs | 7 dirs | -49 utilities |
| Integrations | 8 | 3 | -5 major |

---

## Current Implementation Status

### Legend
- ✅ Complete
- 🔧 Needs work
- ⏳ Not started
- 🚧 In progress

---

## LAYER 1: DOMAIN (Core Business Logic)

### Shared Kernel ✅ COMPLETE
```
src/domain/shared/
├── entities/           ✅ Entity<TId>, AggregateRoot<TId>, BaseDomainEvent
├── errors/             ✅ ValidationError, NotFoundError, DatabaseError, etc.
├── types/              ✅ Result<T, E> pattern
├── value-objects/      ✅ BVN, NIN, Currency, Money, DateRange
└── events/             ✅ Base event infrastructure
```

### Core Contexts

| Context | Status | Aggregates | Value Objects | Events | Repository |
|---------|--------|------------|---------------|--------|------------|
| **Identity** | ✅ | IdentityVerification | VerificationId, VerificationStatus, VerificationType | 9 events | ✅ |
| **Document** | ✅ | Document | DocumentId, DocumentType, FileHash, FileSize, ShareToken | 11 events | ✅ |
| **Verification** | ✅ | Verification | VerificationId, VerificationTier, TrustScore, RiskLevel | 13 events | ✅ |
| **User** | ✅ | User | UserId, Email, PhoneNumber, UserRole, ProfileStatus | 14 events | ✅ |

### Supporting Contexts

| Context | Status | Notes |
|---------|--------|-------|
| **Auth** | ✅ | Complete - needs 2FA enhancements |
| **Sponsorship** | ✅ | Fixed - TS errors resolved |
| **Banking** | ✅ | Fixed - needs Mono integration |
| **University** | ✅ | Fixed - needs application flow |
| **Payment** | ✅ | Fixed - needs PayStack integration |
| **Notification** | ✅ | Complete |
| **Audit** | ✅ | Complete |

### Missing Domain Contexts (from doculet-fresh)

| Context | Status | Required For |
|---------|--------|--------------|
| **Fraud** | ⏳ | Admin fraud queue, risk scoring |
| **Partner** | ⏳ | Partner portal, API keys, webhooks |
| **Credit** | ⏳ | Credit packages, wallet reservations |

---

## LAYER 2: APPLICATION (Use Cases)

### CQRS Infrastructure ✅ COMPLETE
```
src/application/shared/
├── cqrs/
│   ├── base-command.ts     ✅ BaseCommand, ICommandHandler
│   ├── base-query.ts       ✅ BaseQuery, IQueryHandler
│   └── mediator.ts         ✅ Mediator (registry-based routing)
├── errors/
│   └── application-error.ts ✅ ApplicationError, AppErrorCodes
└── index.ts                ✅ Re-exports
```

### Context Application Layers

| Context | Commands | Queries | DTOs | Status |
|---------|----------|---------|------|--------|
| **Identity** | 5 | 4 | ✅ | ✅ Complete |
| **Document** | 11 | 7 | ✅ | ✅ Complete |
| **Verification** | 8 | 6 | ✅ | ✅ Complete |
| **User** | 8 | 7 | ✅ | ✅ Complete |
| **Auth** | 10+ | 5+ | ✅ | ✅ Complete |
| **Sponsorship** | 10+ | 6+ | ✅ | ✅ Fixed |
| **Banking** | 6+ | 5+ | ✅ | ✅ Fixed |
| **University** | 13+ | 8+ | ✅ | ✅ Fixed |
| **Payment** | 13+ | 7+ | ✅ | ✅ Fixed |
| **Notification** | 7 | 3 | ✅ | ✅ Complete |
| **Audit** | 2 | 4 | ✅ | ✅ Complete |

---

## LAYER 3: INFRASTRUCTURE (External Concerns)

### Persistence ✅ COMPLETE
```
src/infrastructure/persistence/
├── supabase/
│   ├── client.ts                    ✅
│   ├── base-repository.ts           ✅
│   └── [entity]-repository.ts       ✅ All core repos
└── mappers/                         ✅ All mappers fixed
```

### External Services Integration Status

| Service | Purpose | Domain | Infrastructure | API Routes | Status |
|---------|---------|--------|----------------|------------|--------|
| **PayStack** | Payments | ⏳ | ⏳ | ⏳ | NOT STARTED |
| **Mono** | Banking | ⏳ | ⏳ | ⏳ | NOT STARTED |
| **Dojah** | Identity (BVN/NIN) | ⏳ | ⏳ | ⏳ | NOT STARTED |
| **Resend** | Email | ✅ | ✅ | ✅ | COMPLETE |
| **Termii** | SMS/OTP | ✅ | ✅ | ✅ | COMPLETE |

### AI/ML Infrastructure ✅ COMPLETE
```
src/infrastructure/ai/
├── providers/              ✅ Claude, OpenAI, Factory
├── ocr/                    ✅ Tesseract, Preprocessor
└── analysis/               ✅ DocumentAnalyzer, DataExtractor, FraudDetector
```

---

## LAYER 4: INTERFACE (Presentation)

### API Routes Status

| Route Group | Status | Endpoints Needed |
|-------------|--------|------------------|
| `/api/v2/auth` | ✅ | - |
| `/api/v2/documents` | ✅ | - |
| `/api/v2/verifications` | ✅ | - |
| `/api/v2/users` | ✅ | - |
| `/api/v2/wallet` | ✅ | - |
| `/api/v2/payments` | ⏳ | initialize, verify, webhook |
| `/api/v2/subscriptions` | ⏳ | CRUD, cancel |
| `/api/v2/credits` | ⏳ | balance, packages, purchase |
| `/api/v2/banking` | ⏳ | link, accounts, transactions, statement |
| `/api/v2/identity` | ⏳ | verify-bvn, verify-nin, liveness, face-match |
| `/api/v2/sponsorships` | ⏳ | Full CRUD |
| `/api/v2/notifications` | ⏳ | list, read, preferences |
| `/api/v2/admin/fraud` | ⏳ | queue, review, stats |
| `/api/v2/admin/emails` | ⏳ | templates, preview, test, analytics |
| `/api/v2/admin/features` | ⏳ | CRUD |
| `/api/v2/admin/support` | ⏳ | tickets |
| `/api/v2/partner` | ⏳ | api-keys, webhooks, sandbox |

### Dashboard Pages Status

#### Admin Dashboard (7/23 complete)
| Page | Status | Notes |
|------|--------|-------|
| `/admin` | ✅ | Dashboard |
| `/admin/users` | ✅ | User management |
| `/admin/verifications` | ✅ | Verification queue |
| `/admin/settings/*` | ✅ | Settings pages |
| `/admin/agents` | ⏳ | AI agent management |
| `/admin/content` | ⏳ | CMS |
| `/admin/credits` | ⏳ | Credit management |
| `/admin/emails` | ⏳ | Email templates |
| `/admin/features` | ⏳ | Feature flags |
| `/admin/fraud` | ⏳ | **HIGH PRIORITY** |
| `/admin/institutions` | ⏳ | University management |
| `/admin/notifications` | ⏳ | System notifications |
| `/admin/platform` | ⏳ | Integrations |
| `/admin/revenue` | ⏳ | Revenue analytics |
| `/admin/sso` | ⏳ | SSO configuration |
| `/admin/support` | ⏳ | Support tickets |
| `/admin/transactions` | ⏳ | Financial transactions |

#### Student Dashboard (9/21 complete)
| Page | Status | Notes |
|------|--------|-------|
| `/student` | ✅ | Dashboard |
| `/student/documents` | ✅ | Document management |
| `/student/verifications` | ✅ | Verification status |
| `/student/wallet` | ✅ | Wallet balance |
| `/student/settings/*` | ✅ | Settings pages |
| `/student/applications` | ⏳ | University applications |
| `/student/bank-accounts` | ⏳ | **HIGH PRIORITY** - Mono |
| `/student/certificates` | ⏳ | Certificate management |
| `/student/credentials` | ⏳ | Credential packets |
| `/student/credits` | ⏳ | **HIGH PRIORITY** - Credit purchase |
| `/student/explore` | ⏳ | University discovery |
| `/student/kyc` | ⏳ | **HIGH PRIORITY** - Dojah |
| `/student/notifications` | ⏳ | Notification management |
| `/student/referrals` | ⏳ | Referral program |
| `/student/sponsors` | ⏳ | Sponsor management |

#### Sponsor Dashboard (9/15 complete)
| Page | Status | Notes |
|------|--------|-------|
| `/sponsor` | ✅ | Dashboard |
| `/sponsor/students` | ✅ | Student management |
| `/sponsor/attestations` | ✅ | Attestation management |
| `/sponsor/settings/*` | ✅ | Settings pages |
| `/sponsor/analytics` | ⏳ | Detailed analytics |
| `/sponsor/bank-accounts` | ⏳ | Bank management |
| `/sponsor/credits` | ⏳ | Credit management |
| `/sponsor/documents` | ⏳ | Document management |
| `/sponsor/help` | ⏳ | Help section |
| `/sponsor/kyc` | ⏳ | KYC flow |
| `/sponsor/transactions` | ⏳ | Transaction history |

#### University Dashboard (6/18 complete)
| Page | Status | Notes |
|------|--------|-------|
| `/university` | ✅ | Dashboard |
| `/university/applications` | ✅ | Application management |
| `/university/settings/*` | ✅ | Settings pages |
| `/university/analytics` | ⏳ | Analytics dashboard |
| `/university/api` | ⏳ | API management |
| `/university/help` | ⏳ | Help section |
| `/university/import` | ⏳ | Bulk import |
| `/university/programs` | ⏳ | Program management |
| `/university/reports` | ⏳ | Report generation |
| `/university/students` | ⏳ | Student directory |
| `/university/team` | ⏳ | Team management |
| `/university/verifications` | ⏳ | Manual verification |

#### Partner Portal (0/7 complete) - NEW
| Page | Status | Notes |
|------|--------|-------|
| `/partner` | ⏳ | Dashboard |
| `/partner/analytics` | ⏳ | Usage analytics |
| `/partner/api-keys` | ⏳ | API key management |
| `/partner/webhooks` | ⏳ | Webhook configuration |
| `/partner/sandbox` | ⏳ | Testing environment |
| `/partner/settings` | ⏳ | Configuration |
| `/partner/team` | ⏳ | Team management |

### Public/Marketing Pages ✅ COMPLETE
| Page | Status | Notes |
|------|--------|-------|
| `/` | ✅ | Landing page |
| `/login` | ✅ | Auth |
| `/signup` | ✅ | Auth |
| `/pricing` | ✅ | Pricing page |
| `/about` | ✅ | About page |
| `/contact` | ✅ | Contact page |
| `/blog` | ✅ | Blog system + RSS |
| `/docs` | ✅ | Documentation |
| `/faq` | ✅ | FAQ section |
| `/how-it-works` | ✅ | Product walkthrough |
| `/solutions` | ✅ | Use cases |
| `/status` | ✅ | System status |
| `/privacy` | ✅ | Privacy policy |
| `/terms` | ✅ | Terms of service |
| `/certificate/[id]` | ✅ | Certificate view |
| `/credential/[id]` | ✅ | Credential view |
| `/attest/[token]` | ✅ | Public attestation |
| `/packet/[token]` | ✅ | Credential packet |
| `/verify/[token]` | ✅ | Public verification |

---

## TypeScript/Lint Status

**Total Errors**: 0 ✅ (as of Jan 5, 2026)

```bash
npx tsc --noEmit  # ✅ Passes
npx eslint .      # ✅ Passes
```

---

## IMPLEMENTATION PHASES

### Phase A: TypeScript Errors ✅ COMPLETE
**Priority**: P0 | **Completed**: January 5, 2026

Fixed all TypeScript compilation errors across the codebase:
- [x] Reduced errors from ~301 to 0
- [x] `npx tsc --noEmit` passes
- [x] `npm run lint` passes
- [x] `npm run build` completes successfully

### Phase 1: Payment & Credit Foundation ⏳
**Priority**: P0 | **Estimated**: 1-2 weeks

**Domain Layer:**
- [ ] Payment aggregate (payment.ts)
- [ ] Subscription aggregate (subscription.ts)
- [ ] Credit value objects (credit-amount.ts, plan-tier.ts)
- [ ] Payment events (PaymentCompleted, SubscriptionActivated, etc.)

**Infrastructure:**
- [ ] PayStack client (paystack-client.ts)
- [ ] PayStack adapter (IPaymentGateway)
- [ ] Webhook handler (signature verification)

**API Routes:**
- [ ] POST `/api/v2/payments` - Initialize payment
- [ ] GET `/api/v2/payments/verify` - Verify payment
- [ ] POST `/api/v2/payments/webhook` - PayStack webhooks
- [ ] GET/POST `/api/v2/subscriptions` - Subscription management
- [ ] GET `/api/v2/credits/packages` - Available packages

**Frontend:**
- [ ] `/student/credits` - Credit purchase page
- [ ] `/student/transactions` - Transaction history
- [ ] Payment method settings

### Phase 2: Banking Integration ⏳
**Priority**: P0 | **Estimated**: 1 week

**Domain Layer:**
- [ ] BankAccount aggregate
- [ ] ConnectionStatus value object
- [ ] Banking events (AccountLinked, StatementFetched)

**Infrastructure:**
- [ ] Mono client
- [ ] Statement analyzer
- [ ] Mono webhook handler

**API Routes:**
- [ ] POST `/api/v2/banking/link` - Exchange auth code
- [ ] GET `/api/v2/banking/accounts` - List accounts
- [ ] GET `/api/v2/banking/accounts/[id]/transactions` - Transactions
- [ ] POST `/api/v2/banking/accounts/[id]/statement` - Generate statement

**Frontend:**
- [ ] Mono Connect widget integration
- [ ] `/student/bank-accounts` page
- [ ] `/sponsor/bank-accounts` page

### Phase 3: Identity Verification ⏳
**Priority**: P0 | **Estimated**: 1 week

**Infrastructure:**
- [ ] Dojah client
- [ ] BVN verification adapter
- [ ] NIN verification adapter
- [ ] Liveness check integration
- [ ] Face matching integration

**API Routes:**
- [ ] POST `/api/v2/identity/verify-bvn`
- [ ] POST `/api/v2/identity/verify-nin`
- [ ] POST `/api/v2/identity/liveness`
- [ ] POST `/api/v2/identity/face-match`

**Frontend:**
- [ ] `/student/kyc` - KYC wizard
- [ ] `/sponsor/kyc` - Sponsor KYC
- [ ] Selfie capture component
- [ ] Document upload with preview

### Phase 4: Auth Enhancements ⏳
**Priority**: P1 | **Estimated**: 1 week

**Domain Layer:**
- [ ] BackupCode value object
- [ ] TrustedDevice value object
- [ ] Auth events (2FAEnabled, BackupCodeUsed, DeviceTrusted)

**Infrastructure:**
- [ ] Extend TOTP service with backup codes
- [ ] Device trust service
- [ ] Session tracker

**API Routes:**
- [ ] POST `/api/v2/auth/2fa/setup`
- [ ] POST `/api/v2/auth/2fa/verify`
- [ ] POST `/api/v2/auth/2fa/disable`
- [ ] GET/POST `/api/v2/auth/2fa/backup-codes`
- [ ] GET/DELETE `/api/v2/auth/sessions`
- [ ] GET/DELETE `/api/v2/auth/devices`

**Frontend:**
- [ ] 2FA setup wizard
- [ ] Backup codes display/regenerate
- [ ] Session management UI
- [ ] Trusted devices list

### Phase 5: Fraud Detection ⏳
**Priority**: P1 | **Estimated**: 1 week

**Domain Layer:**
- [ ] FraudSignal aggregate
- [ ] FraudScore, RiskLevel value objects
- [ ] Fraud events (FraudDetected, SignalReviewed)

**Infrastructure:**
- [ ] AI fraud detector (Claude-based)
- [ ] Behavioral analyzer
- [ ] Network analyzer (cross-user)
- [ ] Composite scorer

**API Routes:**
- [ ] GET `/api/v2/admin/fraud/queue`
- [ ] GET/POST `/api/v2/admin/fraud/[id]`
- [ ] GET `/api/v2/admin/fraud/stats`

**Frontend:**
- [ ] `/admin/fraud` - Fraud queue page
- [ ] Signal review interface
- [ ] Fraud analytics dashboard

### Phase 6: Email System ⏳
**Priority**: P2 | **Estimated**: 1 week

**Infrastructure:**
- [ ] Base email template (branding, header, footer)
- [ ] Payment templates (17)
- [ ] Sharing templates (6)
- [ ] Security templates (3)
- [ ] Admin templates (fraud alert)
- [ ] Template renderer (React Email)

**API Routes:**
- [ ] GET/POST `/api/v2/admin/emails/templates`
- [ ] POST `/api/v2/admin/emails/preview`
- [ ] POST `/api/v2/admin/emails/test`
- [ ] GET `/api/v2/admin/emails/analytics`

**Frontend:**
- [ ] `/admin/emails` - Template management
- [ ] Email preview component
- [ ] Analytics dashboard

### Phase 7: Admin Dashboard Completion ⏳
**Priority**: P2 | **Estimated**: 2 weeks

Using **frontend-design skill** for new pages:
- [ ] `/admin/agents` - AI agent management
- [ ] `/admin/content` - CMS
- [ ] `/admin/credits` - Credit management
- [ ] `/admin/features` - Feature flags
- [ ] `/admin/institutions` - University management
- [ ] `/admin/notifications` - System notifications
- [ ] `/admin/platform` - Integrations
- [ ] `/admin/revenue` - Revenue analytics
- [ ] `/admin/sso` - SSO configuration
- [ ] `/admin/support` - Support tickets
- [ ] `/admin/transactions` - Financial transactions

### Phase 8: Dashboard Completions ⏳
**Priority**: P2 | **Estimated**: 2 weeks

**Student Dashboard:**
- [ ] `/student/applications` - University applications
- [ ] `/student/certificates` - Certificate management
- [ ] `/student/credentials` - Credential packets
- [ ] `/student/explore` - University discovery
- [ ] `/student/referrals` - Referral program
- [ ] `/student/sponsors` - Sponsor management

**Sponsor Dashboard:**
- [ ] `/sponsor/analytics` - Detailed analytics
- [ ] `/sponsor/documents` - Document management
- [ ] `/sponsor/help` - Help section
- [ ] `/sponsor/transactions` - Transaction history

**University Dashboard:**
- [ ] `/university/analytics` - Analytics
- [ ] `/university/api` - API management
- [ ] `/university/help` - Help section
- [ ] `/university/import` - Bulk import
- [ ] `/university/programs` - Program management
- [ ] `/university/reports` - Report generation
- [ ] `/university/students` - Student directory
- [ ] `/university/team` - Team management

### Phase 9: Partner Portal ⏳
**Priority**: P3 | **Estimated**: 1-2 weeks

**Domain Layer:**
- [ ] Partner aggregate
- [ ] ApiKey value object
- [ ] WebhookConfig value object

**Frontend (frontend-design skill):**
- [ ] `/partner` - Dashboard
- [ ] `/partner/analytics` - Usage analytics
- [ ] `/partner/api-keys` - API key management
- [ ] `/partner/webhooks` - Webhook configuration
- [ ] `/partner/sandbox` - Testing environment
- [ ] `/partner/settings` - Configuration
- [ ] `/partner/team` - Team management

### Phase 10: Public & Marketing ✅ COMPLETE
**Priority**: P3 | **Completed**: January 5, 2026

All marketing and public pages implemented:
- [x] `/blog` + RSS feed
- [x] `/docs` - Documentation
- [x] `/faq` - FAQ section
- [x] `/how-it-works` - Product walkthrough
- [x] `/solutions` - Use cases
- [x] `/status` - System status
- [x] `/privacy`, `/terms` - Legal pages
- [x] `/certificate/[id]` - Certificate view
- [x] `/credential/[id]` - Credential view
- [x] `/attest/[token]` - Public attestation
- [x] `/packet/[token]` - Credential packet

### Phase 11: Testing & QA ⏳
**Priority**: P0 (ongoing) | **Estimated**: Continuous

**Test Structure:**
```
tests/
├── unit/
│   ├── domain/           # Entity, VO, aggregate tests
│   └── application/      # Command, query handler tests
├── integration/
│   ├── api/              # API route tests
│   └── infrastructure/   # Repository, service tests
└── e2e/
    └── flows/            # Complete user journey tests
```

**Coverage Targets:**
- Domain layer: 90%+
- Application layer: 85%+
- API routes: 80%+
- E2E critical paths: 100%

---

## Database Migrations Required

```sql
-- Phase 1: Payments
CREATE TABLE payment_transactions (...);
CREATE TABLE subscriptions (...);
CREATE TABLE credit_packages (...);
CREATE TABLE verification_debits (...);
ALTER TABLE profiles ADD wallet_balance BIGINT DEFAULT 0;
ALTER TABLE profiles ADD free_verifications_remaining INT DEFAULT 3;

-- Phase 2: Banking
CREATE TABLE bank_accounts (...);
ALTER TABLE profiles ADD bank_connected BOOLEAN DEFAULT FALSE;

-- Phase 3: Identity
CREATE TABLE identity_verifications (...);
ALTER TABLE profiles ADD bvn_verified BOOLEAN DEFAULT FALSE;
ALTER TABLE profiles ADD nin_verified BOOLEAN DEFAULT FALSE;

-- Phase 5: Fraud
CREATE TABLE fraud_signals (...);
ALTER TABLE verifications ADD fraud_score INT;
ALTER TABLE verifications ADD risk_level TEXT;

-- Phase 9: Partner
CREATE TABLE partners (...);
CREATE TABLE partner_api_keys (...);
CREATE TABLE partner_webhooks (...);
```

---

## Architecture Decisions

| Decision | Choice | Status |
|----------|--------|--------|
| CQRS Pattern | Full CQRS with Mediator | ✅ Implemented |
| Event Handling | Domain events + Infrastructure handlers | ✅ Implemented |
| Repository Pattern | Interface in Domain, Impl in Infrastructure | ✅ Implemented |
| Type Generation | Supabase CLI → Domain mappers | ✅ Working |
| API Response | Standardized `ApiResult<T>` | ✅ Implemented |
| Authentication | Supabase Auth + custom session | ✅ Implemented |
| Form Handling | React Hook Form + Zod | ✅ Implemented |
| State Management | React Query (minimal client state) | ✅ Implemented |
| Frontend Style | Hybrid (frontend-design + existing) | ✅ Decided |
| Testing | Full coverage (unit + integration + E2E) | ⏳ In progress |

---

## Success Criteria

- [x] `npx tsc --noEmit` passes with zero errors ✅
- [x] `npm run lint` passes with zero warnings ✅
- [x] `npm run build` completes successfully ✅
- [x] Student dashboard with real API hooks ✅
- [x] Sponsor dashboard with real API hooks ✅
- [x] University applications with real API hooks ✅
- [ ] Admin dashboard complete
- [ ] Partner portal complete
- [ ] All 5 integrations working (PayStack, Mono, Dojah, Resend, Termii)
- [x] Type safety from database to UI components ✅
- [ ] All bounded contexts fully implemented
- [x] Event infrastructure working end-to-end ✅
- [x] External services configured ✅
- [x] Marketing/public pages complete ✅
- [ ] Test coverage meets targets

---

## Quick Reference

**Current Priority (Phase 1-3):**
1. PayStack payment integration
2. Mono bank integration
3. Dojah identity verification
4. Credit/wallet system

**Skills to Use:**
- `frontend-design` - New admin pages, marketing pages, partner portal
- `code-review` - Review each phase implementation

**File Locations:**

| Purpose | Location |
|---------|----------|
| Domain Layer | `src/domain/` |
| Application Layer | `src/application/` |
| Infrastructure Layer | `src/infrastructure/` |
| Interface Layer | `src/interface/` + `src/app/` |
| API Routes | `src/app/api/v2/` |
| UI Components | `src/interface/components/` |
| Supabase Types | `src/lib/supabase/database.types.ts` |
| Documentation | `docs/` |
| Tests | `tests/` |

---

## Recent Additions (January 5, 2026)

| Addition | Description |
|----------|-------------|
| **Test Configuration** | Jest/Vitest setup with proper TypeScript support |
| **Environment Validation** | Zod-based env validation (`src/lib/env.ts`) |
| **Lighthouse CI** | Performance monitoring and CI integration |
| **Marketing Pages** | Complete set: blog, docs, FAQ, how-it-works, solutions, status, privacy, terms |
| **Public Pages** | Certificate view, credential view, attestation, packet, verification pages |
