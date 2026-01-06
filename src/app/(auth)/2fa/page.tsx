'use client'

import { Suspense, useState, useRef, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Shield, AlertCircle, Loader2, ArrowLeft, KeyRound, Mail, Smartphone, RefreshCw } from 'lucide-react'
import { AuthCard } from '@/interface/components/auth/AuthCard'
import { AuthHeader } from '@/interface/components/auth/AuthHeader'

type TwoFactorMethod = 'totp' | 'email' | null

function TwoFactorAuthContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [code, setCode] = useState(['', '', '', '', '', ''])
  const [isBackupMode, setIsBackupMode] = useState(false)
  const [backupCode, setBackupCode] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSendingCode, setIsSendingCode] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [method, setMethod] = useState<TwoFactorMethod>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [emailCodeSent, setEmailCodeSent] = useState(false)
  const [resendCountdown, setResendCountdown] = useState(0)
  const [pendingSessionToken, setPendingSessionToken] = useState<string | null>(null)
  const inputRefs = useRef<(HTMLInputElement | null)[]>([])

  // Get pending session token from URL or sessionStorage
  // Using sessionStorage instead of localStorage for security - cleared on tab close
  // This prevents session tokens from persisting and being vulnerable to XSS attacks
  useEffect(() => {
    const token = searchParams.get('token') || sessionStorage.getItem('pendingSessionToken')
    if (token) {
      setPendingSessionToken(token)
      sessionStorage.setItem('pendingSessionToken', token)
    }

    // Fetch 2FA status to get method
    const fetchStatus = async () => {
      try {
        const response = await fetch('/api/v2/auth/totp/status')
        const result = await response.json()
        if (result.success && result.data?.enabled) {
          setMethod(result.data.method || 'totp')
        } else {
          // Default to totp if no method set
          setMethod('totp')
        }
      } catch {
        // Default to totp on error
        setMethod('totp')
      } finally {
        setIsLoading(false)
      }
    }
    fetchStatus()
  }, [searchParams])

  // Auto-focus first input
  useEffect(() => {
    if (!isBackupMode && !isLoading && inputRefs.current[0]) {
      // Only auto-focus for TOTP or after email code is sent
      if (method === 'totp' || emailCodeSent) {
        inputRefs.current[0].focus()
      }
    }
  }, [isBackupMode, isLoading, method, emailCodeSent])

  // Countdown timer for resend button
  useEffect(() => {
    if (resendCountdown > 0) {
      const timer = setTimeout(() => setResendCountdown(resendCountdown - 1), 1000)
      return () => clearTimeout(timer)
    }
    return undefined
  }, [resendCountdown])

  const handleCodeChange = (index: number, value: string) => {
    // Only allow digits
    const digit = value.replace(/\D/g, '').slice(-1)
    const newCode = [...code]
    newCode[index] = digit
    setCode(newCode)
    setError(null)

    // Auto-advance to next input
    if (digit && index < 5) {
      inputRefs.current[index + 1]?.focus()
    }

    // Auto-submit when complete
    if (digit && index === 5 && newCode.every(d => d !== '')) {
      handleSubmit(newCode.join(''))
    }
  }

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    // Handle backspace to go to previous input
    if (e.key === 'Backspace' && !code[index] && index > 0) {
      inputRefs.current[index - 1]?.focus()
    }
  }

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault()
    const pastedData = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
    if (pastedData.length === 6) {
      const newCode = pastedData.split('')
      setCode(newCode)
      handleSubmit(pastedData)
    }
  }

  const handleSendEmailCode = useCallback(async () => {
    setIsSendingCode(true)
    setError(null)

    try {
      const response = await fetch('/api/v2/auth/2fa/send-email-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pendingSessionToken }),
      })

      const result = await response.json()

      if (result.success) {
        setEmailCodeSent(true)
        setResendCountdown(60) // 60 second cooldown
        setCode(['', '', '', '', '', ''])
      } else {
        setError(result.error || 'Failed to send code')
      }
    } catch {
      setError('Failed to send verification code')
    } finally {
      setIsSendingCode(false)
    }
  }, [pendingSessionToken])

  const handleSubmit = async (submittedCode?: string) => {
    const codeToVerify = submittedCode || (isBackupMode ? backupCode : code.join(''))

    if (isBackupMode && !backupCode.trim()) {
      setError('Please enter your backup code')
      return
    }

    if (!isBackupMode && codeToVerify.length !== 6) {
      setError('Please enter all 6 digits')
      return
    }

    if (!pendingSessionToken) {
      setError('Session expired. Please sign in again.')
      router.push('/login')
      return
    }

    setIsSubmitting(true)
    setError(null)

    try {
      const response = await fetch('/api/v2/auth/totp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: codeToVerify,
          pendingSessionToken,
          isBackupCode: isBackupMode,
          isSetupVerification: false,
        }),
      })

      const result = await response.json()

      if (result.success) {
        // Clear pending session token from sessionStorage
        sessionStorage.removeItem('pendingSessionToken')
        // Redirect to dashboard
        const redirectTo = result.data?.redirectTo || '/dashboard'
        router.push(redirectTo)
      } else {
        setError(result.error || 'Verification failed')
        if (!isBackupMode) {
          setCode(['', '', '', '', '', ''])
          inputRefs.current[0]?.focus()
        }
      }
    } catch {
      setError('Failed to verify code. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleBackupSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    handleSubmit()
  }

  // Loading state
  if (isLoading) {
    return (
      <AuthCard>
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-brand" />
        </div>
      </AuthCard>
    )
  }

  const isEmailMethod = method === 'email'

  return (
    <AuthCard>
      {/* Back Link */}
      <Link
        href="/login"
        className="inline-flex items-center gap-2 text-body-sm text-fg-muted hover:text-fg transition-colors mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to login
      </Link>

      {/* Header */}
      <div className="mb-8">
        <div className="w-14 h-14 bg-brand/10 rounded-xl flex items-center justify-center mb-6">
          {isBackupMode ? (
            <KeyRound className="w-7 h-7 text-brand" />
          ) : isEmailMethod ? (
            <Mail className="w-7 h-7 text-brand" />
          ) : (
            <Shield className="w-7 h-7 text-brand" />
          )}
        </div>
        <AuthHeader
          title={
            isBackupMode
              ? 'Enter backup code'
              : isEmailMethod
                ? 'Check your email'
                : 'Two-factor authentication'
          }
          subtitle={
            isBackupMode
              ? 'Enter one of your backup codes to sign in'
              : isEmailMethod
                ? emailCodeSent
                  ? 'Enter the 6-digit code we sent to your email'
                  : "We'll send a verification code to your email"
                : 'Enter the 6-digit code from your authenticator app'
          }
          showLogo={false}
        />
      </div>

      {/* Error Alert */}
      {error && (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-status-error-subtle text-status-error mb-6">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <p className="text-body-sm">{error}</p>
        </div>
      )}

      {isBackupMode ? (
        /* Backup Code Form */
        <form onSubmit={handleBackupSubmit} className="space-y-6">
          <div>
            <label className="block text-body-sm font-medium text-fg mb-2">
              Backup code
            </label>
            <input
              type="text"
              value={backupCode}
              onChange={(e) => {
                setBackupCode(e.target.value.toUpperCase())
                setError(null)
              }}
              placeholder="XXXXXXXX"
              className="w-full px-4 py-3 bg-surface-tertiary rounded-xl text-body-md text-fg border border-border-light focus:ring-2 focus:ring-brand focus:border-brand transition-all font-mono tracking-wider uppercase"
              autoFocus
              disabled={isSubmitting}
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting || !backupCode.trim()}
            className="btn btn-primary w-full h-12 text-body-md"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Verifying...
              </>
            ) : (
              'Verify backup code'
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setIsBackupMode(false)
              setBackupCode('')
              setError(null)
            }}
            className="w-full flex items-center justify-center gap-2 text-body-sm text-fg-muted hover:text-fg transition-colors"
          >
            {isEmailMethod ? (
              <>
                <Mail className="w-4 h-4" />
                Use email code instead
              </>
            ) : (
              <>
                <Smartphone className="w-4 h-4" />
                Use authenticator app instead
              </>
            )}
          </button>
        </form>
      ) : isEmailMethod && !emailCodeSent ? (
        /* Email - Send Code Button */
        <div className="space-y-6">
          <button
            type="button"
            onClick={handleSendEmailCode}
            disabled={isSendingCode}
            className="btn btn-primary w-full h-12 text-body-md"
          >
            {isSendingCode ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Sending code...
              </>
            ) : (
              <>
                <Mail className="w-4 h-4 mr-2" />
                Send verification code
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setIsBackupMode(true)
              setError(null)
            }}
            className="w-full flex items-center justify-center gap-2 text-body-sm text-fg-muted hover:text-fg transition-colors"
          >
            <KeyRound className="w-4 h-4" />
            Use backup code instead
          </button>
        </div>
      ) : (
        /* Code Input (TOTP or Email OTP) */
        <div className="space-y-6">
          <div>
            <label className="block text-body-sm font-medium text-fg mb-3">
              Verification code
            </label>
            <div className="flex gap-2" onPaste={handlePaste}>
              {code.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => { inputRefs.current[index] = el }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleCodeChange(index, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(index, e)}
                  disabled={isSubmitting}
                  className="w-12 h-14 text-center text-xl font-semibold bg-surface-tertiary rounded-xl text-fg border border-border-light focus:ring-2 focus:ring-brand focus:border-brand transition-all"
                />
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleSubmit()}
            disabled={isSubmitting || code.some(d => !d)}
            className="btn btn-primary w-full h-12 text-body-md"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Verifying...
              </>
            ) : (
              'Verify code'
            )}
          </button>

          {/* Resend button for email method */}
          {isEmailMethod && (
            <button
              type="button"
              onClick={handleSendEmailCode}
              disabled={isSendingCode || resendCountdown > 0}
              className="w-full flex items-center justify-center gap-2 text-body-sm text-fg-muted hover:text-fg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <RefreshCw className={`w-4 h-4 ${isSendingCode ? 'animate-spin' : ''}`} />
              {resendCountdown > 0
                ? `Resend code in ${resendCountdown}s`
                : isSendingCode
                  ? 'Sending...'
                  : 'Resend code'}
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setIsBackupMode(true)
              setCode(['', '', '', '', '', ''])
              setError(null)
            }}
            className="w-full flex items-center justify-center gap-2 text-body-sm text-fg-muted hover:text-fg transition-colors"
          >
            <KeyRound className="w-4 h-4" />
            Use backup code instead
          </button>
        </div>
      )}

      {/* Help text */}
      <p className="mt-8 text-center text-body-sm text-fg-muted">
        Having trouble?{' '}
        <Link href="/contact" className="text-brand hover:underline">
          Contact support
        </Link>
      </p>
    </AuthCard>
  )
}

function TwoFactorSkeleton() {
  return (
    <AuthCard>
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-brand" />
      </div>
    </AuthCard>
  )
}

export default function TwoFactorAuthPage() {
  return (
    <Suspense fallback={<TwoFactorSkeleton />}>
      <TwoFactorAuthContent />
    </Suspense>
  )
}

