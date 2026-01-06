# TypeScript Error Resolution Plan

**Total Errors:** 301
**Date:** 2026-01-04

## Error Summary by Type

| Error Code | Count | Description |
|------------|-------|-------------|
| TS2339 | 96 | Property does not exist on type |
| TS2322 | 42 | Type not assignable |
| TS2352 | 40 | Conversion of type issues |
| TS2551 | 35 | Property does not exist (typo suggestions) |
| TS2345 | 23 | Argument not assignable to parameter |
| TS2367 | 14 | Comparison appears unintentional |
| TS2353 | 13 | Object literal unknown properties |
| TS6133 | 9 | Declared but never used |
| TS2554 | 6 | Expected N arguments, got M |
| TS2741 | 5 | Property missing in type |
| Other | 18 | Various other errors |

---

## Phase 1: Sponsorship Domain (100+ errors)

### 1.1 Value Object Type Mismatches

**Files:**
- `src/application/sponsorship/queries/mappers.ts` (47 errors)
- `src/application/sponsorship/commands/*.ts`

**Root Causes:**
1. `UserId` vs `string` type mismatches - Domain uses value objects, DTOs use primitives
2. Missing `fromTrusted` methods on ID value objects (`SponsorshipId`, `AttestationId`, `InvitationId`)
3. Missing properties on domain aggregates (`commitment`, `isFlagged`, `isApproved`, `isRejected`, etc.)

**Solution:**
```typescript
// In mappers, extract primitive value from UserId
studentId: sponsorship.studentId.value,  // Add .value
sponsorId: sponsorship.sponsorId.value,  // Add .value

// Add fromTrusted to ID value objects that are missing it
static fromTrusted(value: string): SponsorshipId {
  return new SponsorshipId(value)
}
```

### 1.2 Missing Domain Methods/Properties

**Missing on `Sponsorship`:**
- `commitment` (exists as `hasCommitment` - need to add getter)
- `isFlagged`
- `addNotes()`

**Missing on `Attestation`:**
- `isApproved` / `isRejected` / `isFlagged` (status check methods)
- `signatureType`, `signatureData`, `ipAddress` (signature metadata)
- `createdAt`, `updatedAt` (audit timestamps)

**Missing on `SponsorInvitation`:**
- `commitment` (commitment amount/period)
- `isAccepted`, `isDeclined` (status check methods)
- `declinedAt`, `createdAt` (timestamps)

### 1.3 DTO Status Enum Mismatches

**Files:**
- `src/application/sponsorship/dto/attestation-dto.ts`
- `src/application/sponsorship/dto/invitation-dto.ts`
- `src/application/sponsorship/dto/sponsorship-dto.ts`

**Issues:**
- Status labels missing entries (`revoked`, `cancelled`, `expired`)
- Status color maps incomplete

**Solution:** Add missing status values to Record types

### 1.4 AppErrorCodes Misuse

**Pattern across files:**
```typescript
// Wrong:
AppErrorCodes.UNAUTHORIZED  // doesn't exist
// Correct:
AppErrorCodes.APP_UNAUTHORIZED
```

### 1.5 Commitment Period Schema Mismatch

**Files:**
- `src/app/api/v2/_shared/validation.ts`
- `src/application/sponsorship/commands/*.ts`

**Issue:** API schema uses `monthly`, `semester`, `yearly`, `full_program` but domain uses `per_month`, `per_semester`, `per_year`, `total`

**Solution:** Align validation schema with domain types or create mapper

---

## Phase 2: Infrastructure Event Handlers (40+ errors)

### 2.1 Audit Event Handlers

**File:** `src/infrastructure/events/handlers/audit-handlers.ts` (21 errors)

**Root Cause:** Event handler accessing properties that don't exist on domain events

**Solution:** Update event handlers to match actual event payload structures

### 2.2 Notification Handlers

**File:** `src/infrastructure/events/handlers/notification-handlers.ts` (13 errors)

### 2.3 Payment Handlers

**File:** `src/infrastructure/events/handlers/payment-handlers.ts` (7 errors)

---

## Phase 3: University Domain (30+ errors)

### 3.1 Command Handlers

**Files:**
- `src/application/university/commands/update-program.ts` (7 errors)
- `src/application/university/commands/approve-application.ts`
- `src/application/university/commands/archive-program.ts`
- `src/application/university/commands/cancel-enrollment.ts`
- etc.

**Missing Methods:**
- `ProgramId.fromTrusted()`
- `ApplicationId.fromTrusted()`
- `EnrollmentId.fromTrusted()`
- `Program.archive()`

### 3.2 Value Objects

**File:** `src/domain/university/value-objects/intake.ts` (5 errors)

---

## Phase 4: Banking Domain (15+ errors)

### 4.1 Bank Statement Entity

**File:** `src/domain/banking/entities/bank-statement.ts` (8 errors)

### 4.2 Missing Module

**File:** `src/application/banking/queries/get-bank-statement-by-id.ts`
**Error:** Cannot find module `@/domain/banking/value-objects/bank-statement-id`

### 4.3 DTO Mismatches

**Files:**
- `src/application/banking/queries/get-bank-account-stats.ts`
- `src/application/banking/commands/link-bank-account.ts`

---

## Phase 5: Payment Domain (10+ errors)

### 5.1 Wallet DTOs

**Files:**
- `src/application/payment/queries/get-wallet-balance.ts`
- `src/application/payment/queries/get-available-plans.ts`

**Issue:** DTO structures don't match what handlers return

### 5.2 Unused Imports

**Files with TS6133:**
- `src/application/payment/commands/cancel-expired-reservations.ts`
- `src/application/payment/queries/get-user-subscription.ts`
- `src/application/banking/queries/get-user-bank-accounts.ts`

---

## Phase 6: Persistence Mappers (25+ errors)

### 6.1 Application Mapper

**File:** `src/infrastructure/persistence/mappers/application-mapper.ts` (9 errors)

### 6.2 Enrollment Mapper

**File:** `src/infrastructure/persistence/mappers/enrollment-mapper.ts` (6 errors)

### 6.3 Sponsorship/Attestation/Invitation Mappers

**Files:**
- `src/infrastructure/persistence/mappers/sponsorship-mapper.ts` (5 errors)
- `src/infrastructure/persistence/mappers/attestation-mapper.ts` (4 errors)
- `src/infrastructure/persistence/mappers/invitation-mapper.ts` (3 errors)

---

## Phase 7: Document Domain (5 errors)

### 7.1 Share Settings

**File:** `src/application/document/commands/create-share-link.ts`
**Error:** `passwordHash` does not exist in type `Partial<ShareAccess>`

### 7.2 Extracted Data

**File:** `src/application/document/commands/record-extracted-data.ts`
**Error:** `rawData` does not exist in type

---

## Execution Order

1. **Add missing `fromTrusted` methods** to all ID value objects
2. **Add missing status check methods** (`isApproved`, `isRejected`, etc.) to aggregates
3. **Add missing getters** to aggregates (`commitment`, timestamps, etc.)
4. **Fix AppErrorCodes** - Replace `UNAUTHORIZED` with `APP_UNAUTHORIZED`
5. **Fix UserId type mismatches** - Add `.value` extraction in mappers
6. **Complete DTO Record types** - Add missing status values
7. **Align commitment period schemas** - Map API values to domain values
8. **Fix infrastructure mappers** - Match persistence to domain structures
9. **Remove unused imports** - Clean up TS6133 warnings
10. **Verify and run `tsc --noEmit`**

---

## Estimated Work

| Phase | Errors | Estimated Time |
|-------|--------|----------------|
| Phase 1: Sponsorship | 100+ | 2-3 hours |
| Phase 2: Event Handlers | 40+ | 1-2 hours |
| Phase 3: University | 30+ | 1 hour |
| Phase 4: Banking | 15+ | 30 min |
| Phase 5: Payment | 10+ | 30 min |
| Phase 6: Mappers | 25+ | 1 hour |
| Phase 7: Document | 5 | 15 min |
| **Total** | **301** | **6-8 hours** |
