# Implementation Roadmap - Replicating Patterns Across App

## Overview

This document provides a step-by-step roadmap for implementing missing features using the **Suspend User** pattern we just completed.

---

## Pattern Summary

Every feature follows this **5-layer architecture**:

```
┌─────────────────────────────────────────┐
│ 1. Domain/Application Layer            │
│    Command + Handler                    │
│    src/application/{domain}/commands/   │
└─────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────┐
│ 2. Mediator Registration                │
│    src/application/mediator-factory.ts  │
└─────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────┐
│ 3. API Layer                            │
│    src/app/api/v2/{role}/{entities}/    │
└─────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────┐
│ 4. React Hook Layer                     │
│    src/lib/react-query/hooks/           │
└─────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────┐
│ 5. UI Layer                             │
│    src/app/(dashboard)/{role}/          │
└─────────────────────────────────────────┘
```

---

## Priority Implementation List

### ✅ Phase 1: Completed
1. **Admin - Suspend User** ✅ DONE
   - Pattern established
   - All 5 layers implemented
   - Ready to use as template

### 🔄 Phase 2: High Priority (Next Week)

#### 2.1 Sponsor - Create Disbursement
**Status**: Button exists, functionality missing  
**Effort**: 2-3 hours  
**Files Needed**:
- [ ] `src/application/disbursement/commands/create-disbursement.ts`
- [ ] `src/app/api/v2/sponsor/disbursements/route.ts` (add POST)
- [ ] `src/lib/react-query/hooks/sponsor-disbursements.ts` (add hook)
- [ ] `src/app/(dashboard)/sponsor/disbursements/page.tsx` (add modal)

**Copy Pattern From**: Create sponsorship command (similar structure)

#### 2.2 University - Verification Queue Page
**Status**: Page doesn't exist  
**Effort**: 4-5 hours  
**Files Needed**:
- [ ] `src/app/(dashboard)/university/verifications/page.tsx` (NEW)
- [ ] `src/application/verification/commands/approve-verification.ts` (if missing)
- [ ] `src/application/verification/commands/reject-verification.ts` (if missing)
- [ ] `src/app/api/v2/university/verifications/[id]/approve/route.ts` (NEW)
- [ ] `src/app/api/v2/university/verifications/[id]/reject/route.ts` (NEW)
- [ ] `src/lib/react-query/hooks/university-verifications.ts` (NEW)

**Copy Pattern From**: 
- List: `src/app/(dashboard)/university/applications/page.tsx`
- Actions: Suspend user pattern

#### 2.3 University - Individual Application Actions
**Status**: Bulk actions exist, individual missing  
**Effort**: 1-2 hours  
**Files Needed**:
- [ ] Update `src/interface/components/university/ApplicationCard.tsx`
- [ ] Update `src/app/(dashboard)/university/applications/page.tsx`

**Copy Pattern From**: Row actions in admin users page

---

### 📋 Phase 3: Medium Priority (Week 2)

#### 3.1 Admin - Verification Override History
**Status**: Override may exist, history missing  
**Effort**: 3-4 hours  
**Files Needed**:
- [ ] `src/application/verification/queries/get-override-history.ts`
- [ ] `src/app/api/v2/admin/verifications/[id]/override-history/route.ts`
- [ ] `src/lib/react-query/hooks/admin-verifications.ts` (add query hook)
- [ ] Update verification detail page with history section

**Copy Pattern From**: Query pattern (not command)

#### 3.2 Admin - System Settings Persistence
**Status**: Page exists, persistence not verified  
**Effort**: 1-2 hours  
**Files Needed**:
- [ ] Verify `src/app/(dashboard)/admin/settings/page.tsx` saves correctly
- [ ] Add E2E test for persistence

#### 3.3 Admin - Fraud Rules Configuration
**Status**: Page exists, functionality not verified  
**Effort**: 2-3 hours  
**Files Needed**:
- [ ] Verify `src/app/(dashboard)/admin/fraud/rules/page.tsx`
- [ ] Add create/edit rule functionality if missing

---

### 🔧 Phase 4: Test Improvements (Week 3)

#### 4.1 Strengthen E2E Assertions
**Status**: Tests check visibility, not outcomes  
**Effort**: 1-2 days  
**Files to Update**:
- All files in `e2e/journeys/admin/`
- All files in `e2e/journeys/university/`
- All files in `e2e/journeys/sponsor/`

**Pattern**:
```typescript
// Before (weak)
await expect(approveButton).toBeVisible()

// After (strong)
await approveButton.click()
await page.waitForTimeout(2000)
await expect(page.locator('[data-status="approved"]')).toBeVisible()
await expect(page.locator('text=Status: Approved')).toBeVisible()
```

---

## Quick Implementation Guide

### For Each Feature:

1. **Identify the Pattern Type**:
   - State Change Action? → Use Suspend pattern
   - Create Entity? → Use Create pattern
   - List/View? → Use List pattern
   - History/Audit? → Use Query pattern

2. **Find Similar Implementation**:
   - Look for similar features already implemented
   - Copy the structure
   - Adapt to new feature

3. **Follow the 5 Layers**:
   - Command/Handler
   - Mediator registration
   - API route
   - React hook
   - UI component

4. **Test**:
   - Manual testing
   - Update E2E test
   - Verify outcome, not just UI

---

## File Templates

### Template: Create Command
See: `src/application/user/commands/suspend-user.ts`
- Copy file
- Replace: SuspendUser → {Action}{Entity}
- Replace: user → {entity}
- Replace: suspend → {action}

### Template: API Route
See: `src/app/api/v2/admin/users/[id]/suspend/route.ts`
- Copy directory structure
- Update imports
- Update command name
- Update response message

### Template: React Hook
See: `src/lib/react-query/hooks/admin-users.ts` (useSuspendUser)
- Copy function
- Rename
- Update API endpoint
- Update query keys

### Template: UI Modal
See: `src/app/(dashboard)/admin/users/page.tsx` (suspend modal)
- Copy modal JSX
- Update actionModal type
- Update handler name
- Update button labels

---

## Next Immediate Action

**Start with Sponsor Disbursement Creation** - It's the easiest:
1. Page already exists
2. Button already exists
3. Just needs form and API connection
4. Similar to create sponsorship (can copy pattern)

---

**Last Updated**: 2025-01-XX
**Status**: Ready for Implementation

