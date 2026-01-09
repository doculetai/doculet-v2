# How to Replicate Patterns Across the App

## Quick Start: 5-Step Pattern

Based on the **Suspend User** implementation, here's how to replicate it:

### Step 1: Command & Handler (Domain Layer)
**Location**: `src/application/{domain}/commands/{action}-{entity}.ts`

**Pattern**:
1. Create command class with `commandType`
2. Create handler class with `handlesCommand`
3. Validate inputs
4. Load entity from repository
5. Call domain method
6. Save via repository
7. Export in `commands/index.ts`

**Example**: See `src/application/user/commands/suspend-user.ts`

### Step 2: Register Handler
**Location**: `src/application/mediator-factory.ts`

**Pattern**:
```typescript
// Import
import { {Action}{Entity}Handler } from '@/application/{domain}'

// Register (around line 575-580)
mediator.registerCommandHandler('{domain}.{action}{Entity}', () => new {Action}{Entity}Handler(deps.{entity}Repository))
```

### Step 3: API Route
**Location**: `src/app/api/v2/{role}/{entities}/[id]/{action}/route.ts`

**Pattern**:
1. `requireRole` check
2. Validate params (zod)
3. Validate body (zod)
4. Get mediator
5. Send command
6. Handle result/error

**Example**: See `src/app/api/v2/admin/users/[id]/suspend/route.ts`

### Step 4: React Hook
**Location**: `src/lib/react-query/hooks/{role}-{entities}.ts`

**Pattern**:
```typescript
export function use{Action}{Entity}() {
  const queryClient = useQueryClient()
  return useMutation<Response, Error, Request>({
    mutationFn: async (data) => fetchApi('/api/v2/...', { method: 'POST', body: JSON.stringify(data) }),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: {entity}Keys.all })
      queryClient.invalidateQueries({ queryKey: {entity}Keys.detail(data.id) })
    },
  })
}
```

**Export in**: `src/lib/react-query/hooks/index.ts`

### Step 5: UI Component
**Location**: `src/app/(dashboard)/{role}/{entities}/page.tsx`

**Pattern**:
1. Import hook
2. Add to actionModal state type
3. Use hook: `const {action}{Entity} = use{Action}{Entity}()`
4. Create handler function
5. Add to rowActions array
6. Add modal JSX

**Example**: See `src/app/(dashboard)/admin/users/page.tsx` (suspend modal)

---

## Real Examples to Follow

### ✅ Completed (Use as Reference)
1. **Suspend User** - Full implementation
   - Command: `src/application/user/commands/suspend-user.ts`
   - API: `src/app/api/v2/admin/users/[id]/suspend/route.ts`
   - Hook: `src/lib/react-query/hooks/admin-users.ts` (useSuspendUser)
   - UI: `src/app/(dashboard)/admin/users/page.tsx`

2. **Activate User** - Similar pattern
   - Command: `src/application/user/commands/activate-user.ts`
   - API: `src/app/api/v2/admin/users/[id]/activate/route.ts`

3. **Deactivate User** - Similar pattern
   - Command: `src/application/user/commands/deactivate-user.ts`
   - API: `src/app/api/v2/admin/users/[id]/deactivate/route.ts`

### 🔄 To Implement (Next Priorities)

#### 1. Sponsor - Create Disbursement
**Files to create/modify**:
- `src/application/disbursement/commands/create-disbursement.ts` (NEW)
- `src/app/api/v2/sponsor/disbursements/route.ts` (ADD POST method)
- `src/lib/react-query/hooks/sponsor-disbursements.ts` (ADD useCreateDisbursement)
- `src/app/(dashboard)/sponsor/disbursements/page.tsx` (ADD create modal)

**Copy from**: Suspend pattern, but use Create pattern (no ID in URL)

#### 2. University - Verification Queue Page
**Files to create**:
- `src/app/(dashboard)/university/verifications/page.tsx` (NEW)
- `src/application/verification/commands/approve-verification.ts` (if missing)
- `src/application/verification/commands/reject-verification.ts` (if missing)
- `src/app/api/v2/university/verifications/[id]/approve/route.ts` (NEW)
- `src/app/api/v2/university/verifications/[id]/reject/route.ts` (NEW)
- `src/lib/react-query/hooks/university-verifications.ts` (NEW)

**Copy from**: 
- List pattern: `src/app/(dashboard)/university/applications/page.tsx`
- Actions pattern: Suspend user pattern

#### 3. Admin - Verification Override History
**Files to create/modify**:
- `src/application/verification/queries/get-override-history.ts` (NEW)
- `src/app/api/v2/admin/verifications/[id]/override-history/route.ts` (NEW)
- `src/lib/react-query/hooks/admin-verifications.ts` (ADD useVerificationOverrideHistory)
- `src/app/(dashboard)/admin/verifications/[id]/page.tsx` (ADD history section)

**Copy from**: Query pattern (not command)

---

## File Structure Reference

```
src/
├── application/
│   └── {domain}/
│       ├── commands/
│       │   ├── {action}-{entity}.ts    ← Step 1
│       │   └── index.ts                 ← Export here
│       └── queries/
│           └── get-{entity}s.ts
├── app/
│   ├── api/
│   │   └── v2/
│   │       └── {role}/
│   │           └── {entities}/
│   │               ├── route.ts         ← List (GET)
│   │               └── [id]/
│   │                   └── {action}/
│   │                       └── route.ts ← Step 3
│   └── (dashboard)/
│       └── {role}/
│           └── {entities}/
│               └── page.tsx             ← Step 5
├── lib/
│   └── react-query/
│       └── hooks/
│           ├── {role}-{entities}.ts     ← Step 4
│           └── index.ts                 ← Export here
└── application/
    └── mediator-factory.ts              ← Step 2
```

---

## Common Mistakes to Avoid

1. ❌ **Forgetting to export** command in `commands/index.ts`
2. ❌ **Forgetting to register** handler in `mediator-factory.ts`
3. ❌ **Wrong command type** - must match `handlesCommand`
4. ❌ **Missing query invalidation** in hook's `onSuccess`
5. ❌ **Missing error handling** in UI handler function
6. ❌ **Not resetting form state** after modal close

---

## Testing Checklist

After implementing:
- [ ] Command handler registered correctly
- [ ] API route returns correct status codes
- [ ] Hook invalidates correct queries
- [ ] UI shows loading state
- [ ] UI shows success message
- [ ] UI shows error message
- [ ] List refreshes after action
- [ ] E2E test passes (if exists)

---

## Next: Implement Sponsor Disbursement Creation

Let's implement the first missing feature as a live example!

