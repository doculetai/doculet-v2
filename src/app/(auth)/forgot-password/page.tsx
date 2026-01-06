'use client'

/**
 * Forgot Password Page
 *
 * Password reset request form - sends reset link to email via Supabase.
 */

import { useState } from 'react'
import Link from 'next/link'
import { Mail, ArrowLeft, Check } from 'lucide-react'
import { createBrowserClient } from '@supabase/ssr'

import { Card } from '@/interface/components/ui/Card'
import { Button } from '@/interface/components/ui/Button'
import { Input } from '@/interface/components/ui/Input'

type ViewState = 'form' | 'success'

export default function ForgotPasswordPage() {
  const [view, setView] = useState<ViewState>('form')
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | undefined>()
  const [isLoading, setIsLoading] = useState(false)

  // Get Supabase configuration from environment
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  // Lazily create Supabase client to avoid build-time errors
  const getSupabaseClient = () => {
    if (!supabaseUrl || !supabaseAnonKey) {
      throw new Error('Missing Supabase configuration')
    }
    return createBrowserClient(supabaseUrl, supabaseAnonKey)
  }

  const validateEmail = (value: string): string | undefined => {
    if (!value.trim()) {
      return 'Email is required'
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(value)) {
      return 'Please enter a valid email address'
    }
    return undefined
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(undefined)

    const validationError = validateEmail(email)
    if (validationError) {
      setError(validationError)
      return
    }

    setIsLoading(true)
    try {
      const supabase = getSupabaseClient()
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/reset-password`,
      })

      if (resetError) {
        // Don't reveal if email exists or not for security
        if (resetError.message.includes('rate limit')) {
          setError('Too many requests. Please try again later.')
          return
        }
        // Always show success to prevent email enumeration
      }

      setView('success')
    } catch {
      setError('Failed to send reset email. Please try again.')
    } finally {
      setIsLoading(false)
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
        <h1 className="text-heading-lg text-fg">Check your email</h1>
        <p className="text-body-md text-fg-muted mt-2">
          We sent a password reset link to
        </p>
        <p className="text-body-md text-fg font-medium mt-1">{email}</p>

        {/* Instructions */}
        <p className="text-body-sm text-fg-muted mt-4">
          Click the link in the email to reset your password.
          If you don&apos;t see it, check your spam folder.
        </p>

        {/* Actions */}
        <div className="mt-6 space-y-3">
          <Button
            variant="secondary"
            fullWidth
            onClick={() => {
              setView('form')
              setEmail('')
            }}
          >
            Try a different email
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

  // Form view
  return (
    <Card padding="lg" className="animate-fade-up">
      {/* Back link */}
      <Link
        href="/login"
        className="inline-flex items-center gap-1 text-body-sm text-fg-muted hover:text-fg transition-colors mb-6"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to sign in
      </Link>

      {/* Header */}
      <div className="mb-6">
        <h1 className="text-heading-lg text-fg">Forgot password?</h1>
        <p className="text-body-md text-fg-muted mt-1">
          No worries, we&apos;ll send you reset instructions.
        </p>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} noValidate>
        <Input
          type="email"
          label="Email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value)
            if (error) setError(undefined)
          }}
          error={error}
          disabled={isLoading}
          startIcon={<Mail className="h-4 w-4" />}
          autoComplete="email"
          autoFocus
          required
        />

        <Button
          type="submit"
          variant="primary"
          fullWidth
          loading={isLoading}
          loadingText="Sending..."
          className="mt-6"
        >
          Send reset link
        </Button>
      </form>

      {/* Help text */}
      <p className="mt-6 text-center text-body-sm text-fg-muted">
        Remember your password?{' '}
        <Link href="/login" className="text-brand font-medium hover:underline">
          Sign in
        </Link>
      </p>
    </Card>
  )
}
