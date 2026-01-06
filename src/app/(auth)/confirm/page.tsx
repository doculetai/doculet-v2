'use client'

import { useState, useEffect, Suspense } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Mail, ArrowRight, RefreshCw, CheckCircle, AlertCircle, Loader2 } from 'lucide-react'
import { AuthCard } from '@/interface/components/auth/AuthCard'
import { AuthHeader } from '@/interface/components/auth/AuthHeader'

function ConfirmPageContent() {
  const searchParams = useSearchParams()
  const isPending = searchParams.get('pending') === 'true'
  const emailParam = searchParams.get('email')

  const [email, setEmail] = useState(emailParam || '')
  const [isResending, setIsResending] = useState(false)
  const [resendStatus, setResendStatus] = useState<'idle' | 'success' | 'error'>('idle')
  const [countdown, setCountdown] = useState(0)
  const [errorMessage, setErrorState] = useState('')

  // Countdown timer for rate limiting
  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000)
      return () => clearTimeout(timer)
    }
    return undefined
  }, [countdown])

  const handleResend = async () => {
    if (!email || countdown > 0) return

    setIsResending(true)
    setResendStatus('idle')
    setErrorState('')

    try {
      const response = await fetch('/api/v2/auth/resend-verification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })

      const data = await response.json()

      if (!response.ok) {
        if (response.status === 429 && data.retryAfter) {
          setCountdown(data.retryAfter)
        }
        setResendStatus('error')
        setErrorState(data.error || 'Failed to resend email')
        return
      }

      setResendStatus('success')
      setCountdown(60) // 1 minute cooldown
    } catch {
      setResendStatus('error')
      setErrorState('Failed to resend email')
    } finally {
      setIsResending(false)
    }
  }

  return (
    <AuthCard>
      {/* Icon */}
      <div className="w-20 h-20 bg-brand/10 rounded-full flex items-center justify-center mx-auto mb-8">
        <Mail className="w-10 h-10 text-brand" />
      </div>

      {/* Content */}
      <AuthHeader
        title={isPending ? 'Verify your email' : 'Check your email'}
        subtitle={
          isPending
            ? 'Please verify your email address to continue using Doculet.'
            : "We've sent a confirmation link to your email address. Click the link to verify your account and get started."
        }
        showLogo={false}
      />

      {/* Success/Error Messages */}
      {resendStatus === 'success' && (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-status-success-subtle text-status-success mb-6">
          <CheckCircle className="w-5 h-5 flex-shrink-0" />
          <p className="text-body-sm">Verification email sent! Check your inbox.</p>
        </div>
      )}

      {resendStatus === 'error' && (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-status-error-subtle text-status-error mb-6">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <p className="text-body-sm">{errorMessage}</p>
        </div>
      )}

      {/* Resend Section */}
      <div className="bg-surface-tertiary rounded-xl p-6 mb-8 border border-border-light">
        <h3 className="font-medium text-fg mb-4">Didn&apos;t receive the email?</h3>

        {/* Email input for resend */}
        <div className="mb-4">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your email"
            className="w-full px-4 py-3 rounded-xl border border-border-light bg-surface text-fg text-body-md focus:outline-none focus:ring-2 focus:ring-brand focus:border-brand transition-all"
          />
        </div>

        {/* Resend button */}
        <button
          onClick={handleResend}
          disabled={isResending || countdown > 0 || !email}
          className="btn btn-primary w-full h-12 text-body-md disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isResending ? (
            <>
              <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
              Sending...
            </>
          ) : countdown > 0 ? (
            `Resend in ${countdown}s`
          ) : (
            <>
              <RefreshCw className="w-4 h-4 mr-2" />
              Resend verification email
            </>
          )}
        </button>

        {/* Tips */}
        <ul className="text-body-sm text-fg-muted text-left space-y-2 mt-4">
          <li>• Check your spam or junk folder</li>
          <li>• Make sure you entered the correct email</li>
        </ul>
      </div>

      {/* Back to login */}
      <Link
        href="/login"
        className="inline-flex items-center gap-2 text-fg font-medium hover:text-brand transition-colors"
      >
        Back to login
        <ArrowRight className="w-4 h-4" />
      </Link>
    </AuthCard>
  )
}

function ConfirmPageLoading() {
  return (
    <AuthCard>
      <div className="flex flex-col items-center gap-3 py-12">
        <Loader2 className="w-8 h-8 animate-spin text-brand" />
        <p className="text-fg-muted">Loading...</p>
      </div>
    </AuthCard>
  )
}

export default function ConfirmPage() {
  return (
    <Suspense fallback={<ConfirmPageLoading />}>
      <ConfirmPageContent />
    </Suspense>
  )
}

