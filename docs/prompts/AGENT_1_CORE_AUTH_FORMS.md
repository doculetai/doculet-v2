# Agent 1: Core Auth Forms Implementation Guide

> **Agent Assignment**: Core Authentication Forms  
> **Components**: LoginForm, SignupForm, ForgotPasswordForm, ResetPasswordForm  
> **Reference**: See `PARALLEL_AUTH_COMPONENTS.md` for shared contracts

---

## Overview

You are responsible for implementing the core authentication form components that handle primary user authentication flows.

---

## Components to Implement

### 1. LoginForm ✅ (Reference Implementation)

**Status**: Already implemented - use as reference

**File**: `src/interface/components/auth/LoginForm.tsx`

**Key Features**:
- Email/password input with validation
- Remember me checkbox
- Forgot password link
- Magic link option
- Google sign-in integration
- MFA handling (TotpVerifyForm integration)

**Reference**: Read existing implementation to understand patterns.

---

### 2. SignupForm

**File**: `src/interface/components/auth/SignupForm.tsx`

**Props Interface** (from `types.ts`):
```typescript
export interface SignupFormProps {
  defaultRole?: SignupRole
  inviteToken?: string
  redirectTo?: string
  onSuccess?: OnAuthSuccess
  showTermsLink?: boolean
  allowedRoles?: SignupRole[]
}
```

**Requirements**:
- Email input with validation
- Password input with strength meter
- Confirm password input
- First name and last name inputs
- Role selector (student/sponsor/university)
- Terms and conditions checkbox
- Password strength meter integration
- Google sign-up button
- Form validation using `signupSchema`
- Error handling with user-friendly messages
- Loading states during submission
- Success callback handling

**Implementation Steps**:

1. **Set up form with React Hook Form**:
```typescript
import { useForm, type SubmitHandler } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { signupSchema, type SignupFormData } from './schemas'

const {
  register,
  handleSubmit,
  watch,
  formState: { errors, isSubmitting },
} = useForm<SignupFormData>({
  resolver: zodResolver(signupSchema),
  mode: 'onBlur',
  defaultValues: {
    role: defaultRole || 'student',
    acceptTerms: false,
  },
})
```

2. **Add password strength meter**:
```typescript
import { PasswordStrengthMeter } from './PasswordStrengthMeter'

const password = watch('password')

<PasswordStrengthMeter password={password || ''} />
```

3. **Implement role selector**:
```typescript
import { RoleSelector } from './RoleSelector'

<RoleSelector
  value={watch('role')}
  onChange={(role) => setValue('role', role)}
  allowedRoles={allowedRoles}
/>
```

4. **Handle form submission**:
```typescript
const onSubmit: SubmitHandler<SignupFormData> = async (data) => {
  setFormError(null)
  
  try {
    const response = await fetch('/api/v2/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: data.email.trim(),
        password: data.password,
        firstName: data.firstName.trim(),
        lastName: data.lastName.trim(),
        role: data.role,
        inviteToken,
      }),
    })

    const result: AuthActionResult = await response.json()

    if (!response.ok) {
      const errorMessage = result.errorCode
        ? getAuthErrorMessage(result.errorCode)
        : result.error || 'Failed to create account'
      setFormError(errorMessage)
      return
    }

    onSuccess?.(result)
  } catch (error) {
    setFormError('An unexpected error occurred. Please try again.')
  }
}
```

5. **Add Google sign-up button**:
```typescript
import { GoogleSignInButton } from './GoogleSignInButton'

<GoogleSignInButton redirectTo={redirectTo} fullWidth size="lg" />
```

**Testing Checklist**:
- [ ] Form validates all fields correctly
- [ ] Password strength meter updates in real-time
- [ ] Role selector works correctly
- [ ] Terms checkbox required
- [ ] Error messages display correctly
- [ ] Loading state during submission
- [ ] Success callback fires
- [ ] Google sign-up button works

---

### 3. ForgotPasswordForm

**File**: `src/interface/components/auth/ForgotPasswordForm.tsx`

**Props Interface**:
```typescript
export interface ForgotPasswordFormProps {
  defaultEmail?: string
  onSuccess?: () => void
  onBackToLogin?: () => void
}
```

**Requirements**:
- Email input with validation
- Submit button with loading state
- Success message after submission
- Back to login link/button
- Form validation using `forgotPasswordSchema`
- Error handling

**Implementation Steps**:

1. **Set up form**:
```typescript
const {
  register,
  handleSubmit,
  formState: { errors, isSubmitting },
} = useForm<ForgotPasswordFormData>({
  resolver: zodResolver(forgotPasswordSchema),
  mode: 'onBlur',
  defaultValues: {
    email: defaultEmail || '',
  },
})
```

2. **Handle submission**:
```typescript
const [isSuccess, setIsSuccess] = useState(false)

const onSubmit: SubmitHandler<ForgotPasswordFormData> = async (data) => {
  setFormError(null)
  
  try {
    const response = await fetch('/api/v2/auth/password-reset', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: data.email.trim() }),
    })

    const result = await response.json()

    if (!response.ok) {
      setFormError(result.error || 'Failed to send reset email')
      return
    }

    setIsSuccess(true)
    onSuccess?.()
  } catch (error) {
    setFormError('An unexpected error occurred. Please try again.')
  }
}
```

3. **Show success state**:
```typescript
if (isSuccess) {
  return (
    <div className="space-y-4">
      <div className="p-4 bg-success-bg border border-success text-success rounded-lg">
        <p className="text-body-sm">
          We've sent a password reset link to {watch('email')}. 
          Please check your email.
        </p>
      </div>
      {onBackToLogin && (
        <Button onClick={onBackToLogin} variant="primary" fullWidth>
          Back to login
        </Button>
      )}
    </div>
  )
}
```

**Testing Checklist**:
- [ ] Email validation works
- [ ] Success message displays
- [ ] Error handling works
- [ ] Loading state during submission
- [ ] Back to login link works

---

### 4. ResetPasswordForm

**File**: `src/interface/components/auth/ResetPasswordForm.tsx`

**Props Interface**:
```typescript
export interface ResetPasswordFormProps {
  token: string
  onSuccess?: () => void
  onExpired?: () => void
}
```

**Requirements**:
- Password input with strength meter
- Confirm password input
- Token validation (from URL params)
- Password strength meter integration
- Success redirect or callback
- Form validation using `resetPasswordSchema`
- Handle expired/invalid tokens

**Implementation Steps**:

1. **Set up form**:
```typescript
const {
  register,
  handleSubmit,
  watch,
  formState: { errors, isSubmitting },
} = useForm<ResetPasswordFormData>({
  resolver: zodResolver(resetPasswordSchema),
  mode: 'onBlur',
})
```

2. **Validate token on mount**:
```typescript
useEffect(() => {
  // Optionally validate token before showing form
  // This can be done via API call or in the page component
}, [token])
```

3. **Handle submission**:
```typescript
const onSubmit: SubmitHandler<ResetPasswordFormData> = async (data) => {
  setFormError(null)
  
  try {
    const response = await fetch('/api/v2/auth/password-reset/confirm', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token,
        password: data.password,
      }),
    })

    const result = await response.json()

    if (!response.ok) {
      if (result.errorCode === 'TOKEN_EXPIRED' || result.errorCode === 'INVALID_TOKEN') {
        onExpired?.()
        return
      }
      setFormError(result.error || 'Failed to reset password')
      return
    }

    onSuccess?.()
  } catch (error) {
    setFormError('An unexpected error occurred. Please try again.')
  }
}
```

4. **Add password strength meter**:
```typescript
<PasswordStrengthMeter password={watch('password') || ''} />
```

**Testing Checklist**:
- [ ] Token validation works
- [ ] Password strength meter updates
- [ ] Password confirmation validation
- [ ] Expired token handling
- [ ] Success callback fires
- [ ] Error handling works

---

## Shared Dependencies

### Required Imports

```typescript
// Forms
import { useForm, type SubmitHandler } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

// UI Components
import { Button } from '@/interface/components/ui/Button'
import { Input } from '@/interface/components/ui/Input'

// Auth Components
import { GoogleSignInButton } from './GoogleSignInButton'
import { PasswordStrengthMeter } from './PasswordStrengthMeter'
import { RoleSelector } from './RoleSelector'
import { SocialDivider } from './SocialDivider'

// Types & Schemas
import type { AuthActionResult, SignupFormProps } from './types'
import { signupSchema, forgotPasswordSchema, resetPasswordSchema } from './schemas'
import { getAuthErrorMessage } from './utils'

// Next.js
import Link from 'next/link'
```

---

## Common Patterns

### Error Display Pattern

```typescript
{formError && (
  <div
    className="p-3 rounded-lg bg-error-bg border border-[var(--status-error-border)] text-body-sm text-error"
    role="alert"
    aria-live="polite"
  >
    {formError}
  </div>
)}
```

### Loading Button Pattern

```typescript
<Button
  type="submit"
  variant="primary"
  fullWidth
  loading={isSubmitting}
  loadingText="Processing..."
  disabled={isSubmitting}
>
  Submit
</Button>
```

### Field Error Pattern

```typescript
<Input
  label="Email"
  error={errors.email?.message}
  aria-describedby={errors.email ? 'email-error' : undefined}
  {...register('email')}
/>
```

---

## Validation Checklist

Before marking components complete:

- [ ] All components follow structure pattern
- [ ] React Hook Form + Zod validation implemented
- [ ] Error handling with user-friendly messages
- [ ] Loading states during API calls
- [ ] Success callbacks work correctly
- [ ] Accessibility requirements met
- [ ] Responsive design (mobile-first)
- [ ] TypeScript strict mode compliance
- [ ] Component tests written (80%+ coverage)
- [ ] `npx tsc --noEmit` passes with zero errors
- [ ] Components exported in `index.ts`

---

## Next Steps

1. Read `LoginForm.tsx` as reference
2. Implement `SignupForm.tsx`
3. Implement `ForgotPasswordForm.tsx`
4. Implement `ResetPasswordForm.tsx`
5. Write tests for each component
6. Update `index.ts` exports
7. Run validation checklist

---

## Support

- **Shared contracts**: `PARALLEL_AUTH_COMPONENTS.md`
- **Type definitions**: `src/interface/components/auth/types.ts`
- **Schemas**: `src/interface/components/auth/schemas.ts`
- **UI patterns**: `src/interface/components/ui/`

