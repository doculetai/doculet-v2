# Frontend Agent Tasks - Parallel Implementation Plan

**Architecture:** DDD + Clean Architecture  
**Date:** January 2026

This document outlines frontend tasks that can be implemented in parallel by multiple agents.

---

## 🎯 AGENT 1: PAYMENT INTEGRATION FRONTEND

### Objective
Integrate PayStack payment flow into the frontend, allowing users to purchase credits and manage payments.

### Tasks

#### 1. PayStack Checkout Component
**File:** `src/interface/components/payments/PayStackCheckout.tsx` (CREATE)

**Features:**
- Payment amount input
- Email pre-filled from user profile
- Payment method selection (card, bank transfer, etc.)
- PayStack inline JS integration
- Loading states
- Error handling
- Success callback

**API Integration:**
- POST `/api/v2/payments` - Initialize payment
- Use PayStack public key from environment

**Dependencies:**
- React Hook Form
- Zod validation
- PayStack inline JS SDK

#### 2. Payment History Component
**File:** `src/interface/components/payments/PaymentHistory.tsx` (CREATE)

**Features:**
- List of user payments
- Status badges (pending, success, failed, refunded)
- Amount display (formatted Naira)
- Date/time display
- Filter by status
- Pagination
- Click to view details

**API Integration:**
- GET `/api/v2/payments` - List payments
- GET `/api/v2/payments/[reference]` - Get payment details

#### 3. Payment Status Component
**File:** `src/interface/components/payments/PaymentStatus.tsx` (CREATE)

**Features:**
- Payment status display
- Progress indicator
- Retry button (for failed payments)
- Refund request button (for successful payments)
- Payment details modal

**API Integration:**
- POST `/api/v2/payments/[reference]/verify` - Verify payment
- POST `/api/v2/payments/[reference]/refund` - Request refund

#### 4. Enhance Credits Page
**File:** `src/app/(dashboard)/student/credits/page.tsx` (ENHANCE)

**Current State:** Page exists but needs API integration

**Enhancements:**
- Add PayStackCheckout component
- Add payment history section
- Add credit packages display
- Add wallet balance display
- Connect to API routes

**API Integration:**
- GET `/api/v2/wallet/balance` - Get wallet balance
- GET `/api/v2/credits/packages` - Get credit packages (if exists)
- POST `/api/v2/payments` - Initialize payment

#### 5. Enhance Wallet Page
**File:** `src/app/(dashboard)/student/wallet/page.tsx` (ENHANCE)

**Current State:** Page exists but needs payment history

**Enhancements:**
- Add PaymentHistory component
- Add transaction filtering
- Add export functionality
- Add payment method management

**API Integration:**
- GET `/api/v2/payments` - List payments
- GET `/api/v2/transactions` - List transactions

### Estimated Time: 3-5 days

---

## 🎯 AGENT 2: BANKING INTEGRATION FRONTEND

### Objective
Complete Mono Connect widget integration and enhance bank account management UI.

### Tasks

#### 1. Mono Connect Button Component
**File:** `src/interface/components/banking/MonoConnectButton.tsx` (CREATE)

**Features:**
- Mono Connect widget trigger
- Loading state during connection
- Success callback
- Error handling
- Re-authorization flow

**Integration:**
- Mono Connect JS SDK
- POST `/api/v2/banking/exchange` - Exchange auth code

**Dependencies:**
- Mono public key from environment
- React state management

#### 2. Bank Account Card Component
**File:** `src/interface/components/banking/BankAccountCard.tsx` (CREATE)

**Features:**
- Display bank account details
- Account balance display
- Sync status indicator
- Last sync timestamp
- Actions (sync, disconnect, view statements)
- Account type badge

**API Integration:**
- GET `/api/v2/banking/accounts` - Get account details
- POST `/api/v2/banking/[id]/sync-balance` - Sync balance

#### 3. Statement Viewer Component
**File:** `src/interface/components/banking/StatementViewer.tsx` (CREATE)

**Features:**
- Display bank statements
- Transaction list
- Filter by date range
- Filter by transaction type
- Search transactions
- Export to PDF/CSV
- Transaction categorization

**API Integration:**
- GET `/api/v2/banking/accounts/[id]/statements` - Get statements
- GET `/api/v2/banking/accounts/[id]/transactions` - Get transactions

#### 4. Enhance Bank Accounts Page (Student)
**File:** `src/app/(dashboard)/student/bank-accounts/page.tsx` (ENHANCE)

**Current State:** Page exists, Mono Connect partially integrated

**Enhancements:**
- Complete Mono Connect integration
- Add BankAccountCard components
- Add statement viewer
- Add sync status indicators
- Add re-authorization flow
- Improve error handling

**API Integration:**
- GET `/api/v2/banking/accounts` - List accounts
- POST `/api/v2/banking/exchange` - Exchange Mono code
- POST `/api/v2/banking/[id]/reauthorize` - Re-authorize

#### 5. Enhance Bank Accounts Page (Sponsor)
**File:** `src/app/(dashboard)/sponsor/bank-accounts/page.tsx` (ENHANCE)

**Current State:** Page exists

**Enhancements:**
- Same as student page
- Add sponsor-specific features
- Add bulk operations (if needed)

### Estimated Time: 3-4 days

---

## 🎯 AGENT 3: IDENTITY VERIFICATION FRONTEND

### Objective
Enhance KYC wizard with identity verification API integration and improve UX.

### Tasks

#### 1. Selfie Capture Component
**File:** `src/interface/components/identity/SelfieCapture.tsx` (CREATE)

**Features:**
- Camera access request
- Live preview
- Capture button
- Retake functionality
- Image validation (size, format)
- Base64 encoding
- Loading state
- Error handling

**Integration:**
- Browser MediaDevices API
- POST `/api/v2/identity/liveness` - Liveness check

**Dependencies:**
- React hooks for camera access
- Image processing utilities

#### 2. Document Upload Component
**File:** `src/interface/components/identity/DocumentUpload.tsx` (CREATE)

**Features:**
- File upload (drag & drop + click)
- Image preview
- Document type selection
- File validation (size, format, dimensions)
- Multiple file support
- Progress indicator
- Error handling

**Integration:**
- File upload to storage
- POST `/api/v2/documents` - Upload document

**Dependencies:**
- React Dropzone (or similar)
- Image preview library

#### 3. Verification Status Component
**File:** `src/interface/components/identity/VerificationStatus.tsx` (CREATE)

**Features:**
- Verification status display
- Progress steps indicator
- Status badges
- Verification details
- Retry button
- Verification history

**API Integration:**
- GET `/api/v2/identity/verifications` - Get verification status (if exists)
- POST `/api/v2/identity/verify-bvn` - Verify BVN
- POST `/api/v2/identity/verify-nin` - Verify NIN

#### 4. Face Match Component
**File:** `src/interface/components/identity/FaceMatch.tsx` (CREATE)

**Features:**
- Selfie capture
- BVN/NIN input
- Face matching progress
- Match score display
- Success/failure states
- Retry functionality

**API Integration:**
- POST `/api/v2/identity/face-match` - Face matching

#### 5. Enhance KYC Page (Student)
**File:** `src/app/(dashboard)/student/kyc/page.tsx` (ENHANCE)

**Current State:** Page exists but needs API integration

**Enhancements:**
- Add SelfieCapture component
- Add DocumentUpload component
- Add VerificationStatus component
- Add FaceMatch component
- Multi-step wizard flow
- Progress tracking
- Form validation
- API integration

**API Integration:**
- POST `/api/v2/identity/verify-bvn`
- POST `/api/v2/identity/verify-nin`
- POST `/api/v2/identity/liveness`
- POST `/api/v2/identity/face-match`

#### 6. Enhance KYC Page (Sponsor)
**File:** `src/app/(dashboard)/sponsor/kyc/page.tsx` (ENHANCE)

**Current State:** Page exists

**Enhancements:**
- Same as student page
- Add sponsor-specific fields
- Add company verification (if needed)

### Estimated Time: 4-5 days

---

## 📋 SHARED COMPONENTS (Can be created by any agent)

### 1. Loading States
**File:** `src/interface/components/shared/LoadingSpinner.tsx` (CREATE/ENHANCE)

### 2. Error Display
**File:** `src/interface/components/shared/ErrorDisplay.tsx` (CREATE/ENHANCE)

### 3. Status Badges
**File:** `src/interface/components/shared/StatusBadge.tsx` (CREATE/ENHANCE)

### 4. Form Validation
**File:** `src/interface/components/shared/FormField.tsx` (CREATE/ENHANCE)

---

## 🔧 API CLIENT SETUP

### React Query Hooks
**Location:** `src/lib/react-query/hooks/`

**Files to create:**
- `payments.ts` - Payment hooks
- `banking.ts` - Banking hooks (may exist, enhance)
- `identity.ts` - Identity verification hooks

**Example Structure:**
```typescript
// payments.ts
export function useInitializePayment() { ... }
export function useVerifyPayment() { ... }
export function useListPayments() { ... }
export function useGetPayment() { ... }
export function useRefundPayment() { ... }
```

---

## 📝 IMPLEMENTATION NOTES

### Environment Variables Needed
```env
NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY=pk_test_...
NEXT_PUBLIC_MONO_PUBLIC_KEY=mono_pk_...
```

### Dependencies to Install
```bash
npm install @paystack/inline-js  # PayStack inline JS
npm install @mono.co/connect-js  # Mono Connect JS (if not already)
```

### Testing Checklist
- [ ] Payment flow works end-to-end
- [ ] Error handling works correctly
- [ ] Loading states display properly
- [ ] Mobile responsiveness
- [ ] Accessibility (keyboard navigation, screen readers)
- [ ] Form validation
- [ ] API error handling

---

## 🎯 PRIORITY ORDER

1. **Agent 1 (Payment)** - Highest priority, needed for revenue
2. **Agent 3 (Identity)** - High priority, needed for KYC compliance
3. **Agent 2 (Banking)** - Medium priority, enhances existing features

---

## 📊 ESTIMATED TOTAL TIME

- Agent 1: 3-5 days
- Agent 2: 3-4 days
- Agent 3: 4-5 days
- **Total:** 10-14 days (can be parallelized to ~5-7 days)

---

**Last Updated:** January 2026

