# UI Components Implementation Plan - Week 1 Completion

## Summary of Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| **Ref Pattern** | React 19 ref-as-prop | Modern pattern, cleaner code, no forwardRef wrapper |
| **Color Tokens** | Strict v2 tokens only | Consistency, no compatibility layer needed |
| **DataTable Scope** | Core features (~400 lines) | Essential functionality, add features later |
| **DDD Structure** | By component type | `ui/`, `forms/`, `feedback/`, `layout/` |
| **Testing** | Co-located tests | `Button.tsx` + `Button.test.tsx` in same folder |
| **Accessibility** | WCAG 2.1 AA | 4.5:1 contrast, keyboard nav, screen reader |
| **Animations** | Tailwind transitions | Simple, performant, consistent |
| **Purity** | Pure presentation | No domain logic in UI components |
| **Validation** | Zod schemas | Runtime validation for forms/inputs |
| **DataTable Mode** | Server-side ready | Callbacks for parent-controlled data fetching |
| **Naming** | PascalCase files | `Button.tsx`, `DataTable.tsx` |

---

## Architecture Overview

```
src/interface/
├── components/
│   ├── ui/                    # Primitive components (Week 1)
│   │   ├── Button.tsx         ✅ Exists
│   │   ├── Button.test.tsx    ⬜ Create
│   │   ├── Card.tsx           ✅ Exists
│   │   ├── Card.test.tsx      ⬜ Create
│   │   ├── Modal.tsx          ✅ Exists
│   │   ├── Modal.test.tsx     ⬜ Create
│   │   ├── Input.tsx          ⬜ Create
│   │   ├── Input.test.tsx     ⬜ Create
│   │   ├── Badge.tsx          ⬜ Create
│   │   ├── Badge.test.tsx     ⬜ Create
│   │   ├── DataTable.tsx      ⬜ Create
│   │   ├── DataTable.test.tsx ⬜ Create
│   │   ├── types.ts           ✅ Exists
│   │   ├── schemas.ts         ⬜ Create (Zod validation)
│   │   └── index.ts           ✅ Update
│   │
│   ├── forms/                 # Form components (Week 2)
│   │   ├── Textarea.tsx
│   │   ├── Select.tsx
│   │   ├── Checkbox.tsx
│   │   ├── Switch.tsx
│   │   └── Radio.tsx
│   │
│   ├── feedback/              # Feedback components (Week 2)
│   │   ├── Toast.tsx
│   │   ├── Alert.tsx
│   │   ├── Progress.tsx
│   │   └── Skeleton.tsx
│   │
│   └── layout/                # Layout components (Week 2)
│       ├── Sidebar.tsx
│       ├── Tabs.tsx
│       ├── Accordion.tsx
│       └── Tooltip.tsx
│
└── validation/                # Zod schemas for forms
    └── index.ts
```

---

## Dependencies to Install

```bash
npm install clsx tailwind-merge lucide-react
```

| Package | Version | Purpose |
|---------|---------|---------|
| `clsx` | ^2.x | Conditional class names |
| `tailwind-merge` | ^2.x | Intelligent Tailwind class merging |
| `lucide-react` | ^0.x | Icon library for DataTable |

---

## File Implementations

### 1. `src/lib/utils.ts`

```typescript
import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

/**
 * Merge Tailwind CSS classes with intelligent conflict resolution
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
```

---

### 2. `src/interface/components/ui/Input.tsx`

**Key Features:**
- React 19 ref-as-prop pattern (no forwardRef)
- Label, description, error states
- Start/end icon support
- Size variants (xs, sm, md, lg, xl)
- WCAG 2.1 AA compliant
- Pure presentation (no domain logic)

**Props Interface:**
```typescript
interface InputProps extends FormFieldProps {
  size?: Size
  startIcon?: ReactNode
  endIcon?: ReactNode
  ref?: React.Ref<HTMLInputElement>
}
```

**Color Token Mapping:**
| doculet-fresh | doculet-v2 |
|---------------|------------|
| `marketing-text-primary` | `text-fg` |
| `marketing-text-muted` | `text-fg-muted` |
| `marketing-border` | `border-border` |
| `status-error` | `text-error` |
| `brand-primary` | `border-brand` |

---

### 3. `src/interface/components/ui/Badge.tsx`

**Key Features:**
- Intent variants (primary, secondary, success, warning, danger, info, ghost, brand)
- Size variants (sm, md)
- Optional status dot with pulse animation
- Pure presentation

**Props Interface:**
```typescript
interface BadgeProps {
  variant?: Intent
  size?: 'sm' | 'md'
  dot?: boolean
  pulse?: boolean
  children: ReactNode
}
```

---

### 4. `src/interface/components/ui/DataTable.tsx`

**Core Features (Server-Side Ready):**
- Column definitions with accessor functions
- Sortable columns with `onSort` callback
- Row selection with `onSelectionChange` callback
- Row actions menu
- Loading state (skeleton rows)
- Empty state with custom message/icon
- Striped/hoverable options

**Excluded Features (add later):**
- Inline editing
- Expandable rows
- Built-in search
- Bulk actions toolbar

**Props Interface:**
```typescript
interface DataTableProps<T> {
  data: T[]
  columns: ColumnDef<T>[]
  getRowId: (row: T) => string

  // Server-side callbacks
  onSort?: (columnId: string, direction: SortDirection) => void
  onSelectionChange?: (selectedIds: string[]) => void
  onRowClick?: (row: T) => void

  // Row actions
  rowActions?: RowAction<T>[]

  // States
  isLoading?: boolean
  emptyMessage?: string
  emptyIcon?: ReactNode

  // Styling
  striped?: boolean
  hoverable?: boolean
  compact?: boolean
  stickyHeader?: boolean
  className?: string
}
```

---

### 5. `src/interface/components/ui/schemas.ts`

**Zod Validation Schemas:**
```typescript
import { z } from 'zod'

export const inputPropsSchema = z.object({
  label: z.string().optional(),
  description: z.string().optional(),
  error: z.union([z.boolean(), z.string()]).optional(),
  required: z.boolean().optional(),
  disabled: z.boolean().optional(),
  size: z.enum(['xs', 'sm', 'md', 'lg', 'xl']).optional(),
})

export const badgePropsSchema = z.object({
  variant: z.enum(['primary', 'secondary', 'success', 'warning', 'danger', 'info', 'ghost', 'brand']).optional(),
  size: z.enum(['sm', 'md']).optional(),
  dot: z.boolean().optional(),
  pulse: z.boolean().optional(),
})
```

---

## Color Token Reference

Available in `globals.css` via `@theme inline`:

| Token | CSS Variable | Tailwind Class |
|-------|-------------|----------------|
| Foreground | `--color-fg` | `text-fg` |
| Foreground Muted | `--color-fg-muted` | `text-fg-muted` |
| Foreground Disabled | `--color-fg-disabled` | `text-fg-disabled` |
| Surface | `--color-surface` | `bg-surface` |
| Surface Hover | `--color-surface-hover` | `bg-surface-hover` |
| Surface Tertiary | `--color-surface-tertiary` | `bg-surface-tertiary` |
| Border | `--color-border` | `border-border` |
| Border Medium | `--color-border-medium` | `border-border-medium` |
| Brand | `--color-brand` | `text-brand`, `border-brand` |
| Brand Hover | `--color-brand-hover` | `hover:border-brand-hover` |
| Success | `--color-success` | `text-success` |
| Success BG | `--color-success-bg` | `bg-success-bg` |
| Warning | `--color-warning` | `text-warning` |
| Warning BG | `--color-warning-bg` | `bg-warning-bg` |
| Error | `--color-error` | `text-error` |
| Error BG | `--color-error-bg` | `bg-error-bg` |
| Info | `--color-info` | `text-info` |
| Info BG | `--color-info-bg` | `bg-info-bg` |

---

## Testing Strategy

Each component gets a co-located test file using Vitest:

```typescript
// Input.test.tsx
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Input } from './Input'

describe('Input', () => {
  it('renders with label', () => {
    render(<Input label="Email" />)
    expect(screen.getByLabelText('Email')).toBeInTheDocument()
  })

  it('shows error message', () => {
    render(<Input error="Required field" />)
    expect(screen.getByText('Required field')).toBeInTheDocument()
  })

  it('applies error styling', () => {
    render(<Input error={true} />)
    expect(screen.getByRole('textbox')).toHaveClass('border-error')
  })
})
```

---

## Implementation Order

1. **Install dependencies** - npm install clsx tailwind-merge lucide-react
2. **Create cn utility** - src/lib/utils.ts
3. **Create Input** - Simplest, establishes patterns
4. **Create Badge** - Small, uses Intent type
5. **Create DataTable** - Complex, uses all patterns
6. **Create schemas.ts** - Zod validation
7. **Update index.ts** - Export all components
8. **Create tests** - Co-located test files
9. **Verify** - tsc --noEmit && npm run lint

---

## Success Criteria

- [ ] `npm install` completes without errors
- [ ] `npx tsc --noEmit` passes with zero errors
- [ ] `npm run lint` passes with zero warnings
- [ ] All components render correctly
- [ ] Dark mode works via CSS variables
- [ ] Keyboard navigation works (WCAG AA)
- [ ] Screen reader announces labels correctly
