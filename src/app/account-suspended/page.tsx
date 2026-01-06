'use client'

import { useSearchParams } from 'next/navigation'
import { Suspense } from 'react'
import Link from 'next/link'
import { ShieldAlert, Clock, Mail, LogOut, AlertTriangle } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { AuthCard } from '@/interface/components/auth/AuthCard'
import { AuthHeader } from '@/interface/components/auth/AuthHeader'
import { Logo } from '@/interface/components/branding' // Client component for this page

function SuspendedContent() {
  const searchParams = useSearchParams()
  const router = useRouter()

  const reason = searchParams.get('reason') || 'suspended'
  const until = searchParams.get('until')

  const isFraud = reason === 'fraud'
  const isPermanent = !until

  // Format the suspension end date
  const suspensionEndDate = until ? new Date(until) : null
  const formattedDate = suspensionEndDate
    ? suspensionEndDate.toLocaleDateString('en-NG', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : null

  const handleLogout = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-surface px-4 py-12">
      <AuthCard maxWidth="lg">
        {/* Logo */}
        <div className="mb-6 flex justify-center">
          <Logo context="error" location="header" showText />
        </div>

        {/* Icon */}
        <div className="mx-auto w-16 h-16 rounded-full bg-status-error-subtle flex items-center justify-center mb-6">
          {isFraud ? (
            <ShieldAlert className="w-8 h-8 text-status-error" />
          ) : (
            <AlertTriangle className="w-8 h-8 text-status-warning" />
          )}
        </div>

        {/* Title */}
        <AuthHeader
          title={isFraud ? 'Account Flagged for Review' : 'Account Suspended'}
          subtitle={
            isFraud
              ? 'Your account has been flagged due to suspicious activity detected in your document verifications. Our security team is reviewing your account.'
              : isPermanent
                ? 'Your account has been suspended. This may be due to a violation of our terms of service or other policy issues.'
                : 'Your account has been temporarily suspended. Access will be restored automatically after the suspension period ends.'
          }
          showLogo={false}
        />

        {/* Suspension details */}
        {!isPermanent && suspensionEndDate && (
          <div className="bg-status-warning-subtle border border-status-warning rounded-xl p-4 mb-6">
            <div className="flex items-center justify-center gap-2 text-status-warning mb-1">
              <Clock className="w-5 h-5" />
              <span className="font-medium">Suspension ends:</span>
            </div>
            <p className="text-status-warning text-center">{formattedDate}</p>
          </div>
        )}

        {/* What to do next */}
        <div className="bg-surface-tertiary rounded-xl p-4 mb-6 text-left">
          <h2 className="font-medium text-fg mb-3">What you can do:</h2>
          <ul className="space-y-2 text-body-sm text-fg-muted">
            {isFraud ? (
              <>
                <li className="flex items-start gap-2">
                  <span className="text-brand">1.</span>
                  <span>
                    If you believe this is an error, contact our support team with any
                    documentation that may help clarify the situation.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-brand">2.</span>
                  <span>
                    Our team will review your appeal within 3-5 business days.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-brand">3.</span>
                  <span>
                    You will receive an email notification once a decision has been made.
                  </span>
                </li>
              </>
            ) : (
              <>
                <li className="flex items-start gap-2">
                  <span className="text-brand">1.</span>
                  <span>
                    Review our{' '}
                    <Link href="/terms" className="text-brand hover:underline">
                      Terms of Service
                    </Link>{' '}
                    to understand what may have caused this suspension.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-brand">2.</span>
                  <span>
                    If you believe this is an error, contact our support team to appeal.
                  </span>
                </li>
                {!isPermanent && (
                  <li className="flex items-start gap-2">
                    <span className="text-brand">3.</span>
                    <span>
                      Your access will be automatically restored after the suspension period.
                    </span>
                  </li>
                )}
              </>
            )}
          </ul>
        </div>

        {/* Action buttons */}
        <div className="space-y-3">
          <a
            href="mailto:support@doculet.dev?subject=Account%20Appeal"
            className="btn btn-primary w-full flex items-center justify-center gap-2"
          >
            <Mail className="w-4 h-4" />
            Contact Support
          </a>

          <button
            onClick={handleLogout}
            className="btn btn-outline w-full flex items-center justify-center gap-2"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>

        {/* Support info */}
        <p className="mt-6 text-center text-body-xs text-fg-muted">
          Reference your account email when contacting support. Appeals are typically
          reviewed within 3-5 business days.
        </p>
      </AuthCard>
    </div>
  )
}

export default function AccountSuspendedPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-surface">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand" />
        </div>
      }
    >
      <SuspendedContent />
    </Suspense>
  )
}

