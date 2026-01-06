import type { ReactNode } from 'react'
import { LogoServer } from '@/interface/components/branding'

/**
 * Auth Layout
 *
 * Split-screen design for authentication pages:
 * - Left side: Form content (children)
 * - Right side: Brand gradient with headline (hidden on mobile)
 *
 * Note: Auth redirects are handled by middleware to avoid race conditions.
 * The login page client component handles post-login redirection.
 */
export default async function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* Left - Form Content */}
      <div className="flex flex-col justify-center px-4 py-12 sm:px-6 lg:px-20 bg-surface">
        {/* Logo - Mobile only shows here, desktop shows in brand side */}
        <div className="lg:hidden mb-8">
          <LogoServer context="auth" location="header" showText />
        </div>

        {/* Form Container */}
        <div className="mx-auto w-full max-w-md">
          {children}
        </div>

        {/* Footer - Mobile only */}
        <footer className="lg:hidden mt-auto pt-8 text-center">
          <p className="text-body-sm text-fg-muted">
            &copy; {new Date().getFullYear()} Doculet. All rights reserved.
          </p>
        </footer>
      </div>

      {/* Right - Branding (hidden on mobile) */}
      <div className="hidden lg:flex flex-col bg-gradient-to-br from-brand via-brand-hover to-brand-dark relative overflow-hidden">
        {/* Background pattern */}
        <div className="absolute inset-0 opacity-10" aria-hidden="true">
          <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern id="auth-pattern" x="0" y="0" width="40" height="40" patternUnits="userSpaceOnUse">
                <circle cx="20" cy="20" r="1.5" fill="currentColor" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#auth-pattern)" />
          </svg>
        </div>

        {/* Content */}
        <div className="relative z-10 flex flex-col justify-between h-full p-12">
          {/* Logo */}
          <div>
            <LogoServer context="auth" location="header" showText className="text-white" />
          </div>

          {/* Headline */}
          <div className="space-y-6">
            <h2 className="text-display-sm text-white font-semibold leading-tight">
              Verify your financial
              <br />
              documents with confidence
            </h2>
            <p className="text-body-lg text-white/80 max-w-md">
              Trusted by students and universities worldwide for secure,
              AI-powered document verification.
            </p>

            {/* Trust indicators */}
            <div className="flex items-center gap-6 pt-4">
              <div className="text-center">
                <div className="text-heading-lg text-white font-bold">50k+</div>
                <div className="text-body-sm text-white/70">Documents Verified</div>
              </div>
              <div className="w-px h-12 bg-white/20" aria-hidden="true" />
              <div className="text-center">
                <div className="text-heading-lg text-white font-bold">500+</div>
                <div className="text-body-sm text-white/70">Universities</div>
              </div>
              <div className="w-px h-12 bg-white/20" aria-hidden="true" />
              <div className="text-center">
                <div className="text-heading-lg text-white font-bold">99.9%</div>
                <div className="text-body-sm text-white/70">Accuracy</div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="text-body-sm text-white/60">
            &copy; {new Date().getFullYear()} Doculet. All rights reserved.
          </div>
        </div>

        {/* Decorative shapes */}
        <div
          className="absolute -bottom-32 -right-32 w-96 h-96 rounded-full bg-white/5"
          aria-hidden="true"
        />
        <div
          className="absolute -top-16 -right-16 w-64 h-64 rounded-full bg-white/5"
          aria-hidden="true"
        />
      </div>
    </div>
  )
}
