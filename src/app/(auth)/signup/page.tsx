import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'

import { AuthCard } from '@/interface/components/auth/AuthCard'
import { AuthHeader } from '@/interface/components/auth/AuthHeader'
import { SignupForm } from '@/interface/components/auth/SignupForm'

/**
 * Signup Page Metadata
 */
export const metadata: Metadata = {
  title: 'Create Account | Doculet',
  description: 'Create your Doculet account to verify financial documents for university applications.',
}

/**
 * Signup Page Props
 */
interface SignupPageProps {
  searchParams: Promise<{
    role?: 'student' | 'sponsor' | 'university'
    invite?: string
    callbackUrl?: string
  }>
}

/**
 * Signup Page Content
 *
 * Handles URL params for role preselection and invite tokens
 */
async function SignupContent({ searchParams }: SignupPageProps) {
  const params = await searchParams
  const defaultRole = params.role
  const inviteToken = params.invite
  const redirectTo = params.callbackUrl ?? '/dashboard'

  return (
    <AuthCard maxWidth="lg">
      <AuthHeader
        title="Create your account"
        subtitle="Join Doculet to verify your financial documents"
      />

      <SignupForm
        defaultRole={defaultRole}
        inviteToken={inviteToken}
        redirectTo={redirectTo}
      />

      {/* Sign in link */}
      <p className="mt-6 text-center text-body-sm text-fg-muted">
        Already have an account?{' '}
        <Link
          href="/login"
          className="text-brand font-medium hover:text-brand-hover hover:underline transition-colors"
        >
          Sign in
        </Link>
      </p>
    </AuthCard>
  )
}

/**
 * Signup Page Skeleton
 */
function SignupSkeleton() {
  return (
    <AuthCard maxWidth="lg">
      <div className="animate-pulse">
        {/* Logo placeholder */}
        <div className="flex justify-center mb-6">
          <div className="h-10 w-32 bg-surface-tertiary rounded" />
        </div>
        {/* Title placeholder */}
        <div className="h-8 bg-surface-tertiary rounded w-2/3 mx-auto mb-2" />
        <div className="h-4 bg-surface-tertiary rounded w-3/4 mx-auto mb-8" />
        {/* Google button placeholder */}
        <div className="h-11 bg-surface-tertiary rounded mb-6" />
        {/* Divider placeholder */}
        <div className="h-4 bg-surface-tertiary rounded w-1/3 mx-auto mb-6" />
        {/* Role tabs placeholder */}
        <div className="h-14 bg-surface-tertiary rounded mb-4" />
        {/* Name fields placeholder */}
        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="h-16 bg-surface-tertiary rounded" />
          <div className="h-16 bg-surface-tertiary rounded" />
        </div>
        {/* Form fields placeholder */}
        <div className="space-y-4">
          <div className="h-16 bg-surface-tertiary rounded" />
          <div className="h-16 bg-surface-tertiary rounded" />
          <div className="h-16 bg-surface-tertiary rounded" />
        </div>
        {/* Checkbox placeholder */}
        <div className="h-6 bg-surface-tertiary rounded w-3/4 mt-4" />
        {/* Submit button placeholder */}
        <div className="h-11 bg-surface-tertiary rounded mt-6" />
      </div>
    </AuthCard>
  )
}

/**
 * Signup Page
 *
 * User registration with role selection, email/password, and terms acceptance.
 */
export default async function SignupPage(props: SignupPageProps) {
  return (
    <Suspense fallback={<SignupSkeleton />}>
      <SignupContent {...props} />
    </Suspense>
  )
}
