# Fix Patterns Documentation

This document describes common patterns used to fix issues in the codebase.

## Import Aliases for Duplicate Names

**Problem:** When multiple modules export entities with the same name, TypeScript reports "defined multiple times" errors.

**Solution:** Use import aliases to rename one of the imports.

**Example:**
```typescript
// Before (causes error)
import { MarketingLayout } from '@/interface/components/marketing'

// After (fixed)
import { MarketingLayout as MarketingLayoutComponent } from '@/interface/components/marketing'

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return <MarketingLayoutComponent>{children}</MarketingLayoutComponent>
}
```

**Files using this pattern:**
- `src/app/(marketing)/layout.tsx` - MarketingLayout naming conflict
- `src/application/mediator-factory.ts` - Handler import aliases (GetVerificationStatusHandler, GetVerificationByIdHandler)

## Mediator Instance Pattern

**Problem:** Direct import of `mediator` singleton causes build errors due to server-only code being imported in client components.

**Solution:** Use async `getMediator()` function instead of direct import.

**Example:**
```typescript
// Before (causes error)
import { mediator } from '@/application/mediator-instance'
const result = await mediator.query(new SomeQuery())

// After (fixed)
import { getMediator } from '@/application/mediator-instance'
const mediator = await getMediator()
const result = await mediator.query(new SomeQuery())
```

**Files using this pattern:**
- `src/app/api/v2/branding/route.ts`
- `src/app/api/v2/branding/logo/route.ts`
- `src/app/api/v2/branding/favicon/route.ts`

## Type Assertions for Status Configs

**Problem:** TypeScript infers `variant` as `string` instead of the specific literal type required by Badge component.

**Solution:** Use `as const` assertion on status configuration objects.

**Example:**
```typescript
// Before (causes type error)
const statusConfig = {
  success: {
    variant: 'success',
    // ...
  }
}

// After (fixed)
const statusConfig = {
  success: {
    variant: 'success' as const,
    // ...
  }
} as const
```

**Files using this pattern:**
- `src/app/(dashboard)/admin/payments/page.tsx`
- `src/app/(dashboard)/admin/platform/page.tsx`
- `src/app/(dashboard)/admin/security/page.tsx`

## Non-Null Assertions for Array Access

**Problem:** TypeScript reports "possibly undefined" when accessing array elements.

**Solution:** Use non-null assertion (`!`) when we're certain the element exists, or add explicit checks.

**Example:**
```typescript
// Before (causes error)
const nextStep = steps[index + 1]

// After (fixed with assertion)
const nextStep = steps[index + 1]!

// Or with explicit check
if (index + 1 < steps.length) {
  const nextStep = steps[index + 1]
}
```

**Files using this pattern:**
- `src/app/(dashboard)/student/kyc/page.tsx`
- `src/app/(dashboard)/partner/layout.tsx`

## Explicit Type Parameters for Generics

**Problem:** TypeScript cannot infer generic type parameters in some contexts (e.g., `Set` constructor, `useState`).

**Solution:** Explicitly specify type parameters.

**Example:**
```typescript
// Before (causes error)
const [selected, setSelected] = useState(new Set())

// After (fixed)
const [selected, setSelected] = useState<Set<string>>(new Set<string>())
```

**Files using this pattern:**
- `src/interface/components/marketing/FeatureAccordion.tsx`
- `src/interface/components/ui/DataTable.tsx`

## Import Type vs Import Value

**Problem:** Types imported with `import type` cannot be used as values (e.g., in type guards, instanceof checks).

**Solution:** Use regular `import` for types that need to be used as values.

**Example:**
```typescript
// Before (causes TS1361 error)
import type { BrandingContextType } from '@/domain/shared/branding'

// After (fixed)
import { BrandingContextType } from '@/domain/shared/branding'
```

**Files using this pattern:**
- `src/domain/shared/branding/value-objects/placement-rule.ts`
- `src/domain/shared/branding/services/branding-placement-service.ts`

## Server-Only Directive

**Problem:** Server-only modules (e.g., `fs`) are being bundled for client, causing build errors.

**Solution:** Add `'server-only'` directive at the top of server-only files.

**Example:**
```typescript
'server-only'

import * as fs from 'fs'
// ... rest of server-only code
```

**Files using this pattern:**
- `src/infrastructure/branding/filesystem-asset-storage.ts`
- `src/application/mediator-instance.ts`

## Component Replacement Pattern

**Problem:** Components referenced in code don't exist or have been renamed.

**Solution:** Find the correct component or create a replacement.

**Examples:**
- `ProgressRing` → Custom SVG progress indicator
- `StudentRow` → `StudentCard`
- `CardTitle` → `<h3>` elements
- `EmptyState` variant `"empty"` → `"generic"`

## EmptyState Prop Names

**Problem:** Component prop names don't match the actual API.

**Solution:** Use correct prop names from component definition.

**Example:**
```typescript
// Before
<EmptyState action={handleAction} />

// After
<EmptyState onAction={handleAction} />
```

## Next.js Configuration Updates

**Problem:** Deprecated or incompatible Next.js configuration options.

**Solution:** Update to current Next.js 16 patterns.

**Changes:**
- `experimental.ppr: true` → `cacheComponents: true`
- Removed `optimizeFonts: true` (no longer needed)
- Added `turbopack: {}` for Turbopack compatibility
- Removed `export const dynamic = 'force-dynamic'` when using `cacheComponents`
