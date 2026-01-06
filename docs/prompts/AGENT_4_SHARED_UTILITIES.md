# Agent 4: Shared Utilities & Quality Control

> **Agent Assignment**: Shared Utilities & Quality Control  
> **Scope**: Schemas, Types, Utils, Testing Infrastructure  
> **Reference**: See `PARALLEL_AUTH_COMPONENTS.md` for shared contracts

---

## Overview

You are responsible for maintaining shared utilities, validation schemas, type definitions, and quality control standards that all other agents depend on.

---

## Current Status

### ✅ Already Implemented

1. **Schemas** (`src/interface/components/auth/schemas.ts`)
   - `loginSchema`
   - `signupSchema`
   - `forgotPasswordSchema`
   - `resetPasswordSchema`
   - `changePasswordSchema`
   - `magicLinkSchema`
   - `totpVerifySchema`
   - `backupCodeSchema`
   - `totpSetupSchema`
   - `totpDisableSchema`

2. **Types** (`src/interface/components/auth/types.ts`)
   - `AuthActionResult`
   - `UserRole`, `SignupRole`
   - `AuthFormState`
   - `PasswordStrength`, `PasswordRequirements`
   - `UserSession`
   - `TotpSetupData`, `MfaStep`
   - All component props interfaces

---

## Tasks

### 1. Verify and Enhance Utils

**File**: `src/interface/components/auth/utils.ts`

**Current Functions** (verify existence and enhance):

#### getAuthErrorMessage

```typescript
/**
 * Get user-friendly error message from error code
 * 
 * @param errorCode - Error code from API response
 * @returns User-friendly error message
 */
export function getAuthErrorMessage(errorCode: string): string {
  const errorMessages: Record<string, string> = {
    INVALID_CREDENTIALS: 'Invalid email or password. Please try again.',
    ACCOUNT_LOCKED: 'Your account has been temporarily locked due to too many failed login attempts. Please try again in 15 minutes.',
    EMAIL_NOT_VERIFIED: 'Please verify your email address before signing in.',
    TOTP_REQUIRED: 'Two-factor authentication is required.',
    TOTP_INVALID: 'Invalid authentication code. Please try again.',
    TOKEN_EXPIRED: 'This link has expired. Please request a new one.',
    INVALID_TOKEN: 'This link is invalid. Please request a new one.',
    PASSWORD_TOO_WEAK: 'Password does not meet security requirements.',
    EMAIL_ALREADY_EXISTS: 'An account with this email already exists.',
    RATE_LIMIT_EXCEEDED: 'Too many requests. Please try again later.',
  }

  return errorMessages[errorCode] || 'An unexpected error occurred. Please try again.'
}
```

#### validatePasswordStrength

```typescript
import type { PasswordStrength, PasswordRequirements } from './types'

/**
 * Validate password strength and return strength score
 * 
 * @param password - Password to validate
 * @returns Password strength object with score, label, color, and requirements
 */
export function validatePasswordStrength(password: string): PasswordStrength {
  const requirements: PasswordRequirements = {
    minLength: password.length >= 8,
    hasUppercase: /[A-Z]/.test(password),
    hasLowercase: /[a-z]/.test(password),
    hasNumber: /[0-9]/.test(password),
    hasSpecialChar: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password),
  }

  const metCount = Object.values(requirements).filter(Boolean).length
  let score: 0 | 1 | 2 | 3 | 4 = 0
  let label: 'Very Weak' | 'Weak' | 'Fair' | 'Good' | 'Strong' = 'Very Weak'
  let color = 'bg-error'

  if (metCount === 5) {
    score = 4
    label = 'Strong'
    color = 'bg-success'
  } else if (metCount === 4) {
    score = 3
    label = 'Good'
    color = 'bg-success'
  } else if (metCount === 3) {
    score = 2
    label = 'Fair'
    color = 'bg-warning'
  } else if (metCount >= 1) {
    score = 1
    label = 'Weak'
    color = 'bg-error'
  }

  return {
    score,
    label,
    color,
    requirements,
  }
}
```

#### formatSessionDate

```typescript
/**
 * Format session date for display
 * 
 * @param date - Date to format
 * @returns Formatted date string
 */
export function formatSessionDate(date: Date): string {
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMins / 60)
  const diffDays = Math.floor(diffHours / 24)

  if (diffMins < 1) {
    return 'Just now'
  } else if (diffMins < 60) {
    return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`
  } else if (diffHours < 24) {
    return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`
  } else if (diffDays < 7) {
    return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`
  } else {
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
    })
  }
}
```

#### getDeviceInfo

```typescript
/**
 * Get device information from user agent
 * 
 * @param userAgent - User agent string
 * @returns Device information object
 */
export function getDeviceInfo(userAgent: string): {
  deviceName: string
  browser: string
  operatingSystem: string
} {
  // Browser detection
  let browser = 'Unknown'
  if (userAgent.includes('Chrome')) browser = 'Chrome'
  else if (userAgent.includes('Firefox')) browser = 'Firefox'
  else if (userAgent.includes('Safari')) browser = 'Safari'
  else if (userAgent.includes('Edge')) browser = 'Edge'

  // OS detection
  let operatingSystem = 'Unknown'
  if (userAgent.includes('Windows')) operatingSystem = 'Windows'
  else if (userAgent.includes('Mac')) operatingSystem = 'macOS'
  else if (userAgent.includes('Linux')) operatingSystem = 'Linux'
  else if (userAgent.includes('Android')) operatingSystem = 'Android'
  else if (userAgent.includes('iOS')) operatingSystem = 'iOS'

  // Device name
  let deviceName = 'Desktop'
  if (userAgent.includes('Mobile')) deviceName = 'Mobile'
  else if (userAgent.includes('Tablet')) deviceName = 'Tablet'

  return {
    deviceName,
    browser,
    operatingSystem,
  }
}
```

#### sanitizeEmail

```typescript
/**
 * Sanitize email address (trim, lowercase)
 * 
 * @param email - Email to sanitize
 * @returns Sanitized email
 */
export function sanitizeEmail(email: string): string {
  return email.trim().toLowerCase()
}
```

---

### 2. Create Component Test Utilities

**File**: `src/interface/components/auth/__tests__/test-utils.tsx`

```typescript
import { render, type RenderOptions } from '@testing-library/react'
import { ReactElement } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

/**
 * Create a test query client
 */
export function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  })
}

/**
 * Render component with providers
 */
export function renderWithProviders(
  ui: ReactElement,
  options?: Omit<RenderOptions, 'wrapper'>
) {
  const queryClient = createTestQueryClient()

  function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        {children}
      </QueryClientProvider>
    )
  }

  return render(ui, { wrapper: Wrapper, ...options })
}

/**
 * Mock fetch response
 */
export function mockFetchResponse(data: unknown, ok = true) {
  global.fetch = jest.fn().mockResolvedValue({
    ok,
    json: jest.fn().mockResolvedValue(data),
  } as Response)
}

/**
 * Mock fetch error
 */
export function mockFetchError(error: string) {
  global.fetch = jest.fn().mockRejectedValue(new Error(error))
}
```

---

### 3. Create Test Templates

**File**: `src/interface/components/auth/__tests__/ComponentName.test.tsx.template`

```typescript
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ComponentName } from '../ComponentName'
import { renderWithProviders, mockFetchResponse } from './test-utils'

describe('ComponentName', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders correctly', () => {
    renderWithProviders(<ComponentName requiredProp="value" />)
    // Assertions
  })

  it('handles user interactions', async () => {
    const user = userEvent.setup()
    mockFetchResponse({ success: true })
    
    renderWithProviders(<ComponentName requiredProp="value" />)
    
    // Test interactions
    // await user.click(...)
    // await waitFor(...)
  })

  it('displays validation errors', () => {
    // Test error states
  })

  it('handles loading states', async () => {
    // Test loading states
  })

  it('handles API errors', async () => {
    mockFetchResponse({ success: false, error: 'Error message' }, false)
    // Test error handling
  })
})
```

---

### 4. Create Quality Control Scripts

**File**: `scripts/quality-control.sh`

```bash
#!/bin/bash

# Quality Control Script for Auth Components
# Run this before committing changes

echo "🔍 Running quality control checks..."

# TypeScript check
echo "📝 Checking TypeScript..."
npx tsc --noEmit
if [ $? -ne 0 ]; then
  echo "❌ TypeScript errors found"
  exit 1
fi

# ESLint check
echo "🔧 Checking ESLint..."
npx eslint src/interface/components/auth/**/*.{ts,tsx}
if [ $? -ne 0 ]; then
  echo "❌ ESLint errors found"
  exit 1
fi

# Test coverage
echo "🧪 Running tests..."
npm test -- src/interface/components/auth --coverage
if [ $? -ne 0 ]; then
  echo "❌ Tests failed"
  exit 1
fi

echo "✅ All quality checks passed!"
```

---

### 5. Create Validation Checklist Document

**File**: `docs/prompts/QUALITY_CHECKLIST.md`

Create a comprehensive checklist that all agents must follow before marking components complete.

---

## Validation Checklist

Before marking utilities complete:

- [ ] All utility functions have JSDoc comments
- [ ] All utility functions have tests
- [ ] Test utilities work correctly
- [ ] Component test templates are accurate
- [ ] Quality control scripts work
- [ ] TypeScript strict mode compliance
- [ ] `npx tsc --noEmit` passes with zero errors
- [ ] All exports are in `index.ts`

---

## Next Steps

1. Verify all existing schemas and types
2. Implement/enhance utility functions
3. Create test utilities
4. Create test templates
5. Create quality control scripts
6. Document validation checklist
7. Run validation checklist

---

## Support

- **Shared contracts**: `PARALLEL_AUTH_COMPONENTS.md`
- **Type definitions**: `src/interface/components/auth/types.ts`
- **Schemas**: `src/interface/components/auth/schemas.ts`
- **Testing**: Vitest documentation

