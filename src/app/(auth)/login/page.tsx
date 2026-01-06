import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'

import { AuthCard } from '@/interface/components/auth/AuthCard'
import { AuthHeader } from '@/interface/components/auth/AuthHeader'
import { LoginPageClient } from './LoginPageClient'

/**
 * Login Page Metadata
 */
export const metadata: Metadata = {
  title: 'Sign In | Doculet',
  description: 'Sign in to your Doculet account to manage your financial document verifications.',
}

/**
 * Login Page Props
 */
interface LoginPageProps {
  searchParams: Promise<{
    callbackUrl?: string
    error?: string
  }>
}

/**
 * Login Page Content
 *
 * Handles URL params for callback URL and error display
 */
async function LoginContent({ searchParams }: LoginPageProps) {
  const params = await searchParams
  const callbackUrl = params.callbackUrl ?? '/student'
  const error = params.error

  return (
    <AuthCard>
      <AuthHeader
        title="Welcome back"
        subtitle="Sign in to your Doculet account"
      />

      {/* Error message from callback */}
      {error && (
        <div
          className="mb-6 p-3 rounded-lg bg-error-bg border border-[var(--status-error-border)] text-body-sm text-error animate-fade-in"
          role="alert"
          aria-live="polite"
        >
          {decodeErrorState(error)}
        </div>
      )}

      <LoginPageClient redirectTo={callbackUrl} />

      {/* Sign up link */}
      <p className="mt-6 text-center text-body-sm text-fg-muted">
        Don&apos;t have an account?{' '}
        <Link
          href="/signup"
          className="text-brand font-medium hover:text-brand-hover hover:underline transition-colors"
        >
          Sign up
        </Link>
      </p>
    </AuthCard>
  )
}

/**
 * Decode error messages from URL
 */
function decodeErrorState(error: string): string {
  const errorMessages: Record<string, string> = {
    'auth/invalid-credentials': 'Invalid email or password. Please try again.',
    'auth/email-not-verified': 'Please verify your email before signing in.',
    'auth/account-disabled': 'Your account has been disabled. Please contact support.',
    'auth/too-many-requests': 'Too many login attempts. Please try again later.',
    'auth/session-expired': 'Your session has expired. Please sign in again.',
    'auth/access-denied': 'Access denied. Please sign in to continue.',
    'default': 'An error occurred. Please try again.',
  }

  return errorMessages[error] ?? errorMessages['default'] ?? 'An error occurred. Please try again.'
}

/**
 * Login Page Skeleton
 */
function LoginSkeleton() {
  return (
    <AuthCard>
      <div className="animate-pulse">
        {/* Logo placeholder */}
        <div className="flex justify-center mb-6">
          <div className="h-10 w-32 bg-surface-tertiary rounded" />
        </div>
        {/* Title placeholder */}
        <div className="h-8 bg-surface-tertiary rounded w-2/3 mx-auto mb-2" />
        <div className="h-4 bg-surface-tertiary rounded w-1/2 mx-auto mb-8" />
        {/* Google button placeholder */}
        <div className="h-11 bg-surface-tertiary rounded mb-6" />
        {/* Divider placeholder */}
        <div className="h-4 bg-surface-tertiary rounded w-1/3 mx-auto mb-6" />
        {/* Form fields placeholder */}
        <div className="space-y-4">
          <div className="h-16 bg-surface-tertiary rounded" />
          <div className="h-16 bg-surface-tertiary rounded" />
        </div>
        {/* Submit button placeholder */}
        <div className="h-11 bg-surface-tertiary rounded mt-6" />
      </div>
    </AuthCard>
  )
}

/**
 * Login Page
 *
 * Email/password authentication with Google OAuth and magic link options.
 */
export default async function LoginPage(props: LoginPageProps) {
  return (
    <Suspense fallback={<LoginSkeleton />}>
      <LoginContent {...props} />
    </Suspense>
  )
}
