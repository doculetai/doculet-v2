# Pattern Replication Summary

## What We Just Did: Suspend User Feature

We implemented a complete feature following the **5-layer architecture pattern**:

### ✅ Files Created/Modified

1. **Command Layer**
   - ✅ `src/application/user/commands/suspend-user.ts` (NEW)
   - ✅ `src/application/user/commands/index.ts` (exported)

2. **Mediator Registration**
   - ✅ `src/application/mediator-factory.ts` (registered handler)

3. **API Layer**
   - ✅ `src/app/api/v2/admin/users/[id]/suspend/route.ts` (NEW)

4. **React Hook Layer**
   - ✅ `src/lib/react-query/hooks/admin-users.ts` (added useSuspendUser)
   - ✅ `src/lib/react-query/hooks/index.ts` (exported)

5. **UI Layer**
   - ✅ `src/app/(dashboard)/admin/users/page.tsx` (added suspend functionality)

---

## How to Replicate This Pattern

### Step-by-Step Process

#### 1. Identify Feature Type

**Type A: State Change Action** (like Suspend)
- Changes entity status
- Requires reason/audit trail
- Examples: Suspend, Activate, Approve, Reject

**Type B: Create Entity** (like Create Disbursement)
- Creates new entity
- Requires form with multiple fields
- Examples: Create Disbursement, Create Attestation

**Type C: List/View Page** (like Verification Queue)
- Displays list of entities
- Has filters and actions
- Examples: Verification Queue, Applications List

#### 2. Copy Base Files

**For State Change Actions**:
```bash
# Copy suspend-user.ts as template
cp src/application/user/commands/suspend-user.ts src/application/{domain}/commands/{action}-{entity}.ts

# Copy suspend route as template
cp -r src/app/api/v2/admin/users/\[id\]/suspend src/app/api/v2/{role}/{entities}/\[id\]/{action}
```

**For Create Actions**:
```bash
# Copy create-sponsorship.ts as template (if exists)
# Or use suspend pattern but modify for creation
```

#### 3. Find & Replace

Use these replacements:

| Find | Replace With |
|------|--------------|
| `SuspendUser` | `{Action}{Entity}` |
| `suspend` | `{action}` |
| `user` | `{entity}` |
| `User` | `{Entity}` |
| `user.suspendUser` | `{domain}.{action}{Entity}` |
| `/admin/users` | `/{role}/{entities}` |
| `useSuspendUser` | `use{Action}{Entity}` |

#### 4. Register in Mediator

Add to `src/application/mediator-factory.ts`:
```typescript
// Import
import { {Action}{Entity}Handler } from '@/application/{domain}'

// Register (around line 580)
mediator.registerCommandHandler('{domain}.{action}{Entity}', () => new {Action}{Entity}Handler(deps.{entity}Repository))
```

#### 5. Create React Hook

Add to appropriate hooks file:
```typescript
export function use{Action}{Entity}() {
  const queryClient = useQueryClient()
  return useMutation<Response, Error, Request>({
    mutationFn: async (data) => {
      return fetchApi(`/api/v2/{role}/{entities}/${data.id}/{action}`, {
        method: 'POST',
        body: JSON.stringify(data),
      })
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: {entity}Keys.all })
    },
  })
}
```

#### 6. Update UI

Add to page component:
- Import hook
- Add to actionModal type
- Create handler function
- Add to rowActions
- Add modal JSX

---

## Quick Reference: File Locations

### Commands
- User: `src/application/user/commands/`
- Verification: `src/application/verification/commands/`
- Disbursement: `src/application/disbursement/commands/` (may need to create)
- Sponsor: `src/application/sponsor/commands/` (may need to create)

### API Routes
- Admin: `src/app/api/v2/admin/`
- Sponsor: `src/app/api/v2/sponsor/`
- University: `src/app/api/v2/university/`

### React Hooks
- Admin: `src/lib/react-query/hooks/admin-*.ts`
- Sponsor: `src/lib/react-query/hooks/sponsor-*.ts`
- University: `src/lib/react-query/hooks/university-*.ts`

### UI Pages
- Admin: `src/app/(dashboard)/admin/`
- Sponsor: `src/app/(dashboard)/sponsor/`
- University: `src/app/(dashboard)/university/`

---

## Common Patterns by Use Case

### Pattern 1: Admin Action (Suspend, Activate, etc.)
**Files**: 5 files (command, route, hook, UI, mediator)
**Time**: 1-2 hours
**Complexity**: Low

### Pattern 2: Create Entity (Disbursement, Attestation)
**Files**: 5-6 files (command, route, hook, UI, mediator, maybe aggregate)
**Time**: 2-3 hours
**Complexity**: Medium

### Pattern 3: List Page with Actions
**Files**: 6-8 files (page, queries, routes, hooks, components)
**Time**: 4-5 hours
**Complexity**: Medium-High

---

## Next Features to Implement (In Order)

1. **Sponsor - Create Disbursement** (Easiest - page exists)
2. **University - Verification Queue** (New page, but similar pattern)
3. **University - Individual App Actions** (Enhancement)
4. **Admin - Verification Override History** (Query pattern)

---

## Testing Checklist

After implementing each feature:
- [ ] Command handler registered
- [ ] API route works (test with curl/Postman)
- [ ] Hook invalidates queries correctly
- [ ] UI shows loading state
- [ ] UI shows success message
- [ ] UI shows error message
- [ ] List/state updates after action
- [ ] E2E test updated/created

---

**Pattern Established**: Suspend User  
**Ready to Replicate**: Yes  
**Documentation**: Complete

