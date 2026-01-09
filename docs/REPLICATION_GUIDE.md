# Replication Guide - Applying Patterns Across the App

## Overview

This guide shows how to replicate the **Suspend User** pattern we just implemented to other missing features across the application.

---

## Pattern Summary

The pattern we used has **5 layers**:

1. **Domain/Application Layer**: Command + Handler
2. **API Layer**: Route handler
3. **Mediator Registration**: Register handler
4. **React Hook Layer**: useMutation hook
5. **UI Layer**: Component with modal/form

---

## Quick Replication Checklist

For each new feature, follow this checklist:

```
[ ] 1. Create Command + Handler in src/application/{domain}/commands/
[ ] 2. Export in src/application/{domain}/commands/index.ts
[ ] 3. Register in src/application/mediator-factory.ts
[ ] 4. Create API route in src/app/api/v2/{role}/{entities}/[id]/{action}/route.ts
[ ] 5. Create React hook in src/lib/react-query/hooks/{role}-{entities}.ts
[ ] 6. Export hook in src/lib/react-query/hooks/index.ts
[ ] 7. Update UI component with hook, handler, modal, and row action
[ ] 8. Test the flow end-to-end
```

---

## Feature 1: Sponsor - Create Disbursement

### Current Status
- ✅ Page exists: `src/app/(dashboard)/sponsor/disbursements/page.tsx`
- ❌ "New Disbursement" button has no functionality
- ❌ No create form/modal

### Implementation Steps

#### Step 1: Create Command & Handler
**File**: `src/application/sponsor/commands/create-disbursement.ts`

```typescript
export class CreateDisbursementCommand extends BaseCommand<DisbursementDTO> {
  readonly commandType = 'sponsor.createDisbursement'
  constructor(
    readonly data: {
      studentId: string
      amount: number  // in kobo
      description: string
      purpose?: string
    },
    readonly createdBy: string,
    correlationId?: string
  ) { super(correlationId) }
}

export class CreateDisbursementHandler implements ICommandHandler<CreateDisbursementCommand, DisbursementDTO> {
  readonly handlesCommand = 'sponsor.createDisbursement'
  // Implementation similar to suspend pattern
}
```

#### Step 2: API Route
**File**: `src/app/api/v2/sponsor/disbursements/route.ts` (POST method)

```typescript
export async function POST(req: NextRequest) {
  const user = await requireRole(req, 'sponsor')
  const body = validateBody(createDisbursementSchema, await req.json())
  
  const mediator = await getMediator()
  const result = await mediator.send(new CreateDisbursementCommand(body, user.id))
  
  if (Result.isErr(result)) return handleError(result.error)
  return successWithMessage(result.value, 'Disbursement created successfully')
}
```

#### Step 3: React Hook
**File**: `src/lib/react-query/hooks/sponsor-disbursements.ts`

```typescript
export function useCreateDisbursement() {
  const queryClient = useQueryClient()
  return useMutation<DisbursementDTO, Error, CreateDisbursementData>({
    mutationFn: async (data) => {
      return fetchApi<DisbursementDTO>('/api/v2/sponsor/disbursements', {
        method: 'POST',
        body: JSON.stringify(data),
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: disbursementKeys.all })
    },
  })
}
```

#### Step 4: Update UI
**File**: `src/app/(dashboard)/sponsor/disbursements/page.tsx`

Add:
- `useCreateDisbursement()` hook
- `showCreateModal` state
- `formData` state for form fields
- `handleCreate` function
- Modal with form (student select, amount, description)

---

## Feature 2: University - Verification Queue Page

### Current Status
- ❌ Page doesn't exist: Should be at `src/app/(dashboard)/university/verifications/page.tsx`
- ❌ No approve/reject actions

### Implementation Steps

#### Step 1: Create Page
**File**: `src/app/(dashboard)/university/verifications/page.tsx` (NEW)

Use similar structure to:
- `src/app/(dashboard)/university/applications/page.tsx` (for list pattern)
- `src/app/(dashboard)/admin/fraud/page.tsx` (for review actions)

#### Step 2: Add Approve/Reject Commands
**Files**: 
- `src/application/verification/commands/approve-verification.ts`
- `src/application/verification/commands/reject-verification.ts`

#### Step 3: API Routes
**Files**:
- `src/app/api/v2/university/verifications/[id]/approve/route.ts`
- `src/app/api/v2/university/verifications/[id]/reject/route.ts`

#### Step 4: React Hooks
**File**: `src/lib/react-query/hooks/university-verifications.ts`

```typescript
export function useApproveVerification() { /* ... */ }
export function useRejectVerification() { /* ... */ }
```

#### Step 5: UI Components
- List of verifications with status badges
- Approve/Reject buttons on each item
- Status verification after actions

---

## Feature 3: Admin - Verification Override with History

### Current Status
- ⚠️ May have basic override, but missing history tracking

### Implementation Steps

#### Step 1: Enhance Override Command
**File**: `src/application/verification/commands/override-verification.ts`

Add history tracking:
```typescript
// In handler, after override:
const historyEntry = VerificationOverrideHistory.create({
  verificationId: verification.id,
  overriddenBy: command.overriddenBy,
  oldStatus: verification.status,
  newStatus: command.newStatus,
  reason: command.reason,
})
await this.overrideHistoryRepository.save(historyEntry)
```

#### Step 2: History Query
**File**: `src/application/verification/queries/get-override-history.ts`

#### Step 3: API Route
**File**: `src/app/api/v2/admin/verifications/[id]/override-history/route.ts`

#### Step 4: React Hook
**File**: `src/lib/react-query/hooks/admin-verifications.ts`

```typescript
export function useVerificationOverrideHistory(verificationId: string) {
  return useQuery({
    queryKey: ['admin', 'verifications', verificationId, 'override-history'],
    queryFn: () => fetchApi(`/api/v2/admin/verifications/${verificationId}/override-history`),
  })
}
```

#### Step 5: UI Component
- Show history table in verification detail page
- Display: timestamp, admin name, old status → new status, reason

---

## Feature 4: University - Individual Application Actions

### Current Status
- ✅ Bulk actions exist
- ❌ Individual approve/reject missing

### Implementation Steps

#### Step 1: Add Individual Actions to ApplicationCard
**File**: `src/interface/components/university/ApplicationCard.tsx`

Add props:
```typescript
interface ApplicationCardProps {
  // ... existing props
  onApprove?: (id: string) => void
  onReject?: (id: string, reason: string) => void
}
```

#### Step 2: Update Page
**File**: `src/app/(dashboard)/university/applications/page.tsx`

Add handlers:
```typescript
const handleApprove = async (applicationId: string) => {
  await approveApplication.mutateAsync({ applicationId })
}

const handleReject = async (applicationId: string, reason: string) => {
  await rejectApplication.mutateAsync({ applicationId, reason })
}
```

Pass to ApplicationCard:
```typescript
<ApplicationCard
  // ... existing props
  onApprove={() => handleApprove(application.id)}
  onReject={(reason) => handleReject(application.id, reason)}
/>
```

---

## Feature 5: Sponsor - Revoke Attestation

### Current Status
- ✅ Attestations page exists
- ⚠️ Revoke functionality may exist but needs verification

### Implementation Steps

#### Step 1: Check if Command Exists
Search for: `RevokeAttestationCommand` or `revoke-attestation.ts`

#### Step 2: If Missing, Create Command
**File**: `src/application/sponsor/commands/revoke-attestation.ts`

#### Step 3: Add to UI
**File**: `src/app/(dashboard)/sponsor/attestations/page.tsx`

Add revoke button to AttestationCard component.

---

## Copy-Paste Templates

### Template A: Admin Action Command (Suspend Pattern)

```bash
# 1. Copy suspend-user.ts
cp src/application/user/commands/suspend-user.ts src/application/{domain}/commands/{action}-{entity}.ts

# 2. Find and replace:
# - SuspendUser → {Action}{Entity}
# - suspend → {action}
# - user → {entity}
# - User → {Entity}
# - user.suspendUser → {domain}.{action}{Entity}
```

### Template B: API Route

```bash
# 1. Copy suspend route
cp -r src/app/api/v2/admin/users/\[id\]/suspend src/app/api/v2/{role}/{entities}/\[id\]/{action}

# 2. Update imports and command name
```

### Template C: React Hook

```bash
# 1. Copy useSuspendUser from admin-users.ts
# 2. Rename to use{Action}{Entity}
# 3. Update API endpoint path
# 4. Update query key invalidation
```

### Template D: UI Modal

```bash
# 1. Copy suspend modal from admin/users/page.tsx
# 2. Update actionModal type
# 3. Update handler function name
# 4. Update button labels and messages
```

---

## Common Patterns by Feature Type

### Type 1: State Change Actions (Suspend, Activate, Approve, Reject)
- **Pattern**: Admin/Authorized action that changes entity status
- **Requires**: Reason field, audit trail
- **Example**: Suspend User, Approve Verification, Reject Application

### Type 2: Create Actions (Disbursement, Attestation)
- **Pattern**: Form-based creation with multiple fields
- **Requires**: Form validation, success feedback
- **Example**: Create Disbursement, Create Attestation

### Type 3: List/View Pages (Verification Queue, Applications)
- **Pattern**: Data table with filters and actions
- **Requires**: Pagination, filtering, search
- **Example**: Verification Queue, Applications List

### Type 4: History/Audit Views (Override History)
- **Pattern**: Timeline or table of historical actions
- **Requires**: Timestamps, actor names, before/after states
- **Example**: Verification Override History, User Activity Log

---

## Testing Pattern

For each feature, add/update E2E test:

```typescript
// e2e/journeys/{role}/{feature}-journey.spec.ts

test('should {action} {entity}', async ({ page }) => {
  await page.goto('/{role}/{entities}')
  
  // Find and click action button
  const actionButton = page.locator('button:has-text("{action}" i)').first()
  await actionButton.click()
  
  // Fill form if needed
  if (needsReason) {
    await page.fill('textarea[name*="reason"]', 'Test reason')
  }
  
  // Confirm action
  await page.locator('button:has-text("confirm" i)').click()
  await page.waitForTimeout(2000)
  
  // VERIFY OUTCOME (not just UI visibility)
  await expect(page.locator('[data-status="{new-status}"]')).toBeVisible()
  await expect(page.locator('text=Status: {New Status}')).toBeVisible()
})
```

---

## Quick Reference: File Locations

### Commands
- User: `src/application/user/commands/`
- Verification: `src/application/verification/commands/`
- Sponsor: `src/application/sponsor/commands/`
- University: `src/application/university/commands/`

### API Routes
- Admin: `src/app/api/v2/admin/`
- Sponsor: `src/app/api/v2/sponsor/`
- University: `src/app/api/v2/university/`
- Partner: `src/app/api/v2/partner/`

### React Hooks
- Admin: `src/lib/react-query/hooks/admin-*.ts`
- Sponsor: `src/lib/react-query/hooks/sponsor-*.ts`
- University: `src/lib/react-query/hooks/university-*.ts`

### UI Pages
- Admin: `src/app/(dashboard)/admin/`
- Sponsor: `src/app/(dashboard)/sponsor/`
- University: `src/app/(dashboard)/university/`

---

## Next Steps

1. **Start with Sponsor Disbursement** (easiest - page exists, just needs form)
2. **Then University Verification Queue** (new page, but similar to applications)
3. **Then Admin Verification Override History** (enhancement to existing)
4. **Finally, strengthen E2E tests** (add outcome verification)

---

**Last Updated**: 2025-01-XX
**Pattern Version**: 1.0

