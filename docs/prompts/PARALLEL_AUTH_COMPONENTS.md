# Parallel Auth Components Development Plan

> **Version**: 2.0.76  
> **Architecture**: Domain-Driven Design (DDD) + Clean Architecture (CA)  
> **Goal**: Build auth components in parallel with uniformity and quality control

---

## Overview

This document outlines a parallel development strategy for building authentication components across multiple frontend agents while maintaining:
- **Uniformity**: Consistent patterns, naming, and structure
- **Quality Control**: Type safety, accessibility, and error handling
- **DDD/CA Compliance**: Proper layer separation and domain modeling

---

## Architecture Layers & Responsibilities

### Layer Mapping (DDD → Clean Architecture)

```
┌─────────────────────────────────────────────────────────────┐
│ INTERFACE LAYER (Outer)                                     │
│ src/interface/components/auth/                             │
│ ─────────────────────────────────────────────────────────── │
│ • React Components (UI)      • Form Validation (Zod)        │
│ • Page Components            • API Client Hooks            │
│ • Component Props Types      • Error Boundaries            │
├─────────────────────────────────────────────────────────────┤
│ APPLICATION LAYER (Use Cases)                              │
│ src/application/auth/                                       │
│ ─────────────────────────────────────────────────────────── │
│ • Commands/Queries          • DTOs                         │
│ • Handlers                  • Mediator Integration         │
├─────────────────────────────────────────────────────────────┤
│ DOMAIN LAYER (Core Business Logic)                         │
│ src/domain/auth/                                            │
│ ─────────────────────────────────────────────────────────── │
│ • Aggregates                • Value Objects                │
│ • Domain Events             • Repository Interfaces        │
│ • Domain Services           • Business Rules               │
├─────────────────────────────────────────────────────────────┤
│ INFRASTRUCTURE LAYER (External Services)                   │
│ src/infrastructure/auth/                                    │
│ ─────────────────────────────────────────────────────────── │
│ • Repository Implementations • External API Adapters        │
│ • Supabase Client           • Email Service                │
└─────────────────────────────────────────────────────────────┘
```

---

## Parallel Agent Assignment

### Agent 1: Core Auth Forms
**Scope**: Primary authentication flows
- LoginForm
- SignupForm  
- ForgotPasswordForm
- ResetPasswordForm

### Agent 2: Advanced Auth Features
**Scope**: MFA, Magic Links, Social Auth
- TotpSetupModal
- TotpVerifyForm
- MagicLinkForm
- GoogleSignInButton
- SessionsTable

### Agent 3: Auth Infrastructure & Pages
**Scope**: Layouts, Pages, API Routes
- AuthCard
- AuthHeader
- Auth Layout
- Auth Pages (login, signup, etc.)
- Auth API Routes

### Agent 4: Shared Utilities & Quality Control
**Scope**: Shared patterns, validation, testing
- Schemas (Zod)
- Types
- Utils
- Error handling
- Component tests

---

## Shared Contracts & Interfaces

### 1. Component Props Pattern

All auth components MUST follow this pattern:

```typescript
/**
 * ComponentName Props
 * 
 * @description Brief description of component purpose
 */
export interface ComponentNameProps {
  // Required props first
  requiredProp: string
  
  // Optional props with defaults
  optionalProp?: string
  
  // Callback props
  onSuccess?: (result: AuthActionResult) => void
  onError?: (error: string, code?: string) => void
  
  // Configuration props
  showFeature?: boolean
  redirectTo?: string
}

/**
 * ComponentName Component
 * 
 * @description Detailed component description
 * 
 * @example
 * ```tsx
 * <ComponentName 
 *   requiredProp="value"
 *   onSuccess={(result) => console.log(result)}
 * />
 * ```
 */
export function ComponentName({
  requiredProp,
  optionalProp = 'default',
  onSuccess,
  onError,
  showFeature = true,
  redirectTo,
}: ComponentNameProps) {
  // Implementation
}
```

### 2. Form Validation Pattern

All forms MUST use React Hook Form + Zod:

```typescript
import { useForm, type SubmitHandler } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { formSchema, type FormData } from './schemas'

export function FormComponent() {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(formSchema),
    mode: 'onBlur', // Validate on blur and submit
    defaultValues: {
      // Provide defaults
    },
  })

  const onSubmit: SubmitHandler<FormData> = async (data) => {
    // Handle submission
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      {/* Form fields */}
    </form>
  )
}
```

### 3. API Integration Pattern

All API calls MUST follow this pattern:

```typescript
async function handleApiCall(data: FormData) {
  try {
    const response = await fetch('/api/v2/auth/endpoint', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })

    const result: AuthActionResult = await response.json()

    if (!response.ok) {
      const errorMessage = result.errorCode
        ? getAuthErrorMessage(result.errorCode)
        : result.error || 'An unexpected error occurred'
      throw new Error(errorMessage)
    }

    return result
  } catch (error) {
    // Handle error
    throw error
  }
}
```

### 4. Error Handling Pattern

```typescript
import { getAuthErrorMessage } from './utils'

// In component
const [formError, setFormError] = useState<string | null>(null)

try {
  const result = await handleApiCall(data)
  // Success handling
} catch (error) {
  const message = error instanceof Error 
    ? error.message 
    : 'An unexpected error occurred'
  setFormError(message)
}
```

### 5. Loading States Pattern

```typescript
const [isLoading, setIsLoading] = useState(false)

<Button
  type="submit"
  loading={isLoading}
  loadingText="Processing..."
  disabled={isLoading}
>
  Submit
</Button>
```

---

## Quality Control Standards

### TypeScript Requirements

- ✅ Strict mode enabled
- ✅ No `any` types (use `unknown` if needed)
- ✅ All props must have interfaces
- ✅ All functions must have explicit return types
- ✅ All components must have JSDoc comments
- ✅ Use `readonly` for immutable props

### Accessibility Requirements (WCAG 2.1 AA)

- ✅ All interactive elements keyboard accessible
- ✅ All form fields have proper labels
- ✅ Error messages have `role="alert"` and `aria-live="polite"`
- ✅ Loading states announced to screen readers
- ✅ Focus management in modals
- ✅ Semantic HTML elements

### Styling Requirements

- ✅ Use Tailwind CSS classes only
- ✅ Follow existing design tokens (see `src/interface/components/ui/types.ts`)
- ✅ Responsive design (mobile-first)
- ✅ Dark mode support (use CSS variables)
- ✅ Consistent spacing (use Tailwind spacing scale)

### Component Structure Requirements

```typescript
'use client' // If using hooks

/**
 * Component JSDoc
 */
import { useState } from 'react'
// ... other imports

// Types (if component-specific)
interface LocalType {
  // ...
}

// Component
export function ComponentName(props: ComponentNameProps) {
  // 1. State declarations
  const [state, setState] = useState()
  
  // 2. Hooks (useEffect, useCallback, etc.)
  
  // 3. Event handlers
  
  // 4. Render
  return (
    // JSX
  )
}

// Display name for debugging
ComponentName.displayName = 'ComponentName'

// Export types
export type { ComponentNameProps }
```

---

## Shared Dependencies

### Required Imports (Always Available)

```typescript
// UI Components
import { Button } from '@/interface/components/ui/Button'
import { Input } from '@/interface/components/ui/Input'
import { Modal } from '@/interface/components/ui/Modal'
import { Card } from '@/interface/components/ui/Card'
import { Toast } from '@/interface/components/ui/Toast'

// Auth Components (from shared)
import type { AuthActionResult, UserRole } from '@/interface/components/auth/types'
import { getAuthErrorMessage } from '@/interface/components/auth/utils'

// Utilities
import { cn } from '@/lib/utils'

// Next.js
import Link from 'next/link'
import { useRouter } from 'next/navigation'
```

### Shared Types (Reference)

```typescript
// From src/interface/components/auth/types.ts
export interface AuthActionResult {
  success: boolean
  error?: string
  errorCode?: string
  redirectTo?: string
  requiresMfa?: boolean
  factorId?: string
}

export type UserRole = 'student' | 'sponsor' | 'university' | 'admin'
export type SignupRole = 'student' | 'sponsor' | 'university'
```

### Shared Schemas (Reference)

```typescript
// From src/interface/components/auth/schemas.ts
export const loginSchema = z.object({ ... })
export const signupSchema = z.object({ ... })
export const forgotPasswordSchema = z.object({ ... })
export const resetPasswordSchema = z.object({ ... })
export const magicLinkSchema = z.object({ ... })
export const totpVerifySchema = z.object({ ... })
```

---

## Component Specifications

### Agent 1: Core Auth Forms

#### LoginForm
- **File**: `src/interface/components/auth/LoginForm.tsx`
- **Props**: `LoginFormProps` (see types.ts)
- **Features**:
  - Email/password input
  - Remember me checkbox
  - Forgot password link
  - Magic link option
  - Google sign-in button
  - MFA handling (TotpVerifyForm integration)
- **Validation**: `loginSchema`
- **API**: `POST /api/v2/auth/login`

#### SignupForm
- **File**: `src/interface/components/auth/SignupForm.tsx`
- **Props**: `SignupFormProps`
- **Features**:
  - Email, password, confirm password
  - First name, last name
  - Role selector (student/sponsor/university)
  - Terms acceptance checkbox
  - Password strength meter
  - Google sign-up button
- **Validation**: `signupSchema`
- **API**: `POST /api/v2/auth/register`

#### ForgotPasswordForm
- **File**: `src/interface/components/auth/ForgotPasswordForm.tsx`
- **Props**: `ForgotPasswordFormProps`
- **Features**:
  - Email input
  - Success message after submission
  - Back to login link
- **Validation**: `forgotPasswordSchema`
- **API**: `POST /api/v2/auth/password-reset`

#### ResetPasswordForm
- **File**: `src/interface/components/auth/ResetPasswordForm.tsx`
- **Props**: `ResetPasswordFormProps`
- **Features**:
  - Password and confirm password inputs
  - Token validation (from URL)
  - Password strength meter
  - Success redirect
- **Validation**: `resetPasswordSchema`
- **API**: `POST /api/v2/auth/password-reset/confirm`

### Agent 2: Advanced Auth Features

#### TotpSetupModal
- **File**: `src/interface/components/auth/TotpSetupModal.tsx`
- **Props**: `TotpSetupModalProps`
- **Features**:
  - QR code display
  - Manual secret entry option
  - Verification step
  - Backup codes display
  - Step-by-step wizard
- **API**: `POST /api/v2/auth/totp/setup`, `POST /api/v2/auth/totp/verify`

#### TotpVerifyForm
- **File**: `src/interface/components/auth/TotpVerifyForm.tsx`
- **Props**: `TotpVerifyFormProps`
- **Features**:
  - 6-digit code input (auto-focus, auto-submit)
  - Backup code option
  - Error handling
- **Validation**: `totpVerifySchema`
- **API**: `POST /api/v2/auth/totp/verify`

#### MagicLinkForm
- **File**: `src/interface/components/auth/MagicLinkForm.tsx`
- **Props**: `MagicLinkFormProps`
- **Features**:
  - Email input
  - Success message
  - Back to login link
- **Validation**: `magicLinkSchema`
- **API**: `POST /api/v2/auth/magic-link`

#### GoogleSignInButton
- **File**: `src/interface/components/auth/GoogleSignInButton.tsx`
- **Props**: `GoogleSignInButtonProps`
- **Features**:
  - Google branding
  - Loading state
  - Error handling
- **API**: `GET /api/v2/auth/google`

#### SessionsTable
- **File**: `src/interface/components/auth/SessionsTable.tsx`
- **Props**: `SessionsTableProps`
- **Features**:
  - List of active sessions
  - Current session indicator
  - Revoke session action
  - Revoke all other sessions action
  - Device/browser/location info
- **API**: `GET /api/v2/auth/sessions`, `DELETE /api/v2/auth/sessions/[id]`

### Agent 3: Auth Infrastructure & Pages

#### AuthCard
- **File**: `src/interface/components/auth/AuthCard.tsx`
- **Props**: `AuthCardProps`
- **Features**:
  - Card wrapper with consistent styling
  - Max width variants (sm, md, lg)
  - Responsive padding

#### AuthHeader
- **File**: `src/interface/components/auth/AuthHeader.tsx`
- **Props**: `AuthHeaderProps`
- **Features**:
  - Logo display
  - Title and subtitle
  - Consistent typography

#### Auth Layout
- **File**: `src/app/(auth)/layout.tsx`
- **Features**:
  - Split-screen layout (form left, branding right)
  - Mobile responsive (full-width form)
  - Redirect authenticated users
  - Brand gradient right panel

#### Auth Pages
- **Files**: 
  - `src/app/(auth)/login/page.tsx`
  - `src/app/(auth)/signup/page.tsx`
  - `src/app/(auth)/forgot-password/page.tsx`
  - `src/app/(auth)/reset-password/page.tsx`
  - `src/app/(auth)/verify-email/page.tsx`
  - `src/app/(auth)/magic-link/page.tsx`
- **Features**:
  - Metadata (title, description)
  - Page-level error handling
  - Form component integration

### Agent 4: Shared Utilities & Quality Control

#### Schemas
- **File**: `src/interface/components/auth/schemas.ts`
- **Content**: All Zod schemas for form validation
- **Status**: ✅ Already exists (reference only)

#### Types
- **File**: `src/interface/components/auth/types.ts`
- **Content**: All TypeScript types and interfaces
- **Status**: ✅ Already exists (reference only)

#### Utils
- **File**: `src/interface/components/auth/utils.ts`
- **Functions**:
  - `getAuthErrorMessage(errorCode: string): string`
  - `validatePasswordStrength(password: string): PasswordStrength`
  - `formatSessionDate(date: Date): string`
  - Other utility functions

---

## Testing Requirements

### Component Tests

Each component MUST have a test file:

```typescript
// ComponentName.test.tsx
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ComponentName } from './ComponentName'

describe('ComponentName', () => {
  it('renders correctly', () => {
    render(<ComponentName requiredProp="value" />)
    // Assertions
  })

  it('handles user interactions', async () => {
    const user = userEvent.setup()
    // Test interactions
  })

  it('displays validation errors', () => {
    // Test error states
  })
})
```

### Test Coverage Requirements

- ✅ Minimum 80% coverage for components
- ✅ Test all user interactions
- ✅ Test error states
- ✅ Test loading states
- ✅ Test accessibility (keyboard navigation, ARIA)

---

## Validation Checklist

Before marking a component as complete, verify:

### TypeScript
- [ ] `npx tsc --noEmit` passes with zero errors
- [ ] All props have interfaces
- [ ] All functions have return types
- [ ] No `any` types

### Component Quality
- [ ] Component follows structure pattern
- [ ] JSDoc comments present
- [ ] Display name set
- [ ] Props exported

### Form Components
- [ ] Uses React Hook Form + Zod
- [ ] Validation on blur and submit
- [ ] Error messages displayed
- [ ] Loading states implemented
- [ ] Success handling implemented

### Accessibility
- [ ] Keyboard navigation works
- [ ] Screen reader labels present
- [ ] Error messages have `role="alert"`
- [ ] Focus management in modals
- [ ] Semantic HTML used

### Styling
- [ ] Responsive design (mobile-first)
- [ ] Dark mode support
- [ ] Consistent spacing
- [ ] Uses design tokens

### API Integration
- [ ] Error handling implemented
- [ ] Loading states during API calls
- [ ] Success/error callbacks work
- [ ] Proper error messages displayed

### Testing
- [ ] Component tests written
- [ ] Minimum 80% coverage
- [ ] All interactions tested
- [ ] Error states tested

---

## Integration Points

### Between Agents

1. **Agent 1 ↔ Agent 2**: 
   - LoginForm uses TotpVerifyForm
   - SignupForm may use TotpSetupModal (optional)

2. **Agent 2 ↔ Agent 3**:
   - TotpSetupModal used in settings pages
   - SessionsTable used in settings pages

3. **Agent 3 ↔ Agent 4**:
   - All agents use shared types and schemas
   - All agents use shared utils

### API Contracts

All API routes follow this structure:

```typescript
// Success response
{
  success: true,
  data: { ... }
}

// Error response
{
  success: false,
  error: string,
  errorCode: string
}
```

---

## File Structure

```
src/interface/components/auth/
├── index.ts                    # Barrel exports
├── types.ts                    # Shared types (Agent 4)
├── schemas.ts                  # Zod schemas (Agent 4)
├── utils.ts                    # Utility functions (Agent 4)
│
├── LoginForm.tsx               # Agent 1
├── SignupForm.tsx              # Agent 1
├── ForgotPasswordForm.tsx      # Agent 1
├── ResetPasswordForm.tsx       # Agent 1
│
├── TotpSetupModal.tsx          # Agent 2
├── TotpVerifyForm.tsx          # Agent 2
├── TotpInput.tsx               # Agent 2
├── MagicLinkForm.tsx           # Agent 2
├── GoogleSignInButton.tsx      # Agent 2
├── SessionsTable.tsx           # Agent 2
│
├── AuthCard.tsx                # Agent 3
├── AuthHeader.tsx              # Agent 3
├── SocialDivider.tsx           # Agent 3
├── PasswordStrengthMeter.tsx   # Agent 3
│
└── __tests__/                  # Component tests
    ├── LoginForm.test.tsx
    ├── SignupForm.test.tsx
    └── ...
```

---

## Getting Started

### For Each Agent

1. **Read this document completely**
2. **Review existing components**:
   - `src/interface/components/auth/LoginForm.tsx` (reference)
   - `src/interface/components/ui/Button.tsx` (UI patterns)
   - `src/interface/components/ui/Input.tsx` (form patterns)

3. **Set up your workspace**:
   ```bash
   cd /Users/goldmay/projects/doculet-v2
   # Create feature branch
   git checkout -b feature/auth-components-agent-{N}
   ```

4. **Start implementation**:
   - Follow component specifications
   - Use shared contracts
   - Write tests alongside
   - Run `npx tsc --noEmit` frequently

5. **Before committing**:
   - Run validation checklist
   - Ensure zero TypeScript errors
   - Ensure tests pass
   - Update `index.ts` exports

---

## Support & Questions

- **Architecture questions**: Reference `docs/DDD-IMPLEMENTATION-PLAN.md`
- **UI patterns**: Reference `src/interface/components/ui/`
- **API patterns**: Reference `src/app/api/v2/_shared/`
- **Type definitions**: Reference `src/interface/components/auth/types.ts`

---

## Version History

- **2.0.76**: Initial parallel development plan for auth components

