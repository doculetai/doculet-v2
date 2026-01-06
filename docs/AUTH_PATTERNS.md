# Authentication Patterns Guide

This document outlines the authentication patterns used throughout the Doculet V2 application. All pages and components must follow these patterns to ensure proper security and user experience.

## Architecture Overview

The authentication system uses a layered approach:

1. **Layout-level auth**: Dashboard layouts handle role-based authentication
2. **Page-level auth**: Server components can add additional checks
3. **Client-side auth**: Client components use hooks for real-time auth state
4. **Modal auth**: Modals verify authentication before rendering

## Layout-Based Authentication

### Pattern

Dashboard layouts (`src/app/(dashboard)/*/layout.tsx`) handle authentication at the layout level using `requireRole()`.

**Example:**
```typescript
// src/app/(dashboard)/admin/layout.tsx
export default async function AdminLayout({ children }) {
  // Require admin role - redirects if not authenticated or wrong role
  const { user } = await requireRole(['admin'])
  
  // Fetch profile data
  const profile = await fetchProfile(user.email)
  
  // Build user info and render dashboard client
  return <AdminDashboardClient user={userInfo}>{children}</AdminDashboardClient>
}
```

**Benefits:**
- Single point of authentication
- All child pages inherit protection
- Consistent user data across pages

**When to use:**
- All dashboard routes (`/student/*`, `/admin/*`, etc.)
- Routes that require specific roles

---

## Server Component Authentication

### Pattern

Server components can use `requireAuth()` or `requireRole()` for additional checks.

**Example:**
```typescript
// src/app/(dashboard)/admin/page.tsx
export default async function AdminDashboardPage() {
  // Layout already handles auth, but we can add additional checks if needed
  // Usually just fetch data
  const data = await fetchDashboardData()
  return <AdminDashboardPageClient initialData={data} />
}
```

**Note:** In most cases, layouts handle auth, so server components just fetch data.

**When to use:**
- When you need additional permission checks beyond role
- When fetching user-specific data that requires verification

---

## Client Component Authentication

### Pattern

Client components use the `usePageAuth()` hook to verify authentication and handle unauthorized access.

**Example:**
```typescript
// src/app/(dashboard)/admin/users/AdminUsersPageClient.tsx
'use client'

import { usePageAuth } from '@/hooks/usePageAuth'

export function AdminUsersPageClient() {
  const { user, loading, isAuthorized } = usePageAuth(['admin'])
  
  if (loading) {
    return <LoadingSpinner />
  }
  
  if (!isAuthorized) {
    return null // Will redirect via hook
  }
  
  // Render page content
  return <div>...</div>
}
```

**Benefits:**
- Real-time auth state updates
- Automatic redirects for unauthorized users
- Loading states during auth verification

**When to use:**
- All client components in dashboard routes
- Components that need real-time auth state
- Pages with interactive features

---

## Modal Authentication

### Pattern 1: Using Modal Component Props

The `Modal` component supports `requireAuth` and `requiredRole` props.

**Example:**
```typescript
<Modal
  open={isOpen}
  onClose={onClose}
  title="Create User"
  requireAuth={true}
  requiredRole={['admin']}
>
  {/* Modal content */}
</Modal>
```

**Benefits:**
- Automatic auth checks
- Modal won't render if unauthorized
- Simple to implement

**When to use:**
- Simple modals with standard auth requirements
- Modals that only need role-based access

---

### Pattern 2: Using useModalAuth Hook

For more complex modal state management, use the `useModalAuth` hook.

**Example:**
```typescript
import { useModalAuth } from '@/hooks/useModalAuth'

function MyComponent() {
  const { isOpen, openModal, closeModal, canOpen } = useModalAuth(['admin'])
  
  const handleAction = () => {
    if (!canOpen) {
      // Hook will show error toast
      return
    }
    openModal()
  }
  
  return (
    <>
      <Button onClick={handleAction}>Open Modal</Button>
      <Modal open={isOpen} onClose={closeModal}>
        {/* Modal content */}
      </Modal>
    </>
  )
}
```

**Benefits:**
- Centralized modal state management
- Automatic error handling
- Can check auth before opening

**When to use:**
- Complex modals with conditional logic
- Modals that need to check auth before opening
- Modals with multiple auth requirements

---

## Hooks Reference

### useAuth

Provides current user state and loading status.

```typescript
import { useAuth } from '@/hooks/useAuth'

function MyComponent() {
  const { user, loading } = useAuth()
  
  if (loading) return <LoadingSpinner />
  if (!user) return <LoginPrompt />
  
  return <div>Welcome, {user.email}</div>
}
```

**Returns:**
- `user: AuthUser | null` - Current user with id, email, and role
- `loading: boolean` - Whether auth state is being verified

---

### usePageAuth

Page-level authentication with automatic redirects.

```typescript
import { usePageAuth } from '@/hooks/usePageAuth'

function MyPage() {
  const { user, loading, isAuthorized } = usePageAuth(['admin'])
  
  if (loading) return <LoadingSpinner />
  if (!isAuthorized) return null // Redirects automatically
  
  return <div>Page content</div>
}
```

**Parameters:**
- `requiredRole?: UserRole[]` - Optional array of allowed roles

**Returns:**
- `user: AuthUser | null` - Current user
- `loading: boolean` - Loading state
- `isAuthorized: boolean` - Whether user is authorized

**Behavior:**
- Redirects to `/login` if not authenticated
- Redirects to `/forbidden` if wrong role
- Only redirects after loading completes

---

### useModalAuth

Modal authentication with state management.

```typescript
import { useModalAuth } from '@/hooks/useModalAuth'

function MyComponent() {
  const { isOpen, openModal, closeModal, canOpen } = useModalAuth(['admin'])
  
  return (
    <>
      <Button onClick={openModal} disabled={!canOpen}>
        Open Modal
      </Button>
      <Modal open={isOpen} onClose={closeModal}>
        Content
      </Modal>
    </>
  )
}
```

**Parameters:**
- `requiredRole?: UserRole[]` - Optional array of allowed roles

**Returns:**
- `isOpen: boolean` - Modal open state
- `openModal: () => void` - Function to open modal (checks auth)
- `closeModal: () => void` - Function to close modal
- `canOpen: boolean` - Whether user can open modal
- `user: AuthUser | null` - Current user
- `loading: boolean` - Loading state

**Behavior:**
- Shows error toast if trying to open without auth
- Prevents modal from opening if unauthorized

---

## Server Actions Reference

### requireAuth

Requires authentication, redirects to login if not authenticated.

```typescript
import { requireAuth } from '@/lib/auth/actions'

export default async function MyPage() {
  const user = await requireAuth()
  // User is guaranteed to be authenticated
  return <div>Welcome, {user.email}</div>
}
```

**Returns:** `User` - Authenticated user

**Throws:** Redirects to `/login` if not authenticated

---

### requireRole

Requires specific role(s), redirects if not authorized.

```typescript
import { requireRole } from '@/lib/auth/actions'

export default async function AdminPage() {
  const { user, role } = await requireRole(['admin'])
  // User is guaranteed to be admin
  return <div>Admin dashboard</div>
}
```

**Parameters:**
- `allowedRoles: UserRole[]` - Array of allowed roles
- `redirectTo?: string` - Optional redirect URL (defaults to `/forbidden`)

**Returns:** `{ user: User, role: UserRole }`

**Throws:** 
- Redirects to `/onboarding` if no role
- Redirects to user's dashboard or `/forbidden` if wrong role

---

## User Roles

```typescript
type UserRole = 'student' | 'sponsor' | 'university' | 'admin' | 'partner'
```

### Role Hierarchy

- **admin**: Full system access
- **university**: University-specific features
- **sponsor**: Sponsor-specific features
- **student**: Student-specific features
- **partner**: Partner API access

---

## Error Handling

### Unauthorized Access

**Server Components:**
- `requireAuth()` and `requireRole()` automatically redirect
- No additional error handling needed

**Client Components:**
- `usePageAuth()` automatically redirects
- Show loading state while redirecting

**Modals:**
- Modal component returns `null` if unauthorized
- `useModalAuth` shows error toast

### Loading States

Always show loading states during auth verification:

```typescript
const { user, loading } = useAuth()

if (loading) {
  return <LoadingSpinner />
}
```

---

## Best Practices

1. **Trust Layouts**: If a layout handles auth, don't duplicate checks in pages
2. **Use Hooks in Clients**: Always use `usePageAuth()` in client components
3. **Show Loading States**: Never render content while `loading === true`
4. **Handle Errors Gracefully**: Redirect or show appropriate messages
5. **Test All Roles**: Verify each role can/cannot access appropriate routes

---

## Common Patterns

### Dashboard Page Pattern

```typescript
// layout.tsx (Server)
export default async function DashboardLayout({ children }) {
  const { user } = await requireRole(['admin'])
  return <DashboardClient user={user}>{children}</DashboardClient>
}

// page.tsx (Server)
export default async function DashboardPage() {
  const data = await fetchData()
  return <DashboardPageClient initialData={data} />
}

// DashboardPageClient.tsx (Client)
'use client'
export function DashboardPageClient({ initialData }) {
  const { user, loading } = usePageAuth(['admin'])
  if (loading) return <LoadingSpinner />
  // Render content
}
```

### Modal Pattern

```typescript
// Simple modal
<Modal requireAuth={true} requiredRole={['admin']}>
  Content
</Modal>

// Complex modal
const { isOpen, openModal, closeModal } = useModalAuth(['admin'])
<Modal open={isOpen} onClose={closeModal}>
  Content
</Modal>
```

---

## Testing

1. **Test Unauthenticated Access**: Verify redirects to login
2. **Test Wrong Role**: Verify redirects to appropriate dashboard
3. **Test Correct Role**: Verify access granted
4. **Test Modal Auth**: Verify modals don't open without auth
5. **Test Loading States**: Verify loading indicators show

---

## Reference Files

- Hooks: `src/hooks/useAuth.ts`, `src/hooks/usePageAuth.ts`, `src/hooks/useModalAuth.ts`
- Server Actions: `src/lib/auth/actions.ts`
- Modal Component: `src/interface/components/ui/Modal.tsx`
- Layout Examples: `src/app/(dashboard)/*/layout.tsx`

