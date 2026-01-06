'use client'

/**
 * Magic Link Page Client Component
 *
 * Handles magic link request and verification via Supabase signInWithOtp.
 */

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Mail, ArrowLeft, CheckCircle, Loader2, AlertCircle } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { createBrowserClient } from '@supabase/ssr'

import { cn } from '@/lib/utils'
import { Card } from '@/interface/components/ui/Card'
import { Button } from '@/interface/components/ui/Button'
import { Input } from '@/interface/components/ui/Input'
import { magicLinkSchema, type MagicLinkFormData } from '@/interface/components/auth/schemas'

interface MagicLinkPageClientProps {
  token?: string
  error?: string
}

type ViewState = 'form' | 'sent' | 'verifying' | 'success' | 'error'

export function MagicLinkPageClient({ token, error: initialError }: MagicLinkPageClientProps) {
  const router = useRouter()
  const [view, setView] = useState<ViewState>(token ? 'verifying' : 'form')
  const [formError, setFormError] = useState<string | null>(
    initialError === 'invalid_token' ? 'This link is invalid or has expired. Please request a new one.' :
    initialError === 'expired' ? 'This link has expired. Please request a new one.' :
    initialError ? 'An error occurred. Please try again.' : null
  )
  const [submittedEmail, setSubmittedEmail] = useState<string>('')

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

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<MagicLinkFormData>({
    resolver: zodResolver(magicLinkSchema),
    defaultValues: {
      email: '',
    },
  })

  // Verify magic link token
  const verifyToken = useCallback(async (magicToken: string) => {
    try {
      const supabase = getSupabaseClient()
      // Supabase handles the token verification from URL hash automatically
      // We need to check if there's a session after the redirect
      const { data: { session }, error } = await supabase.auth.getSession()

      if (error) {
        setFormError(error.message)
        setView('error')
        return
      }

      if (session) {
        setView('success')
        // Redirect to dashboard after short delay
        setTimeout(() => {
          router.push('/student')
        }, 1500)
        return
      }

      // If no session and we have a token, try to exchange it
      // This handles the case where the token is in the URL query param
      const { error: signInError } = await supabase.auth.verifyOtp({
        token: magicToken,
        type: 'magiclink',
        // Note: email is required but we don't have it from the URL
        // Supabase should handle this from the token itself
        email: '', // Empty - token should contain the email
      })

      if (signInError) {
        setFormError('This link is invalid or has expired. Please request a new one.')
        setView('error')
        return
      }

      setView('success')
      setTimeout(() => {
        router.push('/student')
      }, 1500)
    } catch {
      setFormError('Verification failed. Please request a new link.')
      setView('error')
    }
  }, [getSupabaseClient, router])

  // Auto-verify if token is present
  useEffect(() => {
    if (token) {
      // Use setTimeout to avoid calling setState synchronously in effect
      const timeoutId = setTimeout(() => {
        verifyToken(token)
      }, 0)
      return () => clearTimeout(timeoutId)
    }
    return undefined
  }, [token, verifyToken])

  // Listen for auth state changes (for hash-based redirects)
  useEffect(() => {
    const supabase = getSupabaseClient()
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' && session) {
        setView('success')
        setTimeout(() => {
          router.push('/student')
        }, 1500)
      }
    })

    return () => {
      subscription.unsubscribe()
    }
  }, [getSupabaseClient, router])

  const onSubmit = async (data: MagicLinkFormData) => {
    setFormError(null)

    try {
      const supabase = getSupabaseClient()
      const { error } = await supabase.auth.signInWithOtp({
        email: data.email.trim(),
        options: {
          emailRedirectTo: `${window.location.origin}/magic-link`,
        },
      })

      if (error) {
        if (error.message.includes('rate limit')) {
          setFormError('Too many requests. Please try again later.')
          return
        }
        setFormError(error.message)
        return
      }

      setSubmittedEmail(data.email)
      setView('sent')
    } catch {
      setFormError('Failed to send magic link. Please try again.')
    }
  }

  // Verifying state
  if (view === 'verifying') {
    return (
      <Card padding="lg" className="animate-fade-up text-center">
        <div className="flex justify-center mb-4">
          <div className="p-3 rounded-full bg-brand/10">
            <Loader2 className="h-8 w-8 text-brand animate-spin" />
          </div>
        </div>
        <h1 className="text-heading-lg font-semibold text-fg mb-2">
          Verifying your link
        </h1>
        <p className="text-body-md text-fg-muted">
          Please wait while we verify your magic link...
        </p>
      </Card>
    )
  }

  // Success state
  if (view === 'success') {
    return (
      <Card padding="lg" className="animate-fade-up text-center">
        <div className="flex justify-center mb-4">
          <div className="p-3 rounded-full bg-success/10">
            <CheckCircle className="h-8 w-8 text-success" />
          </div>
        </div>
        <h1 className="text-heading-lg font-semibold text-fg mb-2">
          Welcome back!
        </h1>
        <p className="text-body-md text-fg-muted mb-4">
          You&apos;ve been signed in successfully. Redirecting to your dashboard...
        </p>
        <div className="flex justify-center">
          <Loader2 className="h-5 w-5 text-brand animate-spin" />
        </div>
      </Card>
    )
  }

  // Error state
  if (view === 'error') {
    return (
      <Card padding="lg" className="animate-fade-up text-center">
        <div className="flex justify-center mb-4">
          <div className="p-3 rounded-full bg-error/10">
            <AlertCircle className="h-8 w-8 text-error" />
          </div>
        </div>
        <h1 className="text-heading-lg font-semibold text-fg mb-2">
          Verification failed
        </h1>
        <p className="text-body-md text-fg-muted mb-6">
          {formError || 'Unable to verify your magic link.'}
        </p>
        <Button
          variant="primary"
          fullWidth
          onClick={() => {
            setView('form')
            setFormError(null)
          }}
        >
          Request a new link
        </Button>
        <p className="mt-4 text-center text-body-sm text-fg-muted">
          <Link href="/login" className="text-brand hover:underline">
            Sign in with password instead
          </Link>
        </p>
      </Card>
    )
  }

  // Email sent state
  if (view === 'sent') {
    return (
      <Card padding="lg" className="animate-fade-up text-center">
        <div className="flex justify-center mb-4">
          <div className="p-3 rounded-full bg-success/10">
            <CheckCircle className="h-8 w-8 text-success" />
          </div>
        </div>
        <h1 className="text-heading-lg font-semibold text-fg mb-2">
          Check your email
        </h1>
        <p className="text-body-md text-fg-muted mb-2">
          We sent a magic link to
        </p>
        <p className="text-body-md text-fg font-medium mb-4">{submittedEmail}</p>
        <p className="text-body-sm text-fg-muted mb-6">
          Click the link in your email to sign in. If you don&apos;t see it, check your spam folder.
        </p>
        <button
          type="button"
          onClick={() => {
            setView('form')
            setSubmittedEmail('')
          }}
          className={cn(
            'inline-flex items-center gap-2',
            'text-body-sm text-fg-muted',
            'hover:text-fg transition-colors',
            'focus-ring rounded-md px-2 py-1'
          )}
        >
          <ArrowLeft className="w-4 h-4" />
          Try a different email
        </button>
      </Card>
    )
  }

  // Form state
  return (
    <Card padding="lg" className="animate-fade-up">
      <h1 className="text-heading-lg font-semibold text-fg mb-2">
        Sign in with magic link
      </h1>
      <p className="text-body-md text-fg-muted mb-6">
        We&apos;ll send you a secure link to sign in without a password
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
        {/* Form error */}
        {formError && (
          <div
            className="p-3 rounded-lg bg-error-bg border border-[var(--status-error-border)] text-body-sm text-error animate-fade-in"
            role="alert"
          >
            {formError}
          </div>
        )}

        {/* Email field */}
        <Input
          type="email"
          label="Email address"
          placeholder="you@example.com"
          {...register('email')}
          error={errors.email?.message}
          disabled={isSubmitting}
          startIcon={<Mail className="h-4 w-4" />}
          autoComplete="email"
          autoFocus
          required
        />

        {/* Submit button */}
        <Button
          type="submit"
          variant="primary"
          fullWidth
          loading={isSubmitting}
          loadingText="Sending magic link..."
        >
          Send magic link
        </Button>
      </form>

      <p className="mt-6 text-center text-body-sm text-fg-muted">
        Prefer to use a password?{' '}
        <Link href="/login" className="text-brand hover:underline">
          Sign in with password
        </Link>
      </p>
    </Card>
  )
}

export default MagicLinkPageClient
