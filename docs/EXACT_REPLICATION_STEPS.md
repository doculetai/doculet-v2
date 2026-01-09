# Exact Replication Steps - Copy-Paste Guide

## Overview

This guide provides **exact copy-paste steps** to replicate the Suspend User pattern to any other feature.

---

## Pattern: Suspend User (Reference Implementation)

### Files Created/Modified (5 layers)

1. ✅ `src/application/user/commands/suspend-user.ts` - Command & Handler
2. ✅ `src/application/user/commands/index.ts` - Export
3. ✅ `src/application/mediator-factory.ts` - Handler registration
4. ✅ `src/app/api/v2/admin/users/[id]/suspend/route.ts` - API endpoint
5. ✅ `src/lib/react-query/hooks/admin-users.ts` - React hook (useSuspendUser)
6. ✅ `src/lib/react-query/hooks/index.ts` - Hook export
7. ✅ `src/app/(dashboard)/admin/users/page.tsx` - UI implementation

---

## Replication Formula

### For Any Feature: {Action} {Entity}

**Replace these placeholders**:
- `{Action}` = Action name (Suspend, Approve, Reject, Create, etc.)
- `{action}` = lowercase action (suspend, approve, reject, create, etc.)
- `{Entity}` = Entity name (User, Disbursement, Verification, etc.)
- `{entity}` = lowercase entity (user, disbursement, verification, etc.)
- `{domain}` = Domain context (user, disbursement, verification, etc.)
- `{role}` = User role (admin, sponsor, university, etc.)

---

## Step-by-Step: Replicate to Create Disbursement

### Step 1: Create Command & Handler

**File**: `src/application/disbursement/commands/create-disbursement.ts`

**Copy from**: `src/application/sponsorship/commands/create-sponsorship.ts` (better template for creation)

**Key differences from suspend**:
- Returns created entity (not void)
- Takes data object (not just ID + reason)
- Creates new entity (not modifying existing)

### Step 2: Export Command

**File**: `src/application/disbursement/commands/index.ts` (create if doesn't exist)

```typescript
export { CreateDisbursementCommand, CreateDisbursementHandler } from './create-disbursement'
```

### Step 3: Register Handler

**File**: `src/application/mediator-factory.ts`

```typescript
// Import (around line 70)
import {
  CreateDisbursementHandler,
  // ... other handlers
} from '@/application/disbursement'

// Register (around line 580, after user commands)
mediator.registerCommandHandler('disbursement.create', () => new CreateDisbursementHandler(deps.disbursementRepository))
```

### Step 4: Create API Route

**File**: `src/app/api/v2/sponsor/disbursements/route.ts` (add POST method)

**Copy pattern from**: `src/app/api/v2/sponsorships/route.ts` (POST method)

```typescript
export async function POST(req: NextRequest) {
  try {
    const user = await requireRole(req, 'sponsor')
    const body = validateBody(createDisbursementSchema, await req.json())
    
    const mediator = await getMediator()
    const result = await mediator.send(
      new CreateDisbursementCommand({
        studentId: body.studentId,
        amount: body.amount,
        description: body.description,
        purpose: body.purpose,
      }, user.id)
    )
    
    if (Result.isErr(result)) return handleError(result.error)
    return successWithMessage(result.value, 'Disbursement created successfully')
  } catch (error) {
    return handleError(error)
  }
}
```

### Step 5: Create React Hook

**File**: `src/lib/react-query/hooks/sponsor-disbursements.ts` (create if doesn't exist)

**Copy pattern from**: `useSuspendUser` but adapt for creation:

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

**Export in**: `src/lib/react-query/hooks/index.ts`

### Step 6: Update UI

**File**: `src/app/(dashboard)/sponsor/disbursements/page.tsx`

**Add**:
1. Import: `useCreateDisbursement`
2. State: `showCreateModal`, `formData`
3. Hook: `const createDisbursement = useCreateDisbursement()`
4. Handler: `handleCreate` function
5. Modal: Create form with student select, amount, description, purpose
6. Wire up: "New Disbursement" button → open modal

**Copy modal pattern from**: Suspend modal, but use form instead of just reason textarea

---

## Quick Copy Commands

### For State Change Actions (Suspend, Approve, Reject)

```bash
# 1. Copy command file
cp src/application/user/commands/suspend-user.ts src/application/{domain}/commands/{action}-{entity}.ts

# 2. Copy API route
cp -r src/app/api/v2/admin/users/\[id\]/suspend src/app/api/v2/{role}/{entities}/\[id\]/{action}

# 3. Edit files with find/replace:
# SuspendUser → {Action}{Entity}
# suspend → {action}
# user → {entity}
# User → {Entity}
```

### For Create Actions (Disbursement, Attestation)

```bash
# 1. Copy create-sponsorship.ts as template
cp src/application/sponsorship/commands/create-sponsorship.ts src/application/{domain}/commands/create-{entity}.ts

# 2. Copy POST route from sponsorships
# Use src/app/api/v2/sponsorships/route.ts POST method as template
```

---

## Verification Checklist

After replicating, verify:

- [ ] Command file exists and exports correctly
- [ ] Command exported in `commands/index.ts`
- [ ] Handler imported in `mediator-factory.ts`
- [ ] Handler registered with correct command type
- [ ] API route exists and handles POST
- [ ] React hook created and exported
- [ ] Hook exported in `hooks/index.ts`
- [ ] UI component imports hook
- [ ] UI component has handler function
- [ ] UI component has modal/form
- [ ] Button/action triggers modal
- [ ] Success message shows
- [ ] Error handling works
- [ ] List refreshes after action

---

## Common Issues & Fixes

### Issue 1: Handler Not Found
**Symptom**: API returns "Handler not found"  
**Fix**: Check command type matches `handlesCommand` exactly

### Issue 2: Query Not Invalidating
**Symptom**: List doesn't refresh after action  
**Fix**: Check query keys in `onSuccess` match actual query keys

### Issue 3: Modal Not Opening
**Symptom**: Button click does nothing  
**Fix**: Check actionModal type includes new action type

### Issue 4: Form Not Submitting
**Symptom**: Submit button disabled or does nothing  
**Fix**: Check form validation, required fields, handler function

---

## Next Steps

1. ✅ **Pattern Documented** - This guide
2. ⏭️ **Implement Sponsor Disbursement** - Use this as live example
3. ⏭️ **Implement University Verification Queue** - Apply same pattern
4. ⏭️ **Strengthen E2E Tests** - Add outcome verification

---

**Ready to Replicate**: Yes  
**Pattern Proven**: Suspend User ✅  
**Documentation**: Complete

