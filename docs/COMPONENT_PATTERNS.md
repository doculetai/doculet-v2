# Component Patterns & Best Practices

**Following DDD + Clean Architecture + UX Excellence**

---

## 🎯 Component Hierarchy

### Layer 1: UI Primitives (`src/interface/components/ui/`)
**Purpose:** Generic, reusable building blocks

**Examples:**
- `Button`, `Input`, `Card`, `Modal`, `Badge`, `Toast`

**Rules:**
- ✅ No business logic
- ✅ No domain knowledge
- ✅ Fully accessible (WCAG 2.1 AA)
- ✅ Theme-aware (light/dark mode)
- ✅ Responsive by default

---

### Layer 2: Domain Components (`src/interface/components/{context}/`)
**Purpose:** Domain-specific UI components

**Examples:**
- `DocumentCard` (student domain)
- `AttestationCard` (sponsor domain)
- `ApplicationCard` (university domain)

**Rules:**
- ✅ Knows about domain concepts (Document, Verification, etc.)
- ✅ Uses domain DTOs from application layer
- ✅ No direct API calls (uses React Query hooks)
- ✅ Presentation logic only

---

### Layer 3: Feature Components (`src/interface/components/{feature}/`)
**Purpose:** Feature-specific compositions

**Examples:**
- `LoginForm` (auth feature)
- `NotificationCenter` (notifications feature)
- `OnboardingWizard` (onboarding feature)

**Rules:**
- ✅ Composes domain components
- ✅ Handles feature-specific state
- ✅ Uses React Query hooks for data
- ✅ May contain form logic

---

### Layer 4: Layout Components (`src/interface/components/layout/`)
**Purpose:** Page structure and navigation

**Examples:**
- `DashboardLayout`, `Sidebar`, `TopBar`, `Breadcrumbs`

**Rules:**
- ✅ Handles navigation state
- ✅ Provides context (theme, user, etc.)
- ✅ Responsive layout logic

---

## 📐 Component Structure Template

### Simple Presentational Component

```typescript
/**
 * ComponentName
 *
 * Brief description of component purpose and when to use it.
 *
 * @example
 * ```tsx
 * <ComponentName data={item} onAction={handleAction} />
 * ```
 */

import { cn } from '@/lib/utils'
import type { ComponentProps } from './types'

export interface ComponentNameProps {
  /** Data to display */
  data: ComponentData
  /** Callback when action is triggered */
  onAction?: (id: string) => void
  /** Additional CSS classes */
  className?: string
}

export function ComponentName({
  data,
  onAction,
  className,
}: ComponentNameProps) {
  return (
    <div className={cn('base-styles', className)}>
      {/* Component content */}
    </div>
  )
}
```

---

### Component with Loading/Error States

```typescript
'use client'

import { useQuery } from '@tanstack/react-query'
import { ComponentSkeleton } from './ComponentSkeleton'
import { ComponentError } from './ComponentError'
import { ComponentContent } from './ComponentContent'

export function ComponentWithData({ id }: { id: string }) {
  const { data, isLoading, error } = useQuery({
    queryKey: ['resource', id],
    queryFn: () => fetchResource(id),
  })

  if (isLoading) return <ComponentSkeleton />
  if (error) return <ComponentError error={error} />
  if (!data) return null

  return <ComponentContent data={data} />
}
```

---

### Form Component Pattern

```typescript
'use client'

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button, Input } from '@/interface/components/ui'
import { useMutation } from '@tanstack/react-query'

const schema = z.object({
  field: z.string().min(1, 'Required'),
})

type FormData = z.infer<typeof schema>

export function FormComponent() {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    mode: 'onBlur',
  })

  const mutation = useMutation({
    mutationFn: async (data: FormData) => {
      // Call API via React Query hook or mediator
      return submitForm(data)
    },
    onSuccess: () => {
      reset()
      toast.success('Success!')
    },
    onError: (error) => {
      toast.error(error.message)
    },
  })

  return (
    <form onSubmit={handleSubmit((data) => mutation.mutate(data))}>
      <Input
        {...register('field')}
        error={errors.field?.message}
        disabled={isSubmitting}
      />
      <Button type="submit" loading={isSubmitting}>
        Submit
      </Button>
    </form>
  )
}
```

---

## 🎨 Design Tokens Usage

### Colors

```typescript
// ✅ Use semantic tokens
className="bg-brand text-white"
className="bg-surface text-fg"
className="text-fg-muted"
className="border-border-light"

// ❌ Don't use hardcoded colors
className="bg-blue-500"  // Wrong
className="text-gray-600" // Wrong
```

### Spacing

```typescript
// ✅ Use Tailwind spacing scale
className="space-y-4"
className="gap-6"
className="p-8"

// ❌ Don't use arbitrary values
className="space-y-[17px]" // Wrong
```

### Typography

```typescript
// ✅ Use typography tokens
className="text-display-lg"
className="text-body-md"
className="text-label-sm"

// ❌ Don't use arbitrary sizes
className="text-[18px]" // Wrong
```

---

## ♿ Accessibility Patterns

### Interactive Elements

```typescript
// ✅ Accessible button
<button
  type="button"
  aria-label="Close dialog"
  aria-describedby="dialog-description"
  onClick={handleClose}
>
  <CloseIcon />
</button>

// ✅ Accessible input
<Input
  label="Email"
  aria-required="true"
  aria-invalid={!!error}
  aria-describedby={error ? 'email-error' : undefined}
/>
{error && (
  <div id="email-error" role="alert" className="text-error">
    {error}
  </div>
)}
```

### Focus Management

```typescript
// Modal focus trap
useEffect(() => {
  if (isOpen) {
    const firstFocusable = modalRef.current?.querySelector(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    )
    firstFocusable?.focus()
  }
}, [isOpen])
```

### Screen Reader Support

```typescript
// ✅ Descriptive labels
<button aria-label="Delete document Bank Statement Jan 2024">
  <TrashIcon />
</button>

// ✅ Status announcements
<div role="status" aria-live="polite" aria-atomic="true">
  {statusMessage}
</div>
```

---

## 🔄 State Management Patterns

### Local UI State

```typescript
// ✅ Use useState for UI-only state
const [isOpen, setIsOpen] = useState(false)
const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set())
```

### Server State (React Query)

```typescript
// ✅ Use React Query for server state
const { data, isLoading } = useQuery({
  queryKey: ['documents'],
  queryFn: fetchDocuments,
})
```

### Derived State

```typescript
// ✅ Use useMemo for expensive computations
const filteredItems = useMemo(() => {
  return items.filter(item => item.status === filter)
}, [items, filter])
```

### Form State

```typescript
// ✅ Use react-hook-form for forms
const { register, handleSubmit } = useForm()
```

---

## 🎭 Composition Patterns

### Compound Components

```typescript
// Card.tsx
export function Card({ children, className }: CardProps) {
  return <div className={cn('card-base', className)}>{children}</div>
}

Card.Header = function CardHeader({ children }: { children: ReactNode }) {
  return <div className="card-header">{children}</div>
}

Card.Body = function CardBody({ children }: { children: ReactNode }) {
  return <div className="card-body">{children}</div>
}

Card.Footer = function CardFooter({ children }: { children: ReactNode }) {
  return <div className="card-footer">{children}</div>
}

// Usage
<Card>
  <Card.Header>Title</Card.Header>
  <Card.Body>Content</Card.Body>
  <Card.Footer>Actions</Card.Footer>
</Card>
```

### Render Props Pattern

```typescript
export function DataFetcher<T>({
  queryKey,
  queryFn,
  children,
}: {
  queryKey: string[]
  queryFn: () => Promise<T>
  children: (data: T, isLoading: boolean, error: Error | null) => ReactNode
}) {
  const { data, isLoading, error } = useQuery({ queryKey, queryFn })
  return <>{children(data, isLoading, error)}</>
}

// Usage
<DataFetcher queryKey={['documents']} queryFn={fetchDocuments}>
  {(data, isLoading, error) => {
    if (isLoading) return <Skeleton />
    if (error) return <ErrorState />
    return <DocumentList items={data} />
  }}
</DataFetcher>
```

---

## 🚀 Performance Optimization

### Memoization

```typescript
// ✅ Memoize expensive components
export const ExpensiveComponent = memo(function ExpensiveComponent({
  data,
}: Props) {
  // Expensive rendering logic
})

// ✅ Memoize callbacks
const handleClick = useCallback((id: string) => {
  onAction(id)
}, [onAction])
```

### Code Splitting

```typescript
// ✅ Lazy load heavy components
const HeavyChart = dynamic(() => import('./HeavyChart'), {
  loading: () => <ChartSkeleton />,
  ssr: false,
})
```

### Virtualization

```typescript
// ✅ Use virtualization for long lists
import { useVirtualizer } from '@tanstack/react-virtual'

const virtualizer = useVirtualizer({
  count: items.length,
  getScrollElement: () => parentRef.current,
  estimateSize: () => 100,
})
```

---

## 🧪 Testing Patterns

### Component Testing

```typescript
import { render, screen } from '@testing-library/react'
import { ComponentName } from './ComponentName'

describe('ComponentName', () => {
  it('renders correctly', () => {
    render(<ComponentName data={mockData} />)
    expect(screen.getByText('Expected Text')).toBeInTheDocument()
  })

  it('handles loading state', () => {
    render(<ComponentName isLoading />)
    expect(screen.getByRole('status')).toBeInTheDocument()
  })
})
```

---

## 📋 Component Checklist

### Before Creating Component

- [ ] **Purpose:** Clear single responsibility?
- [ ] **Location:** Correct directory (ui/{context}/{feature})?
- [ ] **Props:** Well-typed with TypeScript?
- [ ] **Accessibility:** ARIA labels, keyboard support?
- [ ] **Responsive:** Mobile-first design?
- [ ] **Theme:** Supports light/dark mode?

### After Creating Component

- [ ] **Documentation:** JSDoc comments added?
- [ ] **Exports:** Added to index.ts?
- [ ] **Types:** Exported types file?
- [ ] **Tests:** Unit tests written?
- [ ] **Storybook:** Story created (if applicable)?

---

## 🎯 Common Patterns Reference

### Card Component

```typescript
export function Card({
  title,
  description,
  action,
  children,
}: CardProps) {
  return (
    <div className="bg-surface rounded-xl border border-border-light p-6">
      {(title || description) && (
        <div className="mb-4">
          {title && <h3 className="text-heading-md">{title}</h3>}
          {description && (
            <p className="text-body-sm text-fg-muted mt-1">{description}</p>
          )}
        </div>
      )}
      {children}
      {action && (
        <div className="mt-4 flex justify-end">{action}</div>
      )}
    </div>
  )
}
```

### List Component

```typescript
export function List<T>({
  items,
  renderItem,
  emptyState,
}: ListProps<T>) {
  if (items.length === 0) {
    return emptyState || <EmptyState />
  }

  return (
    <ul className="space-y-2">
      {items.map((item, index) => (
        <li key={item.id || index}>{renderItem(item)}</li>
      ))}
    </ul>
  )
}
```

### Filter Component

```typescript
export function FilterBar({
  filters,
  onFilterChange,
}: FilterBarProps) {
  return (
    <div className="flex gap-4 flex-wrap">
      {filters.map((filter) => (
        <Select
          key={filter.key}
          value={filter.value}
          onChange={(value) => onFilterChange(filter.key, value)}
          options={filter.options}
        />
      ))}
    </div>
  )
}
```

---

**Remember:** Components are presentation layers. Business logic belongs in domain/application layers, accessed via React Query hooks or mediator commands/queries.

