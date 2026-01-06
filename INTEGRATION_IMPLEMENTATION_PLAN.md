# Integration Implementation Plan - PayStack, Mono, Identity Verification

**Architecture:** DDD + Clean Architecture  
**Date:** January 2026  
**Estimated Time:** 3-4 weeks

---

## Overview

This document outlines the implementation plan for three critical integrations:
1. **PayStack Payment Integration** (1-2 weeks)
2. **Mono Banking Integration** (1 week) - Complete existing implementation
3. **Identity Verification API Routes** (1 week) - Add missing routes

---

## 1. PAYSTACK PAYMENT INTEGRATION

### Current Status
- ✅ PayStack client exists (`src/infrastructure/services/paystack/paystack-client.ts`)
- ✅ PayStack adapter exists (`src/infrastructure/services/paystack/paystack-adapter.ts`)
- ✅ Domain aggregates exist (Subscription, Transaction, Wallet)
- ✅ Domain value objects exist (PaymentReference, SubscriptionPlan, etc.)
- ✅ Webhook handler exists (`src/app/api/webhooks/paystack/route.ts`)
- ❌ Missing: `/api/v2/payments` routes
- ❌ Missing: Payment aggregate (needs enhancement)
- ❌ Missing: Database migrations for payment transactions

### Implementation Steps

#### Phase 1.1: Domain Layer Enhancements

**File:** `src/domain/payment/aggregates/payment.ts` (CREATE)
- Payment aggregate root
- Payment status state machine
- Payment methods (card, bank_transfer, etc.)
- Payment events (PaymentInitiated, PaymentCompleted, PaymentFailed, PaymentRefunded)

**File:** `src/domain/payment/value-objects/payment-method.ts` (CREATE)
- PaymentMethod value object
- Supported methods enum

**File:** `src/domain/payment/events/payment-events.ts` (CREATE)
- PaymentInitiatedEvent
- PaymentCompletedEvent
- PaymentFailedEvent
- PaymentRefundedEvent
- PaymentVerifiedEvent

#### Phase 1.2: Application Layer

**Commands:**
- `src/application/payment/commands/initialize-payment.ts` (CREATE)
- `src/application/payment/commands/verify-payment.ts` (CREATE)
- `src/application/payment/commands/refund-payment.ts` (CREATE)

**Queries:**
- `src/application/payment/queries/get-payment-by-reference.ts` (CREATE)
- `src/application/payment/queries/get-user-payments.ts` (CREATE)

**DTOs:**
- `src/application/payment/dto/payment-dto.ts` (CREATE)

#### Phase 1.3: Infrastructure Layer

**Repository:**
- `src/infrastructure/persistence/supabase/payment-repository.ts` (CREATE)
- `src/infrastructure/persistence/mappers/payment-mapper.ts` (CREATE)

**Service:**
- Enhance `src/infrastructure/services/paystack/paystack-adapter.ts` (if needed)

#### Phase 1.4: API Routes

**Routes:**
- `src/app/api/v2/payments/route.ts` (CREATE)
  - POST `/api/v2/payments` - Initialize payment
  - GET `/api/v2/payments` - List user payments
  
- `src/app/api/v2/payments/[reference]/route.ts` (CREATE)
  - GET `/api/v2/payments/[reference]` - Get payment by reference
  
- `src/app/api/v2/payments/[reference]/verify/route.ts` (CREATE)
  - POST `/api/v2/payments/[reference]/verify` - Verify payment
  
- `src/app/api/v2/payments/[reference]/refund/route.ts` (CREATE)
  - POST `/api/v2/payments/[reference]/refund` - Refund payment

**Webhook:**
- Enhance `src/app/api/webhooks/paystack/route.ts` (already exists, verify completeness)

#### Phase 1.5: Database Migrations

**File:** `supabase/migrations/[timestamp]_create_payment_tables.sql` (CREATE)
- `payment_transactions` table
- Indexes
- RLS policies

#### Phase 1.6: Frontend Integration Points

**Pages to enhance:**
- `/student/credits` - Add PayStack checkout
- `/student/wallet` - Show payment history
- Payment method settings (if needed)

---

## 2. MONO BANKING INTEGRATION

### Current Status
- ✅ Mono client exists (`src/infrastructure/services/mono/mono-client.ts`)
- ✅ Mono adapter exists (`src/infrastructure/services/mono/mono-adapter.ts`)
- ✅ Banking domain exists (`src/domain/banking/`)
- ✅ API routes exist (`/api/v2/banking/*`)
- ✅ Frontend pages exist (`/student/bank-accounts`, `/sponsor/bank-accounts`)
- ⚠️ Need to verify completeness and test

### Implementation Steps

#### Phase 2.1: Verify Existing Implementation

**Check:**
- [ ] Mono client methods completeness
- [ ] Mono adapter methods completeness
- [ ] API routes completeness
- [ ] Error handling
- [ ] Webhook handling (if needed)

#### Phase 2.2: Enhancements (if needed)

**Infrastructure:**
- Statement parser (`src/infrastructure/banking/statement-parser.ts`)
- Transaction categorizer (`src/infrastructure/banking/transaction-categorizer.ts`)
- Balance analyzer (`src/infrastructure/banking/balance-analyzer.ts`)

**Domain:**
- Enhance BankAccount aggregate if needed
- Add banking events if missing

#### Phase 2.3: Testing

- [ ] Test Mono Connect widget integration
- [ ] Test account linking flow
- [ ] Test balance sync
- [ ] Test statement fetching

---

## 3. IDENTITY VERIFICATION API ROUTES

### Current Status
- ✅ Dojah client exists (`src/infrastructure/services/dojah/dojah-client.ts`)
- ✅ Dojah adapter exists (`src/infrastructure/services/dojah/dojah-adapter.ts`)
- ✅ Domain aggregate exists (`src/domain/identity/aggregates/identity-verification.ts`)
- ✅ Application commands exist (`src/application/identity/commands/*`)
- ✅ Application queries exist (`src/application/identity/queries/*`)
- ❌ Missing: `/api/v2/identity` routes

### Implementation Steps

#### Phase 3.1: API Routes

**Routes:**
- `src/app/api/v2/identity/verify-bvn/route.ts` (CREATE)
  - POST `/api/v2/identity/verify-bvn` - Verify BVN
  
- `src/app/api/v2/identity/verify-nin/route.ts` (CREATE)
  - POST `/api/v2/identity/verify-nin` - Verify NIN
  
- `src/app/api/v2/identity/liveness/route.ts` (CREATE)
  - POST `/api/v2/identity/liveness` - Liveness check
  
- `src/app/api/v2/identity/face-match/route.ts` (CREATE)
  - POST `/api/v2/identity/face-match` - Face matching

**Validation Schemas:**
- Add to `src/app/api/v2/_shared/validation.ts`

#### Phase 3.2: Frontend Integration

**Pages to enhance:**
- `/student/kyc` - Add API calls
- `/sponsor/kyc` - Add API calls
- Selfie capture component (if needed)

---

## 4. FRONTEND PARALLEL WORK PLAN

### Frontend Agent Tasks (Can be done in parallel)

#### Agent 1: Payment Integration Frontend
**Tasks:**
- Enhance `/student/credits` page with PayStack checkout
- Add payment method selection UI
- Add payment history to `/student/wallet`
- Add payment status indicators
- Add refund request UI (if needed)

**Files:**
- `src/app/(dashboard)/student/credits/page.tsx`
- `src/app/(dashboard)/student/wallet/page.tsx`
- `src/interface/components/payments/PayStackCheckout.tsx` (CREATE)
- `src/interface/components/payments/PaymentHistory.tsx` (CREATE)

#### Agent 2: Banking Integration Frontend
**Tasks:**
- Enhance Mono Connect widget integration
- Add bank account linking UI
- Add balance display components
- Add statement viewer
- Add sync status indicators

**Files:**
- `src/app/(dashboard)/student/bank-accounts/page.tsx`
- `src/app/(dashboard)/sponsor/bank-accounts/page.tsx`
- `src/interface/components/banking/MonoConnectButton.tsx` (CREATE)
- `src/interface/components/banking/BankAccountCard.tsx` (CREATE)
- `src/interface/components/banking/StatementViewer.tsx` (CREATE)

#### Agent 3: Identity Verification Frontend
**Tasks:**
- Enhance KYC wizard with API integration
- Add selfie capture component
- Add document upload with preview
- Add verification status display
- Add verification history

**Files:**
- `src/app/(dashboard)/student/kyc/page.tsx`
- `src/app/(dashboard)/sponsor/kyc/page.tsx`
- `src/interface/components/identity/SelfieCapture.tsx` (CREATE)
- `src/interface/components/identity/DocumentUpload.tsx` (CREATE)
- `src/interface/components/identity/VerificationStatus.tsx` (CREATE)

---

## 5. IMPLEMENTATION ORDER

### Week 1: PayStack Integration
1. Day 1-2: Domain layer (Payment aggregate, events, value objects)
2. Day 3-4: Application layer (commands, queries, DTOs)
3. Day 5: Infrastructure (repository, mapper)
4. Day 6-7: API routes + Database migrations

### Week 2: PayStack Frontend + Mono Verification
1. Day 1-3: PayStack frontend integration
2. Day 4-5: Mono integration verification and enhancements
3. Day 6-7: Testing and bug fixes

### Week 3: Identity Verification
1. Day 1-2: Identity API routes
2. Day 3-4: Frontend integration
3. Day 5: Testing
4. Day 6-7: Documentation and polish

---

## 6. TESTING CHECKLIST

### PayStack Integration
- [ ] Payment initialization
- [ ] Payment verification
- [ ] Payment refund
- [ ] Webhook handling
- [ ] Error handling
- [ ] Edge cases (duplicate payments, expired references)

### Mono Integration
- [ ] Account linking
- [ ] Balance sync
- [ ] Statement fetching
- [ ] Re-authorization flow
- [ ] Error handling

### Identity Verification
- [ ] BVN verification
- [ ] NIN verification
- [ ] Liveness check
- [ ] Face matching
- [ ] Error handling
- [ ] Rate limiting

---

## 7. ENVIRONMENT VARIABLES

### Required
```env
# PayStack
PAYSTACK_SECRET_KEY=sk_test_...
PAYSTACK_PUBLIC_KEY=pk_test_...
PAYSTACK_WEBHOOK_SECRET=whsec_...

# Mono
MONO_SECRET_KEY=mono_sk_...
MONO_PUBLIC_KEY=mono_pk_...

# Dojah
DOJAH_APP_ID=...
DOJAH_API_KEY=...
```

---

## 8. SUCCESS CRITERIA

### PayStack
- ✅ Users can initialize payments
- ✅ Payments can be verified
- ✅ Webhooks are processed correctly
- ✅ Refunds work
- ✅ Payment history is accessible

### Mono
- ✅ Users can link bank accounts
- ✅ Balances sync correctly
- ✅ Statements can be fetched
- ✅ Re-authorization works

### Identity Verification
- ✅ BVN verification works
- ✅ NIN verification works
- ✅ Liveness check works
- ✅ Face matching works
- ✅ Verification status is tracked

---

**Last Updated:** January 2026

