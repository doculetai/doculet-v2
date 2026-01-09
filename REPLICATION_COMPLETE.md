# Pattern Replication - Complete Guide

## ✅ What We Accomplished

We successfully implemented **Suspend User** feature using a **5-layer architecture pattern** that can now be replicated across the entire application.

---

## 📋 Pattern Architecture (5 Layers)

```
Layer 1: Domain/Application
├── Command class (SuspendUserCommand)
├── Handler class (SuspendUserHandler)
└── Export in commands/index.ts

Layer 2: Mediator Registration
└── Register in mediator-factory.ts

Layer 3: API Layer
└── Route handler (POST /api/v2/admin/users/:id/suspend)

Layer 4: React Hook Layer
├── useSuspendUser() hook
└── Export in hooks/index.ts

Layer 5: UI Layer
├── Import hook
├── Handler function
├── Row action
└── Modal component
```

---

## 🔄 How to Replicate

### Quick Copy-Paste Method

#### For State Change Actions (Suspend, Approve, Reject, etc.)

1. **Copy Command File**
   ```bash
   cp src/application/user/commands/suspend-user.ts \
      src/application/{domain}/commands/{action}-{entity}.ts
   ```

2. **Find & Replace** (in copied file):
   - `SuspendUser` → `{Action}{Entity}`
   - `suspend` → `{action}`
   - `user` → `{entity}`
   - `User` → `{Entity}`
   - `user.suspendUser` → `{domain}.{action}{Entity}`

3. **Export Command**
   ```typescript
   // In src/application/{domain}/commands/index.ts
   export { {Action}{Entity}Command, {Action}{Entity}Handler } from './{action}-{entity}'
   ```

4. **Register Handler**
   ```typescript
   // In src/application/mediator-factory.ts
   import { {Action}{Entity}Handler } from '@/application/{domain}'
   mediator.registerCommandHandler('{domain}.{action}{Entity}', () => new {Action}{Entity}Handler(deps.{entity}Repository))
   ```

5. **Copy API Route**
   ```bash
   cp -r src/app/api/v2/admin/users/\[id\]/suspend \
         src/app/api/v2/{role}/{entities}/\[id\]/{action}
   ```

6. **Update API Route** (find & replace):
   - `SuspendUserCommand` → `{Action}{Entity}Command`
   - `/admin/users` → `/{role}/{entities}`
   - `suspend` → `{action}`

7. **Copy React Hook**
   ```typescript
   // In src/lib/react-query/hooks/{role}-{entities}.ts
   export function use{Action}{Entity}() {
     const queryClient = useQueryClient()
     return useMutation<Response, Error, Request>({
       mutationFn: async ({ {entity}Id, reason }) => {
         return fetchApi(`/api/v2/{role}/{entities}/${entityId}/{action}`, {
           method: 'POST',
           body: JSON.stringify({ reason }),
         })
       },
       onSuccess: (data) => {
         queryClient.invalidateQueries({ queryKey: {entity}Keys.all })
       },
     })
   }
   ```

8. **Export Hook**
   ```typescript
   // In src/lib/react-query/hooks/index.ts
   export { use{Action}{Entity} } from './{role}-{entities}'
   ```

9. **Update UI Component**
   - Import hook
   - Add to actionModal type
   - Create handler function
   - Add to rowActions
   - Add modal JSX

---

## 📚 Reference Files

### ✅ Completed (Use as Templates)

1. **Suspend User** (State Change Action)
   - Command: `src/application/user/commands/suspend-user.ts`
   - API: `src/app/api/v2/admin/users/[id]/suspend/route.ts`
   - Hook: `src/lib/react-query/hooks/admin-users.ts` (useSuspendUser)
   - UI: `src/app/(dashboard)/admin/users/page.tsx` (suspend modal)

2. **Create Sponsorship** (Create Entity)
   - Command: `src/application/sponsorship/commands/create-sponsorship.ts`
   - API: `src/app/api/v2/sponsorships/route.ts` (POST)
   - Use as template for Create Disbursement

3. **Activate User** (State Change Action)
   - Similar to Suspend, can use as alternative template

---

## 🎯 Next Features to Implement

### Priority 1: Sponsor - Create Disbursement
**Template**: Create Sponsorship  
**Effort**: 2-3 hours  
**Status**: Button exists, needs functionality

### Priority 2: University - Verification Queue
**Template**: Applications page + Suspend actions  
**Effort**: 4-5 hours  
**Status**: Page doesn't exist

### Priority 3: University - Individual App Actions
**Template**: Row actions pattern  
**Effort**: 1-2 hours  
**Status**: Bulk actions exist

### Priority 4: Admin - Verification Override History
**Template**: Query pattern (not command)  
**Effort**: 3-4 hours  
**Status**: Override exists, history missing

---

## 📖 Documentation Created

1. ✅ `docs/DEVELOPMENT_PATTERNS.md` - Comprehensive pattern guide
2. ✅ `docs/IMPLEMENTATION_TEMPLATES.md` - Copy-paste templates
3. ✅ `docs/REPLICATION_GUIDE.md` - Step-by-step replication
4. ✅ `docs/HOW_TO_REPLICATE_PATTERNS.md` - Quick reference
5. ✅ `docs/EXACT_REPLICATION_STEPS.md` - Exact copy-paste steps
6. ✅ `IMPLEMENTATION_ROADMAP.md` - Priority roadmap
7. ✅ `PATTERN_REPLICATION_SUMMARY.md` - This file

---

## ✅ Verification Checklist

After replicating any feature:

- [ ] Command file exists and compiles
- [ ] Command exported in index.ts
- [ ] Handler registered in mediator-factory.ts
- [ ] API route exists and returns correct status
- [ ] React hook created and exported
- [ ] UI component updated
- [ ] Modal/form works correctly
- [ ] Success/error messages display
- [ ] List/state updates after action
- [ ] E2E test updated (if exists)

---

## 🚀 Ready to Replicate!

The pattern is **proven**, **documented**, and **ready to use**. 

**Start with**: Sponsor Disbursement Creation (easiest - page already exists)

**Then**: University Verification Queue (new page, but clear pattern)

**Finally**: Strengthen all E2E tests with outcome verification

---

**Pattern Status**: ✅ Complete and Replicable  
**Documentation**: ✅ Complete  
**Next Step**: Implement Sponsor Disbursement

