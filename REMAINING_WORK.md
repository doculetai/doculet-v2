# Doculet V2 - Remaining Work Summary

**Generated:** January 2026  
**Based on:** PLAN.md, IMPLEMENTATION_PLAN.md, DDD-IMPLEMENTATION-PLAN.md, MISSING_PAGES_FINAL.md

---

## 🎯 CRITICAL PRIORITY (P0) - Must Complete Before Launch

### 1. Fix TypeScript Errors (~50 errors)

**Files Affected:**
- `src/app/(dashboard)/admin/notifications/page.tsx` - Missing imports (`Clock`, `Filter`)
- `src/app/(dashboard)/admin/payments/page.tsx` - Type mismatches
- `src/app/(dashboard)/admin/platform/page.tsx` - Intent type issues
- `src/app/(dashboard)/admin/security/page.tsx` - Unused imports
- `src/app/(dashboard)/admin/settings/page.tsx` - Unused imports
- `src/app/(dashboard)/admin/universities/page.tsx` - Type mismatches
- `src/app/(dashboard)/admin/users/[id]/page.tsx` - Variable name issues
- `src/app/(dashboard)/partner/layout.tsx` - Missing database columns, type issues
- `src/app/(dashboard)/sponsor/disbursements/page.tsx` - Type mismatches
- `src/app/(dashboard)/sponsor/kyc/page.tsx` - Unused imports

**Estimated Time:** 2-3 hours

---

### 2. PayStack Payment Integration

**Domain Layer:**
- [ ] Payment aggregate enhancements
- [ ] Subscription aggregate enhancements
- [ ] Credit value objects
- [ ] Payment events

**Infrastructure:**
- [ ] PayStack client (`src/infrastructure/services/paystack/paystack-client.ts`)
- [ ] PayStack adapter (IPaymentGateway)
- [ ] Webhook handler (signature verification)

**API Routes:**
- [ ] POST `/api/v2/payments` - Initialize payment
- [ ] GET `/api/v2/payments/verify` - Verify payment
- [ ] POST `/api/v2/payments/webhook` - PayStack webhooks
- [ ] GET/POST `/api/v2/subscriptions` - Subscription management (partially done)
- [ ] GET `/api/v2/credits/packages` - Available packages

**Frontend:**
- [ ] `/student/credits` - Credit purchase page (page exists, needs API integration)
- [ ] Payment method settings
- [ ] Transaction history enhancements

**Database Migrations:**
- [ ] `payment_transactions` table
- [ ] `subscriptions` table
- [ ] `credit_packages` table
- [ ] `verification_debits` table
- [ ] Add `wallet_balance` to profiles
- [ ] Add `free_verifications_remaining` to profiles

**Estimated Time:** 1-2 weeks

---

### 3. Complete Mono Banking Integration

**Current Status:** Partially implemented (API routes exist, but Mono client needs completion)

**Infrastructure:**
- [ ] Complete Mono client (`src/infrastructure/services/mono/mono-client.ts`)
- [ ] Mono Connect widget integration
- [ ] Statement analyzer
- [ ] Mono webhook handler

**API Routes:** ✅ Mostly done, needs testing
- [x] POST `/api/v2/banking/link` - Exchange auth code
- [x] GET `/api/v2/banking/accounts` - List accounts
- [x] GET `/api/v2/banking/accounts/[id]/transactions` - Transactions
- [x] POST `/api/v2/banking/accounts/[id]/statement` - Generate statement

**Frontend:** ✅ Pages exist, needs API integration
- [x] `/student/bank-accounts` page
- [x] `/sponsor/bank-accounts` page

**Database Migrations:**
- [x] `bank_accounts` table (likely exists)
- [ ] Add `bank_connected` to profiles

**Estimated Time:** 1 week

---

### 4. Identity Verification (Dojah) - Complete Integration

**Current Status:** Dojah client exists, but API routes missing

**Infrastructure:**
- [x] Dojah client (ported from doculet-fresh)
- [ ] BVN verification adapter
- [ ] NIN verification adapter
- [ ] Liveness check integration
- [ ] Face matching integration

**API Routes:**
- [ ] POST `/api/v2/identity/verify-bvn`
- [ ] POST `/api/v2/identity/verify-nin`
- [ ] POST `/api/v2/identity/liveness`
- [ ] POST `/api/v2/identity/face-match`

**Frontend:** ✅ Pages exist
- [x] `/student/kyc` - KYC wizard
- [x] `/sponsor/kyc` - Sponsor KYC
- [ ] Selfie capture component
- [ ] Document upload with preview

**Database Migrations:**
- [x] `identity_verifications` table (likely exists)
- [ ] Add `bvn_verified` to profiles
- [ ] Add `nin_verified` to profiles

**Estimated Time:** 1 week

---

### 5. Event Infrastructure

**Current Status:** Domain events defined but not fully processed

**Missing Components:**
- [ ] Event Store (persist domain events)
- [ ] Event Bus (async dispatch)
- [ ] Event Handlers Registry
- [ ] Outbox Pattern (guarantee delivery)
- [ ] Dead Letter Queue (handle failures)

**Infrastructure:**
- [ ] Fix event handlers (41 TS errors)
- [ ] Implement event dispatcher
- [ ] Add Inngest event handlers

**Estimated Time:** 1 week

---

## 🔴 HIGH PRIORITY (P1) - Should Complete Soon

### 6. Fraud Detection Domain

**Domain Layer:**
- [ ] FraudSignal aggregate
- [ ] FraudScore value object
- [ ] RiskLevel value object
- [ ] Fraud events (FraudDetected, SignalReviewed)

**Infrastructure:**
- [ ] AI fraud detector (Claude-based)
- [ ] Behavioral analyzer
- [ ] Network analyzer (cross-user)
- [ ] Composite scorer

**API Routes:**
- [x] GET `/api/v2/admin/fraud/queue` (exists)
- [ ] GET/POST `/api/v2/admin/fraud/[id]`
- [ ] GET `/api/v2/admin/fraud/stats`

**Frontend:**
- [x] `/admin/fraud` - Fraud queue page (exists)
- [ ] Signal review interface enhancements
- [ ] Fraud analytics dashboard

**Database Migrations:**
- [ ] `fraud_signals` table
- [ ] Add `fraud_score` to verifications
- [ ] Add `risk_level` to verifications

**Estimated Time:** 1 week

---

### 7. Email System Enhancement

**Current Status:** Resend integration exists, but template system needs work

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
- [x] `/admin/emails` - Template management (page exists)
- [ ] Email preview component
- [ ] Analytics dashboard

**Estimated Time:** 1 week

---

### 8. Background Jobs (Inngest)

**Current Status:** Inngest configured, but functions not implemented

**Missing Functions:**
- [ ] Document analysis pipeline
- [ ] OCR processing
- [ ] Email sending
- [ ] Notification sending
- [ ] Verification expiration
- [ ] Report generation
- [ ] Cleanup jobs

**Infrastructure:**
- [ ] Inngest function handlers
- [ ] Job monitoring
- [ ] Failed job retry logic

**Estimated Time:** 1-2 weeks

---

### 9. Test Coverage

**Current Status:** ~25% coverage

**Targets:**
- Domain layer: 90%+ (currently ~30%)
- Application layer: 85%+ (currently ~20%)
- API routes: 80%+ (currently ~10%)
- E2E critical paths: 100% (currently ~5%)

**Missing Tests:**
- [ ] Domain entity tests
- [ ] Value object tests
- [ ] Command handler tests
- [ ] Query handler tests
- [ ] API route tests
- [ ] Integration tests
- [ ] E2E user journey tests

**Estimated Time:** 2-3 weeks

---

## 🟡 MEDIUM PRIORITY (P2) - Nice to Have

### 10. Partner Portal Pages

**Current Status:** Layout exists, but pages missing

**Missing Pages:**
- [ ] `/partner` - Dashboard
- [ ] `/partner/analytics` - Usage analytics
- [ ] `/partner/api-keys` - API key management
- [ ] `/partner/webhooks` - Webhook configuration
- [ ] `/partner/sandbox` - Testing environment
- [ ] `/partner/settings` - Configuration
- [ ] `/partner/team` - Team management

**Domain Layer:**
- [ ] Partner aggregate
- [ ] ApiKey value object
- [ ] WebhookConfig value object

**Database Migrations:**
- [ ] `partners` table
- [ ] `partner_api_keys` table
- [ ] `partner_webhooks` table

**Estimated Time:** 1-2 weeks

---

### 11. Blog System

**Missing Pages:**
- [ ] `/blog` - Blog index
- [ ] `/blog/[slug]` - Individual blog posts
- [ ] RSS feed

**Infrastructure:**
- [ ] Blog post storage
- [ ] Markdown rendering
- [ ] RSS generation

**Estimated Time:** 1 week

---

### 12. Help Center

**Missing Pages:**
- [ ] `/help` - Help center
- [ ] `/help/kyc` - KYC help

**Components:**
- [ ] Help widget
- [ ] Help modal with search
- [ ] Article viewer
- [ ] Contact form

**Estimated Time:** 1 week

---

### 13. Credit Domain

**Domain Layer:**
- [ ] Credit aggregate
- [ ] CreditPackage value object
- [ ] CreditTransaction value object

**Infrastructure:**
- [ ] Credit service
- [ ] Package repository

**Estimated Time:** 1 week

---

## 🟢 LOW PRIORITY (P3) - Future Enhancements

### 14. Command Palette

**Components:**
- [ ] CommandPalette component
- [ ] Navigation commands
- [ ] Document search commands
- [ ] User search commands (admin)
- [ ] Action commands

**Estimated Time:** 1 week

---

### 15. Status Page Enhancement

**Current Status:** Basic page exists

**Enhancements:**
- [ ] Incident history
- [ ] Subscribe to updates
- [ ] Uptime charts
- [ ] Service status monitoring

**Estimated Time:** 1 week

---

### 16. Additional Marketing Pages

**Missing Pages:**
- [ ] `/careers` - Careers page
- [ ] `/press` - Press/media page

**Estimated Time:** 2-3 days

---

## 📊 SUMMARY BY PRIORITY

### P0 - Critical (Must Complete Before Launch)
1. Fix TypeScript errors (~50 errors) - **2-3 hours**
2. PayStack integration - **1-2 weeks**
3. Complete Mono integration - **1 week**
4. Identity verification API routes - **1 week**
5. Event infrastructure - **1 week**

**Total P0 Time:** ~5-6 weeks

### P1 - High Priority (Should Complete Soon)
6. Fraud detection domain - **1 week**
7. Email system enhancement - **1 week**
8. Background jobs - **1-2 weeks**
9. Test coverage - **2-3 weeks**

**Total P1 Time:** ~5-7 weeks

### P2 - Medium Priority (Nice to Have)
10. Partner portal pages - **1-2 weeks**
11. Blog system - **1 week**
12. Help center - **1 week**
13. Credit domain - **1 week**

**Total P2 Time:** ~4-5 weeks

### P3 - Low Priority (Future)
14. Command palette - **1 week**
15. Status page enhancement - **1 week**
16. Additional marketing pages - **2-3 days**

**Total P3 Time:** ~2-3 weeks

---

## 🎯 RECOMMENDED IMPLEMENTATION ORDER

### Sprint 1 (Week 1): Critical Fixes
- Fix TypeScript errors
- Complete PayStack integration
- Complete Mono integration

### Sprint 2 (Week 2-3): Core Features
- Identity verification API routes
- Event infrastructure
- Background jobs

### Sprint 3 (Week 4-5): Enhancements
- Fraud detection domain
- Email system enhancement
- Test coverage (start)

### Sprint 4 (Week 6-7): Testing & Polish
- Complete test coverage
- Partner portal (if needed)
- Help center

### Sprint 5 (Week 8+): Future Features
- Blog system
- Command palette
- Status page enhancements

---

## 📈 COMPLETION METRICS

| Category | Current | Target | Gap |
|----------|---------|--------|-----|
| **TypeScript Errors** | ~50 | 0 | 50 |
| **API Routes** | 155+ | 200+ | ~45 |
| **Dashboard Pages** | 77+ | 77+ | 0 ✅ |
| **Domain Contexts** | 8+ | 10+ | 2 |
| **Integrations** | 3 | 5 | 2 |
| **Test Coverage** | ~25% | 80%+ | ~55% |
| **Event Infrastructure** | Partial | Complete | ~50% |

**Overall Completion:** ~75%

---

**Last Updated:** January 2026  
**Next Review:** After Sprint 1 completion

