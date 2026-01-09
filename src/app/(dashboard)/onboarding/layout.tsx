'use client'

/**
 * Onboarding Layout
 *
 * Simplified layout for onboarding flow with:
 * - Clean, focused design without sidebar distractions
 * - Progress indicator in header
 * - Skip button for returning users
 */

import { type ReactNode } from 'react'
import Link from 'next/link'
import { LogoServer } from '@/interface/components/branding'

// ============================================================================
// Types
// ============================================================================

interface OnboardingLayoutProps {
  children: ReactNode
}


// ============================================================================
// Onboarding Layout Component
// ============================================================================

export default function OnboardingLayout({ children }: OnboardingLayoutProps) {
  return (
    <div className="min-h-screen bg-surface-cream">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-surface border-b border-border-light">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            {/* Logo */}
            <LogoServer context="onboarding" location="header" showText />

            {/* Help link */}
            <Link
              href="/help"
              className="text-body-sm text-fg-muted hover:text-brand transition-colors flex items-center gap-1.5"
            >
              <HelpIcon className="w-4 h-4" />
              <span>Need help?</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1">
        <div className="max-w-4xl mx-auto px-4 py-8">
          {children}
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-border-light bg-surface">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <p className="text-body-xs text-fg-muted text-center">
            By continuing, you agree to Doculet&apos;s{' '}
            <a href="/terms" className="text-brand hover:underline">
              Terms of Service
            </a>{' '}
            and{' '}
            <a href="/privacy" className="text-brand hover:underline">
              Privacy Policy
            </a>
          </p>
        </div>
      </footer>
    </div>
  )
}

// ============================================================================
// Icons
// ============================================================================

function HelpIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9 5.25h.008v.008H12v-.008z"
      />
    </svg>
  )
}
