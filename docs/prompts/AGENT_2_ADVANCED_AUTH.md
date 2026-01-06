# Agent 2: Advanced Auth Features Implementation Guide

> **Agent Assignment**: Advanced Authentication Features  
> **Components**: TotpSetupModal, TotpVerifyForm, MagicLinkForm, GoogleSignInButton, SessionsTable  
> **Reference**: See `PARALLEL_AUTH_COMPONENTS.md` for shared contracts

---

## Overview

You are responsible for implementing advanced authentication features including MFA (TOTP), magic links, social authentication, and session management.

---

## Components to Implement

### 1. TotpSetupModal

**File**: `src/interface/components/auth/TotpSetupModal.tsx`

**Props Interface**:
```typescript
export interface TotpSetupModalProps {
  open: boolean
  onClose: () => void
  onSuccess?: () => void
  email: string
}
```

**Requirements**:
- Multi-step wizard (QR → Verify → Backup Codes)
- QR code display using `qrcode` library
- Manual secret entry option
- Verification step with code input
- Backup codes display (one-time copy)
- Step progress indicator
- Error handling
- Success callback

**Implementation Steps**:

1. **Set up modal and state**:
```typescript
import { useState, useEffect } from 'react'
import { Modal } from '@/interface/components/ui/Modal'
import { TotpInput } from './TotpInput'
import type { TotpSetupData, MfaStep } from './types'

const [step, setStep] = useState<MfaStep>('qr')
const [setupData, setSetupData] = useState<TotpSetupData | null>(null)
const [isLoading, setIsLoading] = useState(false)
const [error, setError] = useState<string | null>(null)
```

2. **Fetch TOTP setup data**:
```typescript
useEffect(() => {
  if (open && step === 'qr') {
    setupTotp()
  }
}, [open, step])

async function setupTotp() {
  setIsLoading(true)
  setError(null)
  
  try {
    const response = await fetch('/api/v2/auth/totp/setup', {
      method: 'POST',
    })
    
    const result = await response.json()
    
    if (!response.ok) {
      setError(result.error || 'Failed to setup 2FA')
      return
    }
    
    // Generate QR code data URL
    const QRCode = await import('qrcode')
    const qrCodeDataUrl = await QRCode.toDataURL(result.data.uri)
    
    setSetupData({
      secret: result.data.secret,
      qrCodeDataUrl,
      uri: result.data.uri,
      backupCodes: result.data.backupCodes,
    })
  } catch (err) {
    setError('An unexpected error occurred')
  } finally {
    setIsLoading(false)
  }
}
```

3. **QR Code Step**:
```typescript
{step === 'qr' && setupData && (
  <div className="space-y-4">
    <p className="text-body-sm text-fg-muted">
      Scan this QR code with your authenticator app (Google Authenticator, Authy, etc.)
    </p>
    <div className="flex justify-center">
      <img 
        src={setupData.qrCodeDataUrl} 
        alt="TOTP QR Code"
        className="w-48 h-48"
      />
    </div>
    <div className="space-y-2">
      <p className="text-label-sm text-fg-muted">Or enter this code manually:</p>
      <code className="block p-2 bg-surface rounded text-body-sm font-mono">
        {setupData.secret}
      </code>
    </div>
    <Button onClick={() => setStep('verify')} variant="primary" fullWidth>
      Continue
    </Button>
  </div>
)}
```

4. **Verification Step**:
```typescript
{step === 'verify' && (
  <div className="space-y-4">
    <p className="text-body-sm text-fg-muted">
      Enter the 6-digit code from your authenticator app to verify setup.
    </p>
    <TotpInput
      onComplete={async (code) => {
        const response = await fetch('/api/v2/auth/totp/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code }),
        })
        
        const result = await response.json()
        
        if (!response.ok) {
          setError(result.error || 'Invalid code')
          return
        }
        
        setStep('backup')
      }}
      error={error}
    />
  </div>
)}
```

5. **Backup Codes Step**:
```typescript
{step === 'backup' && setupData && (
  <div className="space-y-4">
    <p className="text-body-sm text-fg-muted">
      Save these backup codes in a safe place. You can use them to access your account if you lose your device.
    </p>
    <div className="p-4 bg-surface rounded-lg space-y-2">
      {setupData.backupCodes.map((code, i) => (
        <code key={i} className="block text-body-sm font-mono">
          {code}
        </code>
      ))}
    </div>
    <Button
      onClick={() => {
        navigator.clipboard.writeText(setupData.backupCodes.join('\n'))
        // Show toast or success message
      }}
      variant="secondary"
      fullWidth
    >
      Copy Codes
    </Button>
    <Button onClick={() => {
      onSuccess?.()
      onClose()
    }} variant="primary" fullWidth>
      Done
    </Button>
  </div>
)}
```

**Testing Checklist**:
- [ ] Modal opens/closes correctly
- [ ] QR code displays correctly
- [ ] Manual secret entry works
- [ ] Verification step works
- [ ] Backup codes display correctly
- [ ] Error handling works
- [ ] Success callback fires

---

### 2. TotpVerifyForm

**File**: `src/interface/components/auth/TotpVerifyForm.tsx`

**Props Interface**:
```typescript
export interface TotpVerifyFormProps {
  factorId?: string
  onSuccess?: () => void
  onCancel?: () => void
  showBackupCodeOption?: boolean
}
```

**Requirements**:
- 6-digit code input (auto-focus, auto-submit)
- Backup code input option
- Error handling
- Loading states
- Success callback

**Implementation Steps**:

1. **Set up form**:
```typescript
import { TotpInput } from './TotpInput'
import { useForm } from 'react-hook-form'
import { backupCodeSchema } from './schemas'

const [useBackupCode, setUseBackupCode] = useState(false)
const [error, setError] = useState<string | null>(null)
const [isLoading, setIsLoading] = useState(false)

const { register, handleSubmit, formState: { errors } } = useForm({
  resolver: zodResolver(useBackupCode ? backupCodeSchema : totpVerifySchema),
})
```

2. **TOTP Code Input**:
```typescript
{!useBackupCode ? (
  <TotpInput
    onComplete={async (code) => {
      setIsLoading(true)
      setError(null)
      
      try {
        const response = await fetch('/api/v2/auth/totp/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            code,
            factorId,
          }),
        })
        
        const result = await response.json()
        
        if (!response.ok) {
          setError(result.error || 'Invalid code')
          return
        }
        
        onSuccess?.()
      } catch (err) {
        setError('An unexpected error occurred')
      } finally {
        setIsLoading(false)
      }
    }}
    error={error}
    disabled={isLoading}
  />
) : (
  // Backup code input
)}
```

3. **Backup Code Option**:
```typescript
{showBackupCodeOption && (
  <div className="text-center">
    <button
      type="button"
      onClick={() => setUseBackupCode(!useBackupCode)}
      className="text-body-sm text-brand hover:underline"
    >
      {useBackupCode ? 'Use authenticator code' : 'Use backup code instead'}
    </button>
  </div>
)}
```

**Testing Checklist**:
- [ ] Code input auto-submits on 6 digits
- [ ] Error handling works
- [ ] Backup code option works
- [ ] Loading states work
- [ ] Success callback fires

---

### 3. MagicLinkForm

**File**: `src/interface/components/auth/MagicLinkForm.tsx`

**Props Interface**:
```typescript
export interface MagicLinkFormProps {
  defaultEmail?: string
  onSuccess?: () => void
  onBackToLogin?: () => void
}
```

**Requirements**:
- Email input with validation
- Submit button with loading state
- Success message after submission
- Back to login link
- Form validation using `magicLinkSchema`

**Implementation**: Similar to `ForgotPasswordForm` pattern

**API**: `POST /api/v2/auth/magic-link`

**Testing Checklist**:
- [ ] Email validation works
- [ ] Success message displays
- [ ] Error handling works
- [ ] Loading state during submission

---

### 4. GoogleSignInButton

**File**: `src/interface/components/auth/GoogleSignInButton.tsx`

**Props Interface**:
```typescript
export interface GoogleSignInButtonProps {
  redirectTo?: string
  disabled?: boolean
  fullWidth?: boolean
  size?: 'md' | 'lg'
}
```

**Requirements**:
- Google branding (logo + text)
- Loading state during OAuth flow
- Error handling
- Redirect handling

**Implementation Steps**:

```typescript
const [isLoading, setIsLoading] = useState(false)

async function handleGoogleSignIn() {
  setIsLoading(true)
  setError(null)
  
  try {
    const response = await fetch('/api/v2/auth/google', {
      method: 'GET',
      headers: {
        'X-Redirect-To': redirectTo || window.location.pathname,
      },
    })
    
    const result = await response.json()
    
    if (!response.ok) {
      setError(result.error || 'Failed to initiate Google sign-in')
      return
    }
    
    // Redirect to Google OAuth
    window.location.href = result.data.url
  } catch (err) {
    setError('An unexpected error occurred')
    setIsLoading(false)
  }
}

return (
  <Button
    onClick={handleGoogleSignIn}
    variant="secondary"
    fullWidth={fullWidth}
    size={size}
    loading={isLoading}
    disabled={disabled || isLoading}
    startIcon={<GoogleIcon />}
  >
    Continue with Google
  </Button>
)
```

**Testing Checklist**:
- [ ] Button renders correctly
- [ ] Google OAuth flow initiates
- [ ] Loading state works
- [ ] Error handling works

---

### 5. SessionsTable

**File**: `src/interface/components/auth/SessionsTable.tsx`

**Props Interface**:
```typescript
export interface SessionsTableProps {
  sessions: UserSession[]
  currentSessionId: string
  onRevokeSession?: (sessionId: string) => void
  onRevokeAllOther?: () => void
  isLoading?: boolean
}
```

**Requirements**:
- Table/list of active sessions
- Current session indicator
- Device/browser/location info
- Revoke session action
- Revoke all other sessions action
- Loading states
- Empty state

**Implementation Steps**:

```typescript
import { Card } from '@/interface/components/ui/Card'
import { Button } from '@/interface/components/ui/Button'
import { Trash2, Monitor, Smartphone, Tablet } from 'lucide-react'

function getDeviceIcon(deviceName: string) {
  if (deviceName.toLowerCase().includes('mobile')) return <Smartphone />
  if (deviceName.toLowerCase().includes('tablet')) return <Tablet />
  return <Monitor />
}

export function SessionsTable({
  sessions,
  currentSessionId,
  onRevokeSession,
  onRevokeAllOther,
  isLoading,
}: SessionsTableProps) {
  const otherSessions = sessions.filter(s => s.id !== currentSessionId)
  const currentSession = sessions.find(s => s.id === currentSessionId)

  if (isLoading) {
    return <div>Loading sessions...</div>
  }

  return (
    <div className="space-y-4">
      {/* Current Session */}
      {currentSession && (
        <Card>
          <Card.Content className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {getDeviceIcon(currentSession.deviceName)}
                <div>
                  <p className="text-body-md font-medium">
                    {currentSession.deviceName}
                  </p>
                  <p className="text-body-sm text-fg-muted">
                    {currentSession.browser} • {currentSession.operatingSystem}
                  </p>
                  {currentSession.city && (
                    <p className="text-body-xs text-fg-muted">
                      {currentSession.city}, {currentSession.country}
                    </p>
                  )}
                </div>
              </div>
              <Badge variant="success">Current Session</Badge>
            </div>
          </Card.Content>
        </Card>
      )}

      {/* Other Sessions */}
      {otherSessions.length > 0 && (
        <>
          <div className="flex items-center justify-between">
            <h3 className="text-heading-sm font-semibold">Other Sessions</h3>
            <Button
              onClick={onRevokeAllOther}
              variant="danger"
              size="sm"
            >
              Revoke All
            </Button>
          </div>
          
          <div className="space-y-2">
            {otherSessions.map((session) => (
              <Card key={session.id}>
                <Card.Content className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      {getDeviceIcon(session.deviceName)}
                      <div>
                        <p className="text-body-md font-medium">
                          {session.deviceName}
                        </p>
                        <p className="text-body-sm text-fg-muted">
                          {session.browser} • {session.operatingSystem}
                        </p>
                        <p className="text-body-xs text-fg-muted">
                          Last active: {formatSessionDate(session.lastActivityAt)}
                        </p>
                      </div>
                    </div>
                    <Button
                      onClick={() => onRevokeSession?.(session.id)}
                      variant="ghost"
                      size="sm"
                      startIcon={<Trash2 />}
                    >
                      Revoke
                    </Button>
                  </div>
                </Card.Content>
              </Card>
            ))}
          </div>
        </>
      )}

      {otherSessions.length === 0 && (
        <p className="text-body-sm text-fg-muted text-center py-8">
          No other active sessions
        </p>
      )}
    </div>
  )
}
```

**Testing Checklist**:
- [ ] Current session displays correctly
- [ ] Other sessions list correctly
- [ ] Revoke session works
- [ ] Revoke all works
- [ ] Loading states work
- [ ] Empty state displays

---

## Shared Dependencies

### Required Imports

```typescript
// UI Components
import { Modal } from '@/interface/components/ui/Modal'
import { Button } from '@/interface/components/ui/Button'
import { Card } from '@/interface/components/ui/Card'
import { Badge } from '@/interface/components/ui/Badge'

// Auth Components
import { TotpInput } from './TotpInput'

// Types & Schemas
import type { TotpSetupData, MfaStep, UserSession } from './types'
import { totpVerifySchema, backupCodeSchema, magicLinkSchema } from './schemas'
import { formatSessionDate } from './utils'

// Utilities
import { cn } from '@/lib/utils'
```

---

## Validation Checklist

Before marking components complete:

- [ ] All components follow structure pattern
- [ ] Modal components have proper focus management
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

1. Implement `TotpSetupModal.tsx`
2. Implement `TotpVerifyForm.tsx`
3. Implement `MagicLinkForm.tsx`
4. Implement `GoogleSignInButton.tsx`
5. Implement `SessionsTable.tsx`
6. Write tests for each component
7. Update `index.ts` exports
8. Run validation checklist

---

## Support

- **Shared contracts**: `PARALLEL_AUTH_COMPONENTS.md`
- **Type definitions**: `src/interface/components/auth/types.ts`
- **Schemas**: `src/interface/components/auth/schemas.ts`
- **UI patterns**: `src/interface/components/ui/`

