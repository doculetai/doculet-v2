# Terminal 3: Interface Layer Prompt

Copy and paste this entire prompt into Claude Code in Terminal 3.

---

## PROMPT START

You are implementing the **Interface layer** (UI components, pages, API routes) for Doculet V2 Sprint 1 as part of a parallel development effort with 2 other agents.

### Your Scope (ONLY touch these directories):
```
src/app/(auth)/                  # NEW - Auth pages
src/app/(dashboard)/*/settings/  # NEW - Settings pages for all roles
src/app/(dashboard)/onboarding/  # NEW - Onboarding flow
src/app/api/v2/auth/             # NEW - Auth API routes
src/app/api/v2/settings/         # NEW - Settings API routes
src/app/api/v2/notifications/    # NEW - Notifications API
src/interface/components/auth/   # NEW - Auth components
src/interface/components/settings/ # NEW - Settings components
src/interface/components/notifications/ # NEW - Notification components
src/interface/components/onboarding/ # NEW - Onboarding components
```

### DO NOT TOUCH (Other agents handle these):
- `src/domain/*` (Terminal 1)
- `src/application/*` (Terminal 1)
- `src/infrastructure/*` (Terminal 2)
- `src/lib/*` (Terminal 2)

---

## Implementation Tasks

### Task 1: Auth UI Components

Create `src/interface/components/auth/` with:

```
src/interface/components/auth/
├── index.ts
├── LoginForm.tsx               # Email/password form
├── SignupForm.tsx              # Registration form with role selection
├── ForgotPasswordForm.tsx      # Password reset request
├── ResetPasswordForm.tsx       # New password form
├── MagicLinkForm.tsx           # Request magic link
├── MagicLinkVerify.tsx         # Processing magic link token
├── TotpSetupModal.tsx          # QR code, backup codes
├── TotpVerifyForm.tsx          # 6-digit code input
├── GoogleSignInButton.tsx      # Google OAuth button
├── SocialDivider.tsx           # "or continue with" divider
├── AuthCard.tsx                # Card wrapper for auth forms
├── AuthHeader.tsx              # Logo + title for auth pages
├── PasswordStrengthMeter.tsx   # Visual password strength
└── SessionsTable.tsx           # Active sessions list
```

**LoginForm.tsx:**
```typescript
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, Input } from '@/interface/components/ui'
import { PasswordStrengthMeter } from './PasswordStrengthMeter'
import { GoogleSignInButton } from './GoogleSignInButton'
import { SocialDivider } from './SocialDivider'
import Link from 'next/link'

interface LoginFormProps {
  callbackUrl?: string
}

export function LoginForm({ callbackUrl = '/student' }: LoginFormProps) {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showTotpForm, setShowTotpForm] = useState(false)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setIsLoading(true)
    setError(null)

    const formData = new FormData(e.currentTarget)
    const email = formData.get('email') as string
    const password = formData.get('password') as string

    const response = await fetch('/api/v2/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })

    const result = await response.json()

    if (!result.success) {
      if (result.error.code === 'TOTP_REQUIRED') {
        setShowTotpForm(true)
      } else {
        setError(result.error.message)
      }
      setIsLoading(false)
      return
    }

    router.push(callbackUrl)
  }

  // ... rest of component
}
```

**TotpSetupModal.tsx:**
```typescript
'use client'

import { useState, useEffect } from 'react'
import { Modal, Button, Input } from '@/interface/components/ui'
import QRCode from 'qrcode'

interface TotpSetupModalProps {
  open: boolean
  onClose: () => void
  onSuccess: () => void
}

export function TotpSetupModal({ open, onClose, onSuccess }: TotpSetupModalProps) {
  const [step, setStep] = useState<'qr' | 'verify' | 'backup'>('qr')
  const [qrCodeUrl, setQrCodeUrl] = useState<string>('')
  const [secret, setSecret] = useState<string>('')
  const [backupCodes, setBackupCodes] = useState<string[]>([])

  useEffect(() => {
    if (open) {
      setupTotp()
    }
  }, [open])

  async function setupTotp() {
    const response = await fetch('/api/v2/auth/totp/setup', { method: 'POST' })
    const data = await response.json()

    if (data.success) {
      setSecret(data.data.secret)
      const qr = await QRCode.toDataURL(data.data.uri)
      setQrCodeUrl(qr)
    }
  }

  // ... verification and backup codes steps
}
```

---

### Task 2: Auth Pages

Create `src/app/(auth)/` with:

```
src/app/(auth)/
├── layout.tsx                   # Auth layout (split screen)
├── login/
│   └── page.tsx
├── signup/
│   └── page.tsx
├── forgot-password/
│   └── page.tsx
├── reset-password/
│   └── page.tsx
├── verify-email/
│   └── page.tsx
├── magic-link/
│   └── page.tsx
└── auth/
    └── callback/
        └── route.ts             # OAuth callback
```

**layout.tsx:**
```typescript
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { Logo } from '@/interface/components/ui'

interface AuthLayoutProps {
  children: React.ReactNode
}

export default async function AuthLayout({ children }: AuthLayoutProps) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (user) {
    redirect('/student')
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* Left side - Form */}
      <div className="flex flex-col justify-center px-4 py-12 sm:px-6 lg:px-20 xl:px-24">
        <div className="mx-auto w-full max-w-sm">
          <div className="mb-8">
            <Logo className="h-10 w-auto" />
          </div>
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

**login/page.tsx:**
```typescript
import { Metadata } from 'next'
import { LoginForm } from '@/interface/components/auth'

export const metadata: Metadata = {
  title: 'Login | Doculet',
  description: 'Sign in to your Doculet account',
}

interface LoginPageProps {
  searchParams: { callbackUrl?: string; error?: string }
}

export default function LoginPage({ searchParams }: LoginPageProps) {
  return (
    <>
      <h1 className="text-heading-lg font-semibold text-fg mb-2">
        Welcome back
      </h1>
      <p className="text-body-md text-fg-muted mb-8">
        Sign in to your account to continue
      </p>

      {searchParams.error && (
        <div className="mb-4 p-3 bg-error-bg text-error text-body-sm rounded-lg">
          {searchParams.error}
        </div>
      )}

      <LoginForm callbackUrl={searchParams.callbackUrl} />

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

**signup/page.tsx:**
```typescript
import { Metadata } from 'next'
import { SignupForm } from '@/interface/components/auth'

export const metadata: Metadata = {
  title: 'Sign Up | Doculet',
  description: 'Create your Doculet account',
}

export default function SignupPage() {
  return (
    <>
      <h1 className="text-heading-lg font-semibold text-fg mb-2">
        Create your account
      </h1>
      <p className="text-body-md text-fg-muted mb-8">
        Start verifying your documents today
      </p>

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

---

### Task 3: Auth API Routes

Create `src/app/api/v2/auth/` with:

```
src/app/api/v2/auth/
├── login/
│   └── route.ts
├── register/
│   └── route.ts
├── logout/
│   └── route.ts
├── magic-link/
│   ├── request/route.ts
│   └── verify/route.ts
├── password/
│   ├── forgot/route.ts
│   ├── reset/route.ts
│   └── change/route.ts
├── totp/
│   ├── setup/route.ts
│   ├── verify/route.ts
│   └── disable/route.ts
├── sessions/
│   ├── route.ts                 # GET all, DELETE all
│   └── [id]/route.ts            # DELETE specific
└── google/
    ├── route.ts                 # Initiate OAuth
    └── callback/route.ts        # OAuth callback
```

**login/route.ts:**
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
        return errorResponse('TOTP_REQUIRED', 'Two-factor authentication required', 401)
      }

      if (error.code === 'INVALID_CREDENTIALS') {
        return errorResponse('INVALID_CREDENTIALS', 'Invalid email or password', 401)
      }

      if (error.code === 'ACCOUNT_LOCKED') {
        return errorResponse('ACCOUNT_LOCKED', 'Account is locked. Try again later.', 403)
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

**totp/setup/route.ts:**
```typescript
import { NextRequest } from 'next/server'
import { successResponse, errorResponse } from '@/app/api/v2/_shared/response'
import { requireAuth } from '@/app/api/v2/_shared/auth'
import { getMediator } from '@/application/mediator-instance'
import { EnableTotpCommand } from '@/application/auth/commands/enable-totp'
import { Result } from '@/domain/shared/types'

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth(request)
    const mediator = getMediator()

    const command = new EnableTotpCommand(user.id)
    const result = await mediator.execute(command)

    if (!Result.isOk(result)) {
      return errorResponse('TOTP_ERROR', result.error.message, 400)
    }

    // result.value contains { secret, uri, backupCodes }
    return successResponse(result.value, 200)
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return errorResponse('UNAUTHORIZED', error.message, 401)
    }
    console.error('TOTP setup error:', error)
    return errorResponse('INTERNAL_ERROR', 'An unexpected error occurred', 500)
  }
}
```

---

### Task 4: Settings Components & Pages

Create `src/interface/components/settings/` with:

```
src/interface/components/settings/
├── index.ts
├── SettingsLayout.tsx           # Settings page layout with sidebar
├── SettingsNav.tsx              # Settings navigation
├── ProfileForm.tsx              # Name, avatar, bio
├── SecuritySettings.tsx         # Password, 2FA, sessions
├── NotificationSettings.tsx     # Per-channel preferences
├── PrivacySettings.tsx          # Visibility, data controls
├── AppearanceSettings.tsx       # Theme, language
├── AvatarUpload.tsx             # Avatar upload with crop
├── PasswordChangeForm.tsx       # Change password form
├── SessionCard.tsx              # Active session display
├── DeleteAccountModal.tsx       # Account deletion confirmation
└── DataExportButton.tsx         # Request data export
```

**SettingsLayout.tsx:**
```typescript
'use client'

import { usePathname } from 'next/navigation'
import { SettingsNav } from './SettingsNav'

interface SettingsLayoutProps {
  children: React.ReactNode
  role: 'student' | 'sponsor' | 'university' | 'admin'
}

export function SettingsLayout({ children, role }: SettingsLayoutProps) {
  const pathname = usePathname()

  const navItems = [
    { label: 'Profile', href: `/${role}/settings/profile`, icon: UserIcon },
    { label: 'Security', href: `/${role}/settings/security`, icon: ShieldIcon },
    { label: 'Notifications', href: `/${role}/settings/notifications`, icon: BellIcon },
    { label: 'Privacy', href: `/${role}/settings/privacy`, icon: EyeOffIcon },
    { label: 'Appearance', href: `/${role}/settings/appearance`, icon: PaletteIcon },
  ]

  return (
    <div className="flex gap-8">
      <aside className="w-64 shrink-0">
        <SettingsNav items={navItems} currentPath={pathname} />
      </aside>
      <main className="flex-1 max-w-2xl">
        {children}
      </main>
    </div>
  )
}
```

**NotificationSettings.tsx:**
```typescript
'use client'

import { useState } from 'react'
import { Switch, Card } from '@/interface/components/ui'

interface NotificationPreferences {
  email: { enabled: boolean; digest: 'instant' | 'daily' | 'weekly' }
  sms: { enabled: boolean }
  push: { enabled: boolean }
  inApp: { enabled: boolean }
}

interface NotificationSettingsProps {
  initialPreferences: NotificationPreferences
}

export function NotificationSettings({ initialPreferences }: NotificationSettingsProps) {
  const [preferences, setPreferences] = useState(initialPreferences)
  const [isSaving, setIsSaving] = useState(false)

  async function savePreferences() {
    setIsSaving(true)
    await fetch('/api/v2/settings/notifications', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(preferences),
    })
    setIsSaving(false)
  }

  return (
    <div className="space-y-6">
      <Card>
        <Card.Header>
          <Card.Title>Email Notifications</Card.Title>
          <Card.Description>
            Receive updates and alerts via email
          </Card.Description>
        </Card.Header>
        <Card.Content className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-body-md">Enable email notifications</span>
            <Switch
              checked={preferences.email.enabled}
              onCheckedChange={(checked) =>
                setPreferences(p => ({ ...p, email: { ...p.email, enabled: checked } }))
              }
            />
          </div>
          {preferences.email.enabled && (
            <div className="ml-4 space-y-2">
              <label className="text-label-sm text-fg-muted">Delivery frequency</label>
              <select
                value={preferences.email.digest}
                onChange={(e) =>
                  setPreferences(p => ({
                    ...p,
                    email: { ...p.email, digest: e.target.value as any }
                  }))
                }
                className="input"
              >
                <option value="instant">Instant</option>
                <option value="daily">Daily digest</option>
                <option value="weekly">Weekly digest</option>
              </select>
            </div>
          )}
        </Card.Content>
      </Card>

      {/* SMS, Push, In-App cards... */}

      <Button onClick={savePreferences} loading={isSaving}>
        Save preferences
      </Button>
    </div>
  )
}
```

Create settings pages for each role:

```
src/app/(dashboard)/student/settings/
├── layout.tsx
├── page.tsx                     # Redirect to profile
├── profile/page.tsx
├── security/page.tsx
├── notifications/page.tsx
├── privacy/page.tsx
└── appearance/page.tsx

# Same structure for sponsor, university, admin
```

---

### Task 5: Onboarding Flow

Create `src/interface/components/onboarding/` with:

```
src/interface/components/onboarding/
├── index.ts
├── OnboardingWizard.tsx         # Main wizard container
├── OnboardingProgress.tsx       # Step progress indicator
├── steps/
│   ├── ProfileStep.tsx          # Basic profile info
│   ├── KYCBVNStep.tsx           # BVN verification
│   ├── KYCNINStep.tsx           # NIN verification
│   ├── FirstDocumentStep.tsx    # Upload first document
│   ├── CompanyInfoStep.tsx      # Sponsor company info
│   ├── InstitutionInfoStep.tsx  # University info
│   └── CompletionStep.tsx       # Success screen
├── OnboardingChecklist.tsx      # Persistent checklist widget
└── SkipOnboardingModal.tsx      # Confirm skip dialog
```

**OnboardingWizard.tsx:**
```typescript
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { OnboardingProgress } from './OnboardingProgress'
import { ProfileStep } from './steps/ProfileStep'
import { KYCBVNStep } from './steps/KYCBVNStep'
import { KYCNINStep } from './steps/KYCNINStep'
import { FirstDocumentStep } from './steps/FirstDocumentStep'
import { CompletionStep } from './steps/CompletionStep'
import { SkipOnboardingModal } from './SkipOnboardingModal'
import { Button } from '@/interface/components/ui'

interface OnboardingWizardProps {
  role: 'student' | 'sponsor' | 'university'
  completedSteps: string[]
}

const STUDENT_STEPS = ['profile', 'kyc_bvn', 'kyc_nin', 'first_document']
const SPONSOR_STEPS = ['profile', 'kyc_bvn', 'company_info']
const UNIVERSITY_STEPS = ['profile', 'institution_info', 'team_setup']

export function OnboardingWizard({ role, completedSteps }: OnboardingWizardProps) {
  const router = useRouter()
  const [showSkipModal, setShowSkipModal] = useState(false)

  const steps = role === 'student'
    ? STUDENT_STEPS
    : role === 'sponsor'
    ? SPONSOR_STEPS
    : UNIVERSITY_STEPS

  const currentStepIndex = steps.findIndex(step => !completedSteps.includes(step))
  const currentStep = steps[currentStepIndex] || 'complete'

  async function completeStep(step: string) {
    await fetch('/api/v2/settings/onboarding/complete-step', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ step }),
    })
    router.refresh()
  }

  async function skipOnboarding() {
    await fetch('/api/v2/settings/onboarding/skip', { method: 'POST' })
    router.push(`/${role}`)
  }

  if (currentStep === 'complete') {
    return <CompletionStep role={role} />
  }

  return (
    <div className="max-w-2xl mx-auto py-12">
      <OnboardingProgress steps={steps} currentStep={currentStep} completedSteps={completedSteps} />

      <div className="mt-8">
        {currentStep === 'profile' && (
          <ProfileStep onComplete={() => completeStep('profile')} />
        )}
        {currentStep === 'kyc_bvn' && (
          <KYCBVNStep onComplete={() => completeStep('kyc_bvn')} />
        )}
        {currentStep === 'kyc_nin' && (
          <KYCNINStep onComplete={() => completeStep('kyc_nin')} />
        )}
        {currentStep === 'first_document' && (
          <FirstDocumentStep onComplete={() => completeStep('first_document')} />
        )}
        {currentStep === 'company_info' && (
          <CompanyInfoStep onComplete={() => completeStep('company_info')} />
        )}
        {/* ... other steps */}
      </div>

      <div className="mt-8 flex justify-end">
        <Button variant="ghost" onClick={() => setShowSkipModal(true)}>
          Skip for now
        </Button>
      </div>

      <SkipOnboardingModal
        open={showSkipModal}
        onClose={() => setShowSkipModal(false)}
        onConfirm={skipOnboarding}
      />
    </div>
  )
}
```

**OnboardingChecklist.tsx (dashboard widget):**
```typescript
'use client'

import { Card, Progress, Button } from '@/interface/components/ui'
import Link from 'next/link'

interface OnboardingChecklistProps {
  role: 'student' | 'sponsor' | 'university'
  completedSteps: string[]
  totalSteps: number
}

export function OnboardingChecklist({
  role,
  completedSteps,
  totalSteps,
}: OnboardingChecklistProps) {
  const progress = (completedSteps.length / totalSteps) * 100

  if (progress === 100) return null

  return (
    <Card className="bg-gradient-to-r from-brand-primary/5 to-brand-gold/5 border-brand-primary/20">
      <Card.Content className="p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-label-md font-medium">Complete your profile</h3>
          <span className="text-label-sm text-fg-muted">
            {completedSteps.length}/{totalSteps} steps
          </span>
        </div>
        <Progress value={progress} className="h-2 mb-4" />
        <Link href={`/${role}/onboarding`}>
          <Button size="sm" variant="primary">
            Continue setup
          </Button>
        </Link>
      </Card.Content>
    </Card>
  )
}
```

Create onboarding page:

```
src/app/(dashboard)/onboarding/
├── layout.tsx
└── page.tsx
```

---

### Task 6: Notification Components

Create `src/interface/components/notifications/` with:

```
src/interface/components/notifications/
├── index.ts
├── NotificationBell.tsx         # Bell icon with unread count
├── NotificationCenter.tsx       # Dropdown with notification list
├── NotificationItem.tsx         # Individual notification
├── NotificationList.tsx         # List with infinite scroll
├── NotificationEmpty.tsx        # Empty state
├── NotificationFilters.tsx      # Filter by type/read status
└── Toast.tsx                    # Toast notification component
```

**NotificationBell.tsx:**
```typescript
'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { NotificationCenter } from './NotificationCenter'
import { BellIcon } from '@/interface/components/icons'

export function NotificationBell() {
  const [isOpen, setIsOpen] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)
  const supabase = createClient()

  useEffect(() => {
    // Fetch initial unread count
    fetchUnreadCount()

    // Subscribe to realtime notifications
    const channel = supabase
      .channel('notifications')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
        },
        (payload) => {
          setUnreadCount(c => c + 1)
          // Show toast for high priority
          if (payload.new.priority === 'high' || payload.new.priority === 'urgent') {
            showToast(payload.new)
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [])

  async function fetchUnreadCount() {
    const response = await fetch('/api/v2/notifications/unread-count')
    const data = await response.json()
    if (data.success) {
      setUnreadCount(data.data.count)
    }
  }

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 rounded-lg hover:bg-surface-hover transition-colors"
      >
        <BellIcon className="w-5 h-5 text-fg-muted" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 w-5 h-5 bg-error text-white text-label-xs rounded-full flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <NotificationCenter
          onClose={() => setIsOpen(false)}
          onMarkAllRead={() => setUnreadCount(0)}
        />
      )}
    </div>
  )
}
```

---

### Task 7: Settings API Routes

Create `src/app/api/v2/settings/` with:

```
src/app/api/v2/settings/
├── profile/
│   └── route.ts                 # GET, PUT profile
├── notifications/
│   └── route.ts                 # GET, PUT notification preferences
├── privacy/
│   └── route.ts                 # GET, PUT privacy settings
├── appearance/
│   └── route.ts                 # GET, PUT theme/language
├── onboarding/
│   ├── status/route.ts          # GET onboarding status
│   ├── complete-step/route.ts   # POST complete step
│   └── skip/route.ts            # POST skip onboarding
└── account/
    ├── export/route.ts          # POST request data export
    └── delete/route.ts          # POST request deletion
```

---

### Task 8: Notifications API Routes

Create `src/app/api/v2/notifications/` with:

```
src/app/api/v2/notifications/
├── route.ts                     # GET list, POST mark all read
├── unread-count/route.ts        # GET unread count
├── [id]/
│   ├── route.ts                 # GET detail, DELETE
│   └── read/route.ts            # POST mark as read
└── preferences/
    └── route.ts                 # GET, PUT notification preferences
```

---

## Code Quality Requirements

### Reference Existing Patterns
- `src/interface/components/ui/Button.tsx` - Button component
- `src/interface/components/ui/Modal.tsx` - Modal component
- `src/interface/components/student/DocumentCard.tsx` - Card pattern
- `src/interface/components/layout/DashboardLayout.tsx` - Layout pattern
- `src/app/api/v2/_shared/response.ts` - API response helpers
- `src/app/api/v2/_shared/auth.ts` - Auth helpers

### Component Requirements
- All components must be in `'use client'` if they use hooks
- Use existing UI primitives from `@/interface/components/ui`
- Follow existing styling patterns (Tailwind classes)
- All forms must have loading states and error handling
- All modals must have proper focus management

### TypeScript Requirements
- All props must have interfaces
- No `any` types
- All event handlers must be properly typed

### Accessibility
- All interactive elements must be keyboard accessible
- All forms must have proper labels
- All images must have alt text
- Use semantic HTML elements

---

## Validation Checklist

Before completing, verify:
- [ ] `npx tsc --noEmit` passes with zero errors
- [ ] All pages have metadata (title, description)
- [ ] All forms have validation and error states
- [ ] All API routes return proper response format
- [ ] All components use existing UI primitives
- [ ] All pages are responsive (mobile-first)
- [ ] All sensitive routes are protected with `requireAuth`

---

## Start Implementation

Begin with Task 1 (Auth UI Components). Read existing patterns first:
1. Read `src/interface/components/ui/Button.tsx`
2. Read `src/interface/components/ui/Input.tsx`
3. Read `src/interface/components/ui/Modal.tsx`
4. Read `src/app/api/v2/_shared/response.ts`
5. Then implement auth components following these patterns

Work systematically through all 8 tasks. Create full implementations, no mocks.

## PROMPT END
