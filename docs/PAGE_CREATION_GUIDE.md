# Page Creation Guide - DDD & Clean Architecture

**Principles:** Domain-Driven Design + Clean Architecture + Best UX Practices  
**Last Updated:** January 2026

---

## 🎯 Core Principles

### 1. **Layer Separation (Clean Architecture)**
```
┌─────────────────────────────────────┐
│  Page (Interface Layer)            │  ← UI, Presentation Logic
├─────────────────────────────────────┤
│  React Query Hooks (Application)   │  ← Data Fetching, State Management
├─────────────────────────────────────┤
│  API Routes (Application)          │  ← Use Cases, Command/Query Handlers
├─────────────────────────────────────┤
│  Domain Layer                      │  ← Business Logic, Entities, Value Objects
└─────────────────────────────────────┘
```

### 2. **Bounded Context Alignment**
- Pages should align with domain contexts (User, Document, Verification, etc.)
- Component organization mirrors domain structure
- Data flows through application layer, never directly to domain

### 3. **User Experience First**
- Progressive enhancement (skeleton → loading → content → error)
- Accessible by default (WCAG 2.1 AA)
- Responsive design (mobile-first)
- Consistent interaction patterns

---

## 📁 Page Structure Patterns

### Pattern 1: Server Component Page (Marketing/Public)

**Use When:**
- Static or server-rendered content
- SEO-critical pages
- No client-side interactivity needed

**Structure:**
```typescript
/**
 * Page Name
 *
 * Brief description of page purpose and key features.
 * Follows marketing/public page conventions.
 */

import type { Metadata } from 'next'
import { ComponentName } from '@/interface/components/marketing'
import { JsonLd } from '@/interface/components/seo'

// ============================================================================
// Metadata (SEO)
// ============================================================================

export const metadata: Metadata = {
  title: 'Page Title | Doculet',
  description: 'Page description for SEO (150-160 chars)',
  alternates: {
    canonical: '/page-path',
  },
  openGraph: {
    title: 'Page Title',
    description: 'OG description',
    url: '/page-path',
  },
}

// ============================================================================
// Page Component
// ============================================================================

export default function PageName() {
  return (
    <>
      {/* JSON-LD Schema */}
      <JsonLd data={generateSchema()} />
      
      {/* Page Content */}
      <main>
        <ComponentName />
      </main>
    </>
  )
}
```

**Example:** `src/app/(marketing)/about/page.tsx`

---

### Pattern 2: Client Component Page (Dashboard/Interactive)

**Use When:**
- Requires client-side interactivity
- Data fetching with React Query
- Forms, filters, real-time updates

**Structure:**
```typescript
'use client'

/**
 * Page Name
 *
 * Description of page functionality and data sources.
 * Uses React Query for data fetching.
 */

import { useState, useMemo } from 'react'
import { Button, Input } from '@/interface/components/ui'
import { ComponentName } from '@/interface/components/{context}'
import { useQuery, useMutation } from '@/lib/react-query/hooks'
import { EmptyState, LoadingSkeleton } from '@/interface/components/{context}'

// ============================================================================
// Types
// ============================================================================

interface PageState {
  // Local UI state only
}

// ============================================================================
// Loading & Error States
// ============================================================================

function PageSkeleton() {
  return (
    <div className="space-y-6">
      {/* Match actual content structure */}
      <LoadingSkeleton />
    </div>
  )
}

function PageError({ error }: { error: Error }) {
  return (
    <EmptyState
      title="Something went wrong"
      description={error.message}
      action={
        <Button onClick={() => window.location.reload()}>
          Try Again
        </Button>
      }
    />
  )
}

// ============================================================================
// Main Page Component
// ============================================================================

export default function PageName() {
  const [filters, setFilters] = useState({})
  const [page, setPage] = useState(1)

  // Data fetching via React Query hooks (Application Layer)
  const { data, isLoading, error } = useQuery({
    queryKey: ['resource', filters, page],
    queryFn: () => fetchData(filters, page),
  })

  // Derived state
  const processedData = useMemo(() => {
    if (!data) return null
    // Transform data for UI
    return data
  }, [data])

  // Early returns for loading/error states
  if (isLoading) return <PageSkeleton />
  if (error) return <PageError error={error} />
  if (!processedData) return <EmptyState />

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-display-lg">Page Title</h1>
          <p className="text-body-md text-fg-muted mt-1">
            Page description
          </p>
        </div>
        <Button>Primary Action</Button>
      </div>

      {/* Filters/Search */}
      <div className="flex gap-4">
        <Input
          placeholder="Search..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {/* Content */}
      <div className="grid gap-4">
        {processedData.items.map((item) => (
          <ComponentName key={item.id} data={item} />
        ))}
      </div>

      {/* Pagination */}
      {processedData.hasMore && (
        <Button onClick={() => setPage(p => p + 1)}>
          Load More
        </Button>
      )}
    </div>
  )
}
```

**Example:** `src/app/(dashboard)/student/documents/page.tsx`

---

### Pattern 3: Hybrid Page (Server + Client)

**Use When:**
- Need SEO metadata (server)
- Require client interactivity
- Initial data from server, updates from client

**Structure:**
```typescript
import type { Metadata } from 'next'
import { PageClient } from './PageClient'

export const metadata: Metadata = {
  title: 'Page Title',
  description: 'Page description',
}

// Server component for metadata
export default async function PageName() {
  // Fetch initial data server-side if needed
  const initialData = await fetchInitialData()

  return <PageClient initialData={initialData} />
}
```

```typescript
// PageClient.tsx
'use client'

export function PageClient({ initialData }: { initialData: any }) {
  // Client-side logic
  return <div>...</div>
}
```

---

## 🎨 Component Organization

### Directory Structure

```
src/interface/components/
├── ui/                    # Generic UI primitives (Button, Input, Card)
├── layout/                # Layout components (DashboardLayout, Sidebar)
├── {context}/             # Context-specific components
│   ├── student/          # Student domain components
│   ├── sponsor/           # Sponsor domain components
│   ├── university/        # University domain components
│   ├── admin/            # Admin domain components
│   └── marketing/        # Marketing/public components
└── {feature}/            # Feature-specific components
    ├── auth/             # Authentication components
    ├── notifications/   # Notification components
    └── settings/         # Settings components
```

### Component Naming Conventions

1. **Domain Components:** Match domain context
   - `DocumentCard` (student domain)
   - `AttestationCard` (sponsor domain)
   - `ApplicationCard` (university domain)

2. **Feature Components:** Match feature name
   - `LoginForm` (auth feature)
   - `NotificationCenter` (notifications feature)

3. **UI Primitives:** Generic names
   - `Button`, `Input`, `Card`, `Modal`

---

## 🔄 Data Fetching Patterns

### Pattern 1: React Query Hooks (Recommended)

**Location:** `src/lib/react-query/hooks/`

```typescript
// hooks/documents.ts
import { useQuery, useMutation } from '@tanstack/react-query'
import { getMediator } from '@/application/mediator-instance'
import { GetUserDocumentsQuery } from '@/application/document'

export function useDocuments(
  filters: DocumentFilters,
  page: number = 1,
  limit: number = 20
) {
  return useQuery({
    queryKey: ['documents', filters, page, limit],
    queryFn: async () => {
      const mediator = await getMediator()
      const result = await mediator.query(
        new GetUserDocumentsQuery(userId, { filters, page, limit })
      )
      
      if (!Result.isOk(result)) {
        throw new Error(result.error.message)
      }
      
      return result.value
    },
    staleTime: 30000, // 30 seconds
  })
}
```

**Usage in Page:**
```typescript
const { data, isLoading, error } = useDocuments(filters, page)
```

### Pattern 2: Direct API Calls (Avoid)

**❌ Don't do this:**
```typescript
const response = await fetch('/api/v2/documents')
const data = await response.json()
```

**✅ Do this instead:**
```typescript
const { data } = useDocuments()
```

---

## 🎯 UX Best Practices

### 1. Loading States

**Progressive Loading:**
```typescript
// Skeleton that matches content structure
function PageSkeleton() {
  return (
    <div className="space-y-4">
      {[...Array(3)].map((_, i) => (
        <div key={i} className="animate-pulse">
          <div className="h-20 bg-surface-raised rounded" />
        </div>
      ))}
    </div>
  )
}
```

**Shimmer Effect:**
```typescript
<div className="relative overflow-hidden">
  <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-transparent via-white/10 to-transparent" />
  {/* Content */}
</div>
```

### 2. Error Handling

**User-Friendly Errors:**
```typescript
function ErrorState({ error }: { error: Error }) {
  return (
    <EmptyState
      title="Unable to load data"
      description={getErrorMessage(error)}
      action={
        <Button onClick={handleRetry}>
          Try Again
        </Button>
      }
    />
  )
}

function getErrorMessage(error: Error): string {
  // Map domain errors to user-friendly messages
  if (error.message.includes('NotFound')) {
    return 'The requested resource was not found.'
  }
  if (error.message.includes('Unauthorized')) {
    return 'You need to sign in to view this content.'
  }
  return 'Something went wrong. Please try again.'
}
```

### 3. Empty States

**Contextual Empty States:**
```typescript
<EmptyState
  icon={<DocumentIcon />}
  title="No documents yet"
  description="Upload your first document to get started with verification."
  action={
    <Link href="/documents/upload">
      <Button>Upload Document</Button>
    </Link>
  }
/>
```

### 4. Form Validation

**Client-Side Validation:**
```typescript
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

const schema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
})

export function FormComponent() {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    mode: 'onBlur', // Validate on blur
  })

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <Input
        {...register('email')}
        error={errors.email?.message}
      />
      <Button type="submit" loading={isSubmitting}>
        Submit
      </Button>
    </form>
  )
}
```

### 5. Accessibility

**Required ARIA Attributes:**
```typescript
<button
  aria-label="Close dialog"
  aria-describedby="dialog-description"
>
  <CloseIcon />
</button>

<div role="alert" aria-live="polite">
  {error && <ErrorMessage message={error} />}
</div>
```

**Keyboard Navigation:**
- All interactive elements must be keyboard accessible
- Focus management in modals
- Skip links for main content

---

## 🎨 Design System Consistency

### Color Palette

```typescript
// Use semantic color tokens
className="bg-brand text-white"           // Primary brand color
className="bg-surface text-fg"           // Surface background
className="text-fg-muted"                 // Muted text
className="border-border-light"          // Light borders
```

**Available Tokens:**
- `brand`, `brand-hover`
- `surface`, `surface-raised`, `surface-hover`
- `fg`, `fg-muted`, `fg-disabled`
- `border`, `border-light`
- `success`, `error`, `warning`, `info`

### Typography Scale

```typescript
className="text-display-2xl"  // Hero headings
className="text-display-lg"   // Page titles
className="text-heading-md"   // Section headings
className="text-body-md"      // Body text
className="text-label-sm"     // Labels, captions
```

### Spacing

```typescript
// Use Tailwind spacing scale
className="space-y-4"    // Vertical spacing
className="gap-4"        // Grid/flex gap
className="p-6"         // Padding
className="mt-8"        // Margin
```

### Component Sizes

```typescript
<Button size="sm" />   // xs, sm, md, lg, xl
<Input size="md" />   // xs, sm, md, lg, xl
```

---

## 📱 Responsive Design

### Mobile-First Approach

```typescript
<div className="
  grid 
  grid-cols-1           // Mobile: 1 column
  md:grid-cols-2        // Tablet: 2 columns
  lg:grid-cols-3        // Desktop: 3 columns
  gap-4
">
```

### Breakpoints

- `sm`: 640px (Mobile landscape)
- `md`: 768px (Tablet)
- `lg`: 1024px (Desktop)
- `xl`: 1280px (Large desktop)

### Touch Targets

```typescript
// Minimum 44x44px for touch targets
<Button size="md" />  // h-10 = 40px (add padding)
<Button size="lg" />  // h-12 = 48px (recommended)
```

---

## 🔐 Security & Performance

### 1. Server-Side Validation

**Always validate on server:**
```typescript
// API Route
export async function POST(req: NextRequest) {
  const body = await req.json()
  const validated = validateBody(schema, body) // Zod validation
  
  const mediator = await getMediator()
  const result = await mediator.send(
    new CreateDocumentCommand(validated)
  )
  
  // Handle result...
}
```

### 2. Data Sanitization

**Sanitize user input:**
```typescript
import { sanitize } from '@/lib/security'

const safeContent = sanitize(userInput)
```

### 3. Image Optimization

```typescript
import Image from 'next/image'

<Image
  src={imageUrl}
  alt="Description"
  width={400}
  height={300}
  loading="lazy"
  placeholder="blur"
/>
```

### 4. Code Splitting

**Dynamic imports for heavy components:**
```typescript
const HeavyComponent = dynamic(() => import('./HeavyComponent'), {
  loading: () => <Skeleton />,
  ssr: false, // If not needed for SSR
})
```

---

## 📋 Page Checklist

### Before Creating a Page

- [ ] **Route Structure:** Does it follow existing patterns?
- [ ] **Metadata:** SEO metadata defined?
- [ ] **Layout:** Uses correct layout (dashboard/marketing/public)?
- [ ] **Components:** Reuses existing components?
- [ ] **Data Fetching:** Uses React Query hooks?
- [ ] **Error Handling:** User-friendly error states?
- [ ] **Loading States:** Skeleton components match content?
- [ ] **Empty States:** Contextual empty states?
- [ ] **Accessibility:** ARIA labels, keyboard navigation?
- [ ] **Responsive:** Mobile-first design?
- [ ] **Performance:** Code splitting, image optimization?

### After Creating a Page

- [ ] **TypeScript:** No type errors (`npx tsc --noEmit`)
- [ ] **Linting:** No lint errors (`npm run lint`)
- [ ] **Testing:** Manual testing on mobile/desktop
- [ ] **Accessibility:** Screen reader testing
- [ ] **Performance:** Lighthouse score > 90
- [ ] **Documentation:** JSDoc comments added

---

## 🎯 Example: Creating a New Page

### Step 1: Determine Page Type

**Question:** Is this a marketing page or dashboard page?

- **Marketing:** Use `(marketing)` route group, server component
- **Dashboard:** Use `(dashboard)/{role}` route group, client component

### Step 2: Create Page File

```bash
# Marketing page
touch src/app/(marketing)/how-it-works/page.tsx

# Dashboard page
touch src/app/(dashboard)/student/credits/page.tsx
```

### Step 3: Implement Page Structure

**Marketing Page:**
```typescript
import type { Metadata } from 'next'
import { HowItWorksContent } from '@/interface/components/marketing'

export const metadata: Metadata = {
  title: 'How It Works | Doculet',
  description: 'Learn how Doculet verifies documents...',
}

export default function HowItWorksPage() {
  return <HowItWorksContent />
}
```

**Dashboard Page:**
```typescript
'use client'

import { useCredits } from '@/lib/react-query/hooks'
import { CreditsCard, EmptyState } from '@/interface/components/student'

export default function CreditsPage() {
  const { data, isLoading, error } = useCredits()
  
  if (isLoading) return <CreditsSkeleton />
  if (error) return <ErrorState error={error} />
  
  return (
    <div className="space-y-6">
      <h1 className="text-display-lg">Credits</h1>
      <CreditsCard data={data} />
    </div>
  )
}
```

### Step 4: Create Components (if needed)

```typescript
// src/interface/components/student/CreditsCard.tsx
export function CreditsCard({ data }: { data: CreditsData }) {
  return (
    <Card>
      {/* Component content */}
    </Card>
  )
}
```

### Step 5: Create React Query Hook (if needed)

```typescript
// src/lib/react-query/hooks/credits.ts
export function useCredits() {
  return useQuery({
    queryKey: ['credits'],
    queryFn: async () => {
      const mediator = await getMediator()
      const result = await mediator.query(new GetCreditsQuery())
      if (!Result.isOk(result)) throw result.error
      return result.value
    },
  })
}
```

### Step 6: Test & Refine

1. Test loading states
2. Test error states
3. Test empty states
4. Test responsive design
5. Test accessibility

---

## 🚀 Quick Reference

### Common Patterns

**Page with Filters:**
```typescript
const [filters, setFilters] = useState({})
const { data } = useQuery(['resource', filters], () => fetch(filters))
```

**Page with Pagination:**
```typescript
const [page, setPage] = useState(1)
const { data } = useQuery(['resource', page], () => fetch(page))
```

**Page with Mutations:**
```typescript
const mutation = useMutation({
  mutationFn: (data) => createResource(data),
  onSuccess: () => {
    queryClient.invalidateQueries(['resources'])
    toast.success('Created successfully')
  },
})
```

**Form Page:**
```typescript
const { register, handleSubmit, formState: { errors } } = useForm({
  resolver: zodResolver(schema),
})
```

---

## 📚 Related Documentation

- [DDD Implementation Plan](./DDD-IMPLEMENTATION-PLAN.md)
- [Interface Layer Plan](./INTERFACE_LAYER_PLAN.md)
- [Component Library](./COMPONENT_LIBRARY.md)
- [API Patterns](./API_PATTERNS.md)

---

**Remember:** Pages are thin presentation layers. Business logic belongs in the domain layer, orchestration in the application layer, and UI logic in components.

