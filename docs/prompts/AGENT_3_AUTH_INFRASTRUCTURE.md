# Agent 3: Auth Infrastructure & Pages Implementation Guide

> **Agent Assignment**: Auth Infrastructure & Pages  
> **Components**: AuthCard, AuthHeader, Auth Layout, Auth Pages, Auth API Routes  
> **Reference**: See `PARALLEL_AUTH_COMPONENTS.md` for shared contracts

---

## Overview

You are responsible for implementing the authentication infrastructure including layout components, page components, and API routes.

---

## Components to Implement

### 1. AuthCard

**File**: `src/interface/components/auth/AuthCard.tsx`

**Status**: ✅ Already implemented - verify and enhance if needed

**Purpose**: Wrapper component for auth forms with consistent styling

**Requirements**:
- Card wrapper with consistent styling
- Max width variants (sm, md, lg)
- Responsive padding
- Shadow and border styling

---

### 2. AuthHeader

**File**: `src/interface/components/auth/AuthHeader.tsx`

**Status**: ✅ Already implemented - verify and enhance if needed

**Purpose**: Header component for auth pages with logo, title, and subtitle

**Requirements**:
- Logo display (optional)
- Title and subtitle
- Consistent typography
- Responsive spacing

---

### 3. Auth Layout

**File**: `src/app/(auth)/layout.tsx`

**Status**: ✅ Already implemented - verify compliance

**Requirements**:
- Split-screen layout (form left, branding right)
- Mobile responsive (full-width form)
- Redirect authenticated users
- Brand gradient right panel
- Consistent spacing

**Implementation Reference**:
```typescript
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { Logo } from '@/interface/components/ui'

export default async function AuthLayout({ 
  children 
}: { 
  children: React.ReactNode 
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (user) {
    redirect('/student') // Or determine role-based redirect
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* Left side - Form */}
      <div className="flex flex-col justify-center px-4 py-12 sm:px-6 lg:px-20 xl:px-24">
        <div className="mx-auto w-full max-w-sm">
          {children}
        </div>
      </div>

      {/* Right side - Branding */}
      <div className="hidden lg:block relative bg-brand-primary">
        <div className="absolute inset-0 bg-gradient-to-br from-brand-primary to-brand-primary-hover" />
        <div className="relative z-10 flex flex-col justify-center h-full px-12 text-white">
          <h2 className="text-display-lg font-semibold mb-4">
            Verify your financial documents with confidence
          </h2>
          <p className="text-body-lg text-white/80">
            Trusted by thousands of Nigerian students studying abroad.
          </p>
        </div>
      </div>
    </div>
  )
}
```

---

### 4. Auth Pages

#### Login Page

**File**: `src/app/(auth)/login/page.tsx`

**Requirements**:
- Metadata (title, description)
- Page-level error handling
- LoginForm integration
- Link to signup page

**Implementation**:
```typescript
import { Metadata } from 'next'
import { LoginForm } from '@/interface/components/auth'
import { AuthHeader } from '@/interface/components/auth'

export const metadata: Metadata = {
  title: 'Login | Doculet',
  description: 'Sign in to your Doculet account',
}

interface LoginPageProps {
  searchParams: { 
    callbackUrl?: string
    error?: string
  }
}

export default function LoginPage({ searchParams }: LoginPageProps) {
  return (
    <>
      <AuthHeader 
        title="Welcome back"
        subtitle="Sign in to your account to continue"
        showLogo
      />

      {searchParams.error && (
        <div className="mb-4 p-3 bg-error-bg text-error text-body-sm rounded-lg">
          {searchParams.error}
        </div>
      )}

      <LoginForm 
        redirectTo={searchParams.callbackUrl}
      />

      <p className="mt-8 text-center text-body-sm text-fg-muted">
        Don&apos;t have an account?{' '}
        <a href="/signup" className="text-brand-primary hover:underline">
          Sign up
        </a>
      </p>
    </>
  )
}
```

#### Signup Page

**File**: `src/app/(auth)/signup/page.tsx`

**Requirements**:
- Metadata
- SignupForm integration
- Link to login page

**Implementation**:
```typescript
import { Metadata } from 'next'
import { SignupForm } from '@/interface/components/auth'
import { AuthHeader } from '@/interface/components/auth'

export const metadata: Metadata = {
  title: 'Sign Up | Doculet',
  description: 'Create your Doculet account',
}

export default function SignupPage() {
  return (
    <>
      <AuthHeader 
        title="Create your account"
        subtitle="Start verifying your documents today"
        showLogo
      />

      <SignupForm />

      <p className="mt-8 text-center text-body-sm text-fg-muted">
        Already have an account?{' '}
        <a href="/login" className="text-brand-primary hover:underline">
          Sign in
        </a>
      </p>
    </>
  )
}
```

#### Forgot Password Page

**File**: `src/app/(auth)/forgot-password/page.tsx`

**Requirements**:
- Metadata
- ForgotPasswordForm integration
- Link back to login

**Implementation**:
```typescript
import { Metadata } from 'next'
import { ForgotPasswordForm } from '@/interface/components/auth'
import { AuthHeader } from '@/interface/components/auth'

export const metadata: Metadata = {
  title: 'Forgot Password | Doculet',
  description: 'Reset your Doculet account password',
}

export default function ForgotPasswordPage() {
  return (
    <>
      <AuthHeader 
        title="Forgot your password?"
        subtitle="Enter your email and we'll send you a reset link"
        showLogo
      />

      <ForgotPasswordForm 
        onBackToLogin={() => window.location.href = '/login'}
      />
    </>
  )
}
```

#### Reset Password Page

**File**: `src/app/(auth)/reset-password/page.tsx`

**Requirements**:
- Metadata
- Token extraction from URL
- ResetPasswordForm integration
- Handle expired/invalid tokens

**Implementation**:
```typescript
import { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { ResetPasswordForm } from '@/interface/components/auth'
import { AuthHeader } from '@/interface/components/auth'

export const metadata: Metadata = {
  title: 'Reset Password | Doculet',
  description: 'Set a new password for your Doculet account',
}

interface ResetPasswordPageProps {
  searchParams: { token?: string }
}

export default function ResetPasswordPage({ 
  searchParams 
}: ResetPasswordPageProps) {
  if (!searchParams.token) {
    redirect('/forgot-password?error=missing_token')
  }

  return (
    <>
      <AuthHeader 
        title="Reset your password"
        subtitle="Enter your new password below"
        showLogo
      />

      <ResetPasswordForm 
        token={searchParams.token}
        onSuccess={() => {
          redirect('/login?success=password_reset')
        }}
        onExpired={() => {
          redirect('/forgot-password?error=token_expired')
        }}
      />
    </>
  )
}
```

#### Verify Email Page

**File**: `src/app/(auth)/verify-email/page.tsx`

**Requirements**:
- Metadata
- Token extraction from URL
- Email verification API call
- Success/error states
- Redirect handling

**Implementation**:
```typescript
import { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { verifyEmail } from '@/lib/auth/actions'

export const metadata: Metadata = {
  title: 'Verify Email | Doculet',
  description: 'Verify your email address',
}

interface VerifyEmailPageProps {
  searchParams: { token?: string }
}

export default async function VerifyEmailPage({ 
  searchParams 
}: VerifyEmailPageProps) {
  if (!searchParams.token) {
    redirect('/signup?error=missing_token')
  }

  const result = await verifyEmail(searchParams.token)

  if (!result.success) {
    redirect(`/signup?error=${result.error}`)
  }

  return (
    <div className="text-center space-y-4">
      <h1 className="text-heading-lg font-semibold">Email Verified!</h1>
      <p className="text-body-md text-fg-muted">
        Your email has been successfully verified. You can now sign in.
      </p>
      <a 
        href="/login" 
        className="inline-block text-brand-primary hover:underline"
      >
        Go to login
      </a>
    </div>
  )
}
```

#### Magic Link Page

**File**: `src/app/(auth)/magic-link/page.tsx`

**Requirements**:
- Metadata
- Token extraction from URL
- Magic link verification
- Success/error states
- Redirect handling

**Implementation**: Similar to verify email page pattern

---

### 5. Auth API Routes

#### Login Route

**File**: `src/app/api/v2/auth/login/route.ts`

**Status**: ✅ Already implemented - verify compliance

**Requirements**:
- POST handler
- Email/password validation
- LoginCommand execution
- MFA handling
- Error handling
- Response formatting

**Reference Pattern**:
```typescript
import { NextRequest } from 'next/server'
import { successResponse, errorResponse } from '@/app/api/v2/_shared/response'
import { getMediator } from '@/application/mediator-instance'
import { LoginCommand } from '@/application/auth/commands/login'
import { Result } from '@/domain/shared/types'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, password, totpCode } = body

    if (!email || !password) {
      return errorResponse('VALIDATION_ERROR', 'Email and password are required', 400)
    }

    const mediator = getMediator()
    const command = new LoginCommand(email, password, totpCode)
    const result = await mediator.execute(command)

    if (!Result.isOk(result)) {
      const error = result.error

      if (error.code === 'TOTP_REQUIRED') {
        return errorResponse('TOTP_REQUIRED', 'Two-factor authentication required', 401, {
          requiresMfa: true,
          factorId: error.factorId,
        })
      }

      if (error.code === 'INVALID_CREDENTIALS') {
        return errorResponse('INVALID_CREDENTIALS', 'Invalid email or password', 401)
      }

      return errorResponse('AUTH_ERROR', error.message, 401)
    }

    return successResponse(result.value, 200)
  } catch (error) {
    console.error('Login error:', error)
    return errorResponse('INTERNAL_ERROR', 'An unexpected error occurred', 500)
  }
}
```

#### Register Route

**File**: `src/app/api/v2/auth/register/route.ts`

**Requirements**: Similar pattern to login route

#### Logout Route

**File**: `src/app/api/v2/auth/logout/route.ts`

**Requirements**: 
- POST handler
- RequireAuth middleware
- LogoutCommand execution

#### Magic Link Routes

**Files**: 
- `src/app/api/v2/auth/magic-link/route.ts` (request)
- `src/app/api/v2/auth/magic-link/verify/route.ts` (verify)

**Requirements**: Follow API route pattern

#### Password Reset Routes

**Files**:
- `src/app/api/v2/auth/password-reset/route.ts` (request)
- `src/app/api/v2/auth/password-reset/confirm/route.ts` (reset)

**Requirements**: Follow API route pattern

#### TOTP Routes

**Files**:
- `src/app/api/v2/auth/totp/setup/route.ts`
- `src/app/api/v2/auth/totp/verify/route.ts`
- `src/app/api/v2/auth/totp/disable/route.ts`

**Requirements**: Follow API route pattern with RequireAuth

#### Sessions Routes

**Files**:
- `src/app/api/v2/auth/sessions/route.ts` (GET all, DELETE all)
- `src/app/api/v2/auth/sessions/[id]/route.ts` (DELETE specific)

**Requirements**: Follow API route pattern with RequireAuth

#### Google OAuth Routes

**Files**:
- `src/app/api/v2/auth/google/route.ts` (initiate)
- `src/app/api/v2/auth/google/callback/route.ts` (callback)

**Requirements**: OAuth flow handling

---

## Shared Dependencies

### Required Imports

```typescript
// Next.js
import { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { NextRequest, NextResponse } from 'next/server'

// Auth Components
import { LoginForm, SignupForm, etc. } from '@/interface/components/auth'
import { AuthHeader } from '@/interface/components/auth'

// API Helpers
import { successResponse, errorResponse } from '@/app/api/v2/_shared/response'
import { requireAuth } from '@/app/api/v2/_shared/auth'

// Application Layer
import { getMediator } from '@/application/mediator-instance'
import { LoginCommand, etc. } from '@/application/auth/commands'

// Domain
import { Result } from '@/domain/shared/types'
```

---

## Validation Checklist

Before marking components complete:

- [ ] All pages have metadata
- [ ] All pages handle errors gracefully
- [ ] All API routes follow response pattern
- [ ] All API routes have proper error handling
- [ ] Authentication checks in place (requireAuth)
- [ ] Redirects work correctly
- [ ] Responsive design (mobile-first)
- [ ] TypeScript strict mode compliance
- [ ] `npx tsc --noEmit` passes with zero errors

---

## Next Steps

1. Verify existing AuthCard and AuthHeader
2. Verify/Enhance Auth Layout
3. Implement all auth pages
4. Verify/Implement all auth API routes
5. Test complete auth flow
6. Run validation checklist

---

## Support

- **Shared contracts**: `PARALLEL_AUTH_COMPONENTS.md`
- **API patterns**: `src/app/api/v2/_shared/`
- **Page patterns**: `src/app/(auth)/layout.tsx`
- **Type definitions**: `src/interface/components/auth/types.ts`

