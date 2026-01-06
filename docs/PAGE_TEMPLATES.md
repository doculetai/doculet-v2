# Page Templates - Ready to Use

**Copy and customize these templates for consistent page creation**

---

## Template 1: Marketing/Public Page (Server Component)

```typescript
/**
 * Page Name
 *
 * Brief description of page purpose and key features.
 */

import type { Metadata } from 'next'
import { ComponentName } from '@/interface/components/marketing'
import { JsonLd } from '@/interface/components/seo'
import {
  generateOrganizationSchema,
  generateWebSiteSchema,
} from '@/lib/seo/schemas'

export const metadata: Metadata = {
  title: 'Page Title | Doculet',
  description: 'Page description for SEO (150-160 characters)',
  alternates: {
    canonical: '/page-path',
  },
  openGraph: {
    title: 'Page Title',
    description: 'OG description',
    url: '/page-path',
    type: 'website',
  },
}

export default function PageName() {
  return (
    <>
      <JsonLd
        data={generateWebSiteSchema({
          name: 'Doculet',
          url: 'https://doculet.com',
        })}
      />
      <main>
        <ComponentName />
      </main>
    </>
  )
}
```

---

## Template 2: Dashboard List Page (Client Component)

```typescript
'use client'

/**
 * Resource List Page
 *
 * Displays paginated list of resources with filters and search.
 */

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { Button, Input } from '@/interface/components/ui'
import { ResourceCard, EmptyState } from '@/interface/components/{context}'
import { useResources } from '@/lib/react-query/hooks'
import type { ResourceFilters } from '@/lib/react-query/hooks'

// ============================================================================
// Types
// ============================================================================

type FilterStatus = 'all' | 'active' | 'inactive'

// ============================================================================
// Loading Skeleton
// ============================================================================

function PageSkeleton() {
  return (
    <div className="space-y-6">
      <div className="h-10 w-64 bg-surface-raised rounded animate-pulse" />
      <div className="grid gap-4">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="h-24 bg-surface-raised rounded animate-pulse" />
        ))}
      </div>
    </div>
  )
}

// ============================================================================
// Error State
// ============================================================================

function ErrorState({ error }: { error: Error }) {
  return (
    <EmptyState
      title="Unable to load resources"
      description={error.message || 'Something went wrong. Please try again.'}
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

export default function ResourcesPage() {
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all')
  const [page, setPage] = useState(1)
  const limit = 20

  // Build filters
  const filters: ResourceFilters = useMemo(() => {
    const f: ResourceFilters = {}
    if (statusFilter !== 'all') f.status = statusFilter
    if (searchQuery) f.search = searchQuery
    return f
  }, [statusFilter, searchQuery])

  // Fetch data
  const { data, isLoading, error } = useResources(filters, page, limit)

  // Early returns
  if (isLoading) return <PageSkeleton />
  if (error) return <ErrorState error={error} />

  const resources = data?.items ?? []
  const hasMore = data?.hasMore ?? false

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-display-lg">Resources</h1>
          <p className="text-body-md text-fg-muted mt-1">
            Manage your resources
          </p>
        </div>
        <Link href="/resources/new">
          <Button>Create New</Button>
        </Link>
      </div>

      {/* Filters */}
      <div className="flex gap-4 flex-wrap">
        <Input
          placeholder="Search resources..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="flex-1 min-w-[200px]"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as FilterStatus)}
          className="px-4 py-2 bg-surface border border-border-light rounded-lg"
        >
          <option value="all">All Status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      {/* Content */}
      {resources.length === 0 ? (
        <EmptyState
          title="No resources found"
          description="Create your first resource to get started."
          action={
            <Link href="/resources/new">
              <Button>Create Resource</Button>
            </Link>
          }
        />
      ) : (
        <>
          <div className="grid gap-4">
            {resources.map((resource) => (
              <ResourceCard key={resource.id} data={resource} />
            ))}
          </div>

          {/* Pagination */}
          {hasMore && (
            <div className="flex justify-center">
              <Button
                variant="outline"
                onClick={() => setPage((p) => p + 1)}
              >
                Load More
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
```

---

## Template 3: Dashboard Detail Page (Client Component)

```typescript
'use client'

/**
 * Resource Detail Page
 *
 * Displays single resource with full details and actions.
 */

import { use } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Button } from '@/interface/components/ui'
import { ResourceDetailCard, ResourceActions } from '@/interface/components/{context}'
import { useResource, useDeleteResource } from '@/lib/react-query/hooks'
import { toast } from '@/interface/components/ui'

// ============================================================================
// Loading & Error States
// ============================================================================

function DetailSkeleton() {
  return (
    <div className="space-y-6">
      <div className="h-10 w-48 bg-surface-raised rounded animate-pulse" />
      <div className="h-64 bg-surface-raised rounded animate-pulse" />
    </div>
  )
}

function ErrorState({ error }: { error: Error }) {
  return (
    <div className="text-center py-12">
      <h2 className="text-heading-lg text-error">{error.message}</h2>
      <Link href="/resources">
        <Button className="mt-4">Back to Resources</Button>
      </Link>
    </div>
  )
}

// ============================================================================
// Main Component
// ============================================================================

export default function ResourceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = use(params)
  const router = useRouter()
  
  const { data, isLoading, error } = useResource(id)
  const deleteMutation = useDeleteResource()

  if (isLoading) return <DetailSkeleton />
  if (error) return <ErrorState error={error} />
  if (!data) return null

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this resource?')) return
    
    try {
      await deleteMutation.mutateAsync(id)
      toast.success('Resource deleted')
      router.push('/resources')
    } catch (err) {
      toast.error('Failed to delete resource')
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <Link href="/resources" className="text-fg-muted hover:text-fg">
            ← Back to Resources
          </Link>
          <h1 className="text-display-lg mt-2">{data.name}</h1>
        </div>
        <div className="flex gap-2">
          <Link href={`/resources/${id}/edit`}>
            <Button variant="outline">Edit</Button>
          </Link>
          <Button variant="danger" onClick={handleDelete}>
            Delete
          </Button>
        </div>
      </div>

      {/* Content */}
      <ResourceDetailCard data={data} />
      <ResourceActions resourceId={id} />
    </div>
  )
}
```

---

## Template 4: Form Page (Client Component)

```typescript
'use client'

/**
 * Create/Edit Resource Page
 *
 * Form for creating or editing a resource.
 */

import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button, Input } from '@/interface/components/ui'
import { useCreateResource, useUpdateResource, useResource } from '@/lib/react-query/hooks'
import { toast } from '@/interface/components/ui'

// ============================================================================
// Validation Schema
// ============================================================================

const resourceSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  status: z.enum(['active', 'inactive']),
})

type ResourceFormData = z.infer<typeof resourceSchema>

// ============================================================================
// Component
// ============================================================================

export default function ResourceFormPage({
  params,
}: {
  params?: Promise<{ id?: string }>
}) {
  const router = useRouter()
  const id = params ? use(params).id : undefined
  const isEdit = !!id

  // Fetch existing data if editing
  const { data: existingData } = useResource(id!, { enabled: isEdit })

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<ResourceFormData>({
    resolver: zodResolver(resourceSchema),
    defaultValues: existingData || {
      name: '',
      description: '',
      status: 'active',
    },
  })

  // Update form when existing data loads
  useEffect(() => {
    if (existingData) {
      reset(existingData)
    }
  }, [existingData, reset])

  const createMutation = useCreateResource()
  const updateMutation = useUpdateResource()

  const onSubmit = async (data: ResourceFormData) => {
    try {
      if (isEdit) {
        await updateMutation.mutateAsync({ id: id!, ...data })
        toast.success('Resource updated')
      } else {
        await createMutation.mutateAsync(data)
        toast.success('Resource created')
      }
      router.push('/resources')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to save')
    }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-display-lg">
          {isEdit ? 'Edit Resource' : 'Create Resource'}
        </h1>
        <p className="text-body-md text-fg-muted mt-1">
          {isEdit ? 'Update resource details' : 'Add a new resource'}
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <Input
          label="Name"
          {...register('name')}
          error={errors.name?.message}
          required
        />

        <Input
          label="Description"
          {...register('description')}
          error={errors.description?.message}
          multiline
          rows={4}
        />

        <div>
          <label className="block text-label-sm mb-2">Status</label>
          <select
            {...register('status')}
            className="w-full px-4 py-2 bg-surface border border-border-light rounded-lg"
          >
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

        <div className="flex gap-4 justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.back()}
          >
            Cancel
          </Button>
          <Button type="submit" loading={isSubmitting}>
            {isEdit ? 'Update' : 'Create'}
          </Button>
        </div>
      </form>
    </div>
  )
}
```

---

## Template 5: Settings Page (Client Component)

```typescript
'use client'

/**
 * Settings Page
 *
 * User settings with multiple sections.
 */

import { useState } from 'react'
import { SettingsLayout, SettingsNav } from '@/interface/components/settings'
import { ProfileSettings } from './sections/ProfileSettings'
import { SecuritySettings } from './sections/SecuritySettings'
import { NotificationSettings } from './sections/NotificationSettings'

export default function SettingsPage() {
  const [activeSection, setActiveSection] = useState('profile')

  const sections = [
    { id: 'profile', label: 'Profile', component: ProfileSettings },
    { id: 'security', label: 'Security', component: SecuritySettings },
    { id: 'notifications', label: 'Notifications', component: NotificationSettings },
  ]

  const ActiveComponent = sections.find(s => s.id === activeSection)?.component

  return (
    <SettingsLayout>
      <div className="grid lg:grid-cols-4 gap-6">
        <div className="lg:col-span-1">
          <SettingsNav
            sections={sections}
            activeSection={activeSection}
            onSectionChange={setActiveSection}
          />
        </div>
        <div className="lg:col-span-3">
          {ActiveComponent && <ActiveComponent />}
        </div>
      </div>
    </SettingsLayout>
  )
}
```

---

## 🎨 Styling Guidelines

### Use Design Tokens

```typescript
// ✅ Correct
className="bg-surface text-fg border-border-light"

// ❌ Wrong
className="bg-white text-gray-900 border-gray-200"
```

### Responsive Classes

```typescript
className="
  grid 
  grid-cols-1 
  md:grid-cols-2 
  lg:grid-cols-3
  gap-4
"
```

### Spacing Scale

```typescript
// Use: 4, 6, 8, 12, 16, 20, 24, 32, 40, 48, 64
className="space-y-6 p-8 gap-4"
```

---

## 📋 Quick Checklist

- [ ] Metadata defined (for SEO)
- [ ] Loading skeleton matches content
- [ ] Error state is user-friendly
- [ ] Empty state is contextual
- [ ] Responsive design (mobile-first)
- [ ] Accessibility (ARIA, keyboard nav)
- [ ] Uses React Query hooks
- [ ] No direct API calls
- [ ] TypeScript types defined
- [ ] JSDoc comments added

---

**Copy these templates and customize for your specific page needs!**

