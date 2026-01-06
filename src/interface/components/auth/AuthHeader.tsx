'use client'

/**
 * AuthHeader Component
 *
 * Logo and title component for authentication pages.
 * Features refined typography with a institutional feel.
 */

import type { AuthHeaderProps } from './types'
import { Logo } from '@/interface/components/branding'
import { cn } from '@/lib/utils'

export function AuthHeader({
  title,
  subtitle,
  showLogo = true,
}: AuthHeaderProps) {
  return (
    <div className="text-center mb-8">
      {showLogo && (
        <div className="flex justify-center mb-6">
          <Logo
            context="auth"
            location="header"
            size={{ width: 32, height: 32 }}
            showText={true}
          />
        </div>
      )}

      <h1
        className={cn(
          'text-heading-lg font-semibold text-fg',
          'tracking-tight'
        )}
      >
        {title}
      </h1>

      {subtitle && (
        <p className="mt-2 text-body-md text-fg-muted">
          {subtitle}
        </p>
      )}
    </div>
  )
}

AuthHeader.displayName = 'AuthHeader'

export default AuthHeader
