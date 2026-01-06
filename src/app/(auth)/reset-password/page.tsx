'use client'

/**
 * Reset Password Page
 *
 * New password form - handles Supabase password recovery flow.
 * The page receives auth tokens via URL hash from Supabase redirect.
 */

import { useState, useEffect, Suspense, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Check, AlertCircle, ArrowLeft } from 'lucide-react'
import { createBrowserClient } from '@supabase/ssr'

import { Card } from '@/interface/components/ui/Card'
import { Button } from '@/interface/components/ui/Button'
import {
  PasswordResetForm,
  type PasswordResetFormData,
} from '@/interface/components/auth'

type ViewState = 'loading' | 'form' | 'success' | 'error' | 'expired'

/**
 * Reset password content
 */
function ResetPasswordContent() {
  const router = useRouter()
  const [view, setView] = useState<ViewState>('loading')
  const [errorMessage, setErrorState] = useState<string>('')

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

  // Check for auth session on mount (Supabase sets session from URL hash)
  useEffect(() => {
    const checkSession = async () => {
      const supabase = getSupabaseClient()
      // Supabase automatically handles the URL hash and sets the session
      const { data: { session }, error } = await supabase.auth.getSession()

      if (error) {
        setErrorState(error.message)
        setView('error')
        return
      }

      if (!session) {
        setErrorState('Invalid or expired reset link. Please request a new one.')
        setView('expired')
        return
      }

      // Session exists, show the password reset form
      setView('form')
    }

    // Listen for auth state changes (password recovery event)
    const supabaseForSubscription = getSupabaseClient()
    const { data: { subscription } } = supabaseForSubscription.auth.onAuthStateChange(async (event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setView('form')
      }
    })

    checkSession()

    return () => {
      subscription.unsubscribe()
    }
  }, [getSupabaseClient])

  const handleResetPassword = async (data: PasswordResetFormData) => {
    try {
      const supabase = getSupabaseClient()
      const { error } = await supabase.auth.updateUser({
        password: data.password,
      })

      if (error) {
        if (error.message.includes('expired') || error.message.includes('invalid')) {
          setView('expired')
          return
        }
        setErrorState(error.message)
        setView('error')
        return
      }

      // Sign out after password reset for security
      await supabase.auth.signOut()
      setView('success')
    } catch {
      setErrorState('Failed to reset password. Please try again.')
      setView('error')
    }
  }

  // Loading state
  if (view === 'loading') {
    return (
      <Card padding="lg" className="animate-pulse">
        <div className="h-4 bg-surface-tertiary rounded w-24 mb-6" />
        <div className="h-8 bg-surface-tertiary rounded w-2/3 mb-2" />
        <div className="h-4 bg-surface-tertiary rounded w-full mb-6" />
        <div className="space-y-4">
          <div className="h-16 bg-surface-tertiary rounded" />
          <div className="h-16 bg-surface-tertiary rounded" />
        </div>
        <div className="h-10 bg-surface-tertiary rounded mt-6" />
      </Card>
    )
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
        <h1 className="text-heading-lg text-fg">Password reset</h1>
        <p className="text-body-md text-fg-muted mt-2">
          Your password has been successfully reset.
        </p>

        {/* Action */}
        <Button
          variant="primary"
          fullWidth
          className="mt-6"
          onClick={() => router.push('/login')}
        >
          Sign in with new password
        </Button>
      </Card>
    )
  }

  // Expired token view
  if (view === 'expired') {
    return (
      <Card padding="lg" className="animate-fade-up text-center">
        {/* Warning icon */}
        <div className="flex justify-center mb-4">
          <div className="p-3 rounded-full bg-warning-bg">
            <AlertCircle className="h-8 w-8 text-warning" />
          </div>
        </div>

        {/* Header */}
        <h1 className="text-heading-lg text-fg">Link expired</h1>
        <p className="text-body-md text-fg-muted mt-2">
          This password reset link has expired.
          Please request a new one.
        </p>

        {/* Actions */}
        <div className="mt-6 space-y-3">
          <Button
            variant="primary"
            fullWidth
            onClick={() => router.push('/forgot-password')}
          >
            Request new link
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

  // Error view
  if (view === 'error') {
    return (
      <Card padding="lg" className="animate-fade-up text-center">
        {/* Error icon */}
        <div className="flex justify-center mb-4">
          <div className="p-3 rounded-full bg-error-bg">
            <AlertCircle className="h-8 w-8 text-error" />
          </div>
        </div>

        {/* Header */}
        <h1 className="text-heading-lg text-fg">Something went wrong</h1>
        <p className="text-body-md text-fg-muted mt-2">
          {errorMessage || 'Unable to reset your password. Please try again.'}
        </p>

        {/* Actions */}
        <div className="mt-6 space-y-3">
          <Button
            variant="primary"
            fullWidth
            onClick={() => router.push('/forgot-password')}
          >
            Request new link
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
        <h1 className="text-heading-lg text-fg">Set new password</h1>
        <p className="text-body-md text-fg-muted mt-1">
          Your new password must be different from previously used passwords.
        </p>
      </div>

      {/* Form */}
      <PasswordResetForm onSubmit={handleResetPassword} />
    </Card>
  )
}

/**
 * Reset password page wrapper with Suspense
 */
export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <Card padding="lg" className="animate-pulse">
          <div className="h-4 bg-surface-tertiary rounded w-24 mb-6" />
          <div className="h-8 bg-surface-tertiary rounded w-2/3 mb-2" />
          <div className="h-4 bg-surface-tertiary rounded w-full mb-6" />
          <div className="space-y-4">
            <div className="h-16 bg-surface-tertiary rounded" />
            <div className="h-16 bg-surface-tertiary rounded" />
          </div>
          <div className="h-10 bg-surface-tertiary rounded mt-6" />
        </Card>
      }
    >
      <ResetPasswordContent />
    </Suspense>
  )
}
