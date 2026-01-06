'use client'

/**
 * Verify Email Page
 *
 * Email verification landing page - handles OTP verification codes via Supabase.
 */

import { useState, useEffect, Suspense, useCallback } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Mail, Check, AlertCircle, RefreshCw } from 'lucide-react'
import { createBrowserClient } from '@supabase/ssr'

import { Card } from '@/interface/components/ui/Card'
import { Button } from '@/interface/components/ui/Button'
import { TotpInput } from '@/interface/components/auth'

type ViewState = 'verify' | 'success' | 'error'

/**
 * Verify email content with search params
 */
function VerifyEmailContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const email = searchParams.get('email')
  const token = searchParams.get('token')
  const type = searchParams.get('type') // 'signup' or 'email_change'

  const [view, setView] = useState<ViewState>('verify')
  const [errorMessage, setErrorState] = useState<string>('')
  const [isVerifying, setIsVerifying] = useState(false)
  const [isResending, setIsResending] = useState(false)
  const [resendCooldown, setResendCooldown] = useState(0)

  // Get Supabase configuration from environment
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  // Lazily create Supabase client to avoid build-time errors
  const getSupabaseClient = useCallback(() => {
    if (!supabaseUrl || !supabaseAnonKey) {
      throw new Error('Missing Supabase configuration')
    }
    return createBrowserClient(supabaseUrl, supabaseAnonKey)
  }, [supabaseUrl, supabaseAnonKey])

  const handleTokenVerification = useCallback(async (verificationToken: string, userEmail: string) => {
    setIsVerifying(true)
    try {
      const supabase = getSupabaseClient()
      const { error } = await supabase.auth.verifyOtp({
        email: userEmail,
        token: verificationToken,
        type: type === 'email_change' ? 'email_change' : 'signup',
      })

      if (error) {
        setErrorState(error.message || 'Verification link has expired')
        setView('error')
        return
      }

      setView('success')
    } catch {
      setErrorState('Verification failed. Please try again.')
      setView('error')
    } finally {
      setIsVerifying(false)
    }
  }, [getSupabaseClient, type])

  // Auto-verify if token is in URL (from email link)
  useEffect(() => {
    if (token && email) {
      handleTokenVerification(token, email)
    }
  }, [token, email, handleTokenVerification])

  // Resend cooldown timer
  useEffect(() => {
    if (resendCooldown > 0) {
      const timer = setTimeout(() => setResendCooldown(resendCooldown - 1), 1000)
      return () => clearTimeout(timer)
    }
    return undefined
  }, [resendCooldown])

  const handleCodeComplete = async (code: string) => {
    if (!email) {
      setErrorState('Email is required for verification.')
      return
    }

    setIsVerifying(true)
    setErrorState('')
    try {
      const supabase = getSupabaseClient()
      const { error } = await supabase.auth.verifyOtp({
        email: email,
        token: code,
        type: type === 'email_change' ? 'email_change' : 'signup',
      })

      if (error) {
        setErrorState(error.message || 'Invalid verification code. Please try again.')
        setIsVerifying(false)
        return
      }

      setView('success')
    } catch {
      setErrorState('Verification failed. Please try again.')
    } finally {
      setIsVerifying(false)
    }
  }

  const handleResendCode = async () => {
    if (resendCooldown > 0 || !email) return

    setIsResending(true)
    try {
      const supabase = getSupabaseClient()
      const { error } = await supabase.auth.resend({
        type: type === 'email_change' ? 'email_change' : 'signup',
        email: email,
      })

      if (error) {
        setErrorState(error.message || 'Failed to resend email')
        setIsResending(false)
        return
      }

      setResendCooldown(60) // 60 second cooldown
      setErrorState('')
    } catch {
      setErrorState('Failed to resend email. Please try again.')
    } finally {
      setIsResending(false)
    }
  }

  // Success view
  if (view === 'success') {
    return (
      <Card padding="lg" className="animate-fade-up text-center">
        {/* Success icon */}
        <div className="flex justify-center mb-4">
          <div className="p-3 rounded-full bg-success-bg">
            <Check className="h-8 w-8 text-success" />
          </div>
        </div>

        {/* Header */}
        <h1 className="text-heading-lg text-fg">Email verified</h1>
        <p className="text-body-md text-fg-muted mt-2">
          Your email has been successfully verified.
          You can now access all features.
        </p>

        {/* Action */}
        <Button
          variant="primary"
          fullWidth
          className="mt-6"
          onClick={() => router.push('/student')}
        >
          Go to dashboard
        </Button>
      </Card>
    )
  }

  // Error view (for token verification)
  if (view === 'error' && token) {
    return (
      <Card padding="lg" className="animate-fade-up text-center">
        {/* Error icon */}
        <div className="flex justify-center mb-4">
          <div className="p-3 rounded-full bg-error-bg">
            <AlertCircle className="h-8 w-8 text-error" />
          </div>
        </div>

        {/* Header */}
        <h1 className="text-heading-lg text-fg">Verification failed</h1>
        <p className="text-body-md text-fg-muted mt-2">
          {errorMessage || 'Unable to verify your email. The link may have expired.'}
        </p>

        {/* Actions */}
        <div className="mt-6 space-y-3">
          <Button
            variant="primary"
            fullWidth
            onClick={handleResendCode}
            loading={isResending}
            loadingText="Sending..."
            disabled={resendCooldown > 0 || !email}
          >
            {resendCooldown > 0
              ? `Resend in ${resendCooldown}s`
              : 'Send new verification email'}
          </Button>
          <Link
            href="/login"
            className="block text-body-sm text-brand hover:underline"
          >
            Back to sign in
          </Link>
        </div>
      </Card>
    )
  }

  // Code entry view (default)
  return (
    <Card padding="lg" className="animate-fade-up">
      {/* Header */}
      <div className="text-center mb-6">
        {/* Email icon */}
        <div className="flex justify-center mb-4">
          <div className="p-3 rounded-full bg-brand/10">
            <Mail className="h-8 w-8 text-brand" />
          </div>
        </div>

        <h1 className="text-heading-lg text-fg">Verify your email</h1>
        {email ? (
          <p className="text-body-md text-fg-muted mt-2">
            We sent a verification code to
            <br />
            <span className="text-fg font-medium">{email}</span>
          </p>
        ) : (
          <p className="text-body-md text-fg-muted mt-2">
            Enter the verification code from your email
          </p>
        )}
      </div>

      {/* Verifying state */}
      {isVerifying && (
        <div className="text-center py-8">
          <div className="inline-flex items-center gap-2 text-fg-muted">
            <RefreshCw className="h-5 w-5 animate-spin" />
            <span>Verifying...</span>
          </div>
        </div>
      )}

      {/* Code input */}
      {!isVerifying && (
        <>
          <TotpInput
            onComplete={handleCodeComplete}
            error={errorMessage}
            autoFocus
          />

          {/* Resend option */}
          <div className="mt-6 text-center">
            <p className="text-body-sm text-fg-muted mb-2">
              Didn&apos;t receive the code?
            </p>
            <button
              type="button"
              onClick={handleResendCode}
              disabled={resendCooldown > 0 || isResending || !email}
              className="text-body-sm text-brand font-medium hover:underline disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isResending
                ? 'Sending...'
                : resendCooldown > 0
                  ? `Resend in ${resendCooldown}s`
                  : 'Resend code'}
            </button>
          </div>
        </>
      )}

      {/* Back to login */}
      <p className="mt-6 text-center text-body-sm text-fg-muted">
        <Link href="/login" className="text-brand hover:underline">
          Back to sign in
        </Link>
      </p>
    </Card>
  )
}

/**
 * Verify email page wrapper with Suspense for useSearchParams
 */
export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <Card padding="lg" className="animate-pulse text-center">
          <div className="flex justify-center mb-4">
            <div className="w-14 h-14 bg-surface-tertiary rounded-full" />
          </div>
          <div className="h-8 bg-surface-tertiary rounded w-2/3 mx-auto mb-2" />
          <div className="h-4 bg-surface-tertiary rounded w-3/4 mx-auto mb-6" />
          <div className="flex justify-center gap-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="w-12 h-14 bg-surface-tertiary rounded-lg" />
            ))}
          </div>
        </Card>
      }
    >
      <VerifyEmailContent />
    </Suspense>
  )
}
