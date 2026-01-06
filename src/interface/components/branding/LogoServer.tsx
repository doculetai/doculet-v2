/**
 * Logo Server Component
 *
 * Server-side version of Logo component for use in server components.
 * Falls back to default logo path without fetching from API.
 */

import Link from 'next/link'
import Image from 'next/image'
import type { BrandingContextType } from '@/domain/shared/branding/value-objects/branding-context'
import type { PlacementLocation } from '@/domain/shared/branding/value-objects/placement-rule'
import { LogoVariant } from '@/domain/shared/branding/value-objects/logo-spec'
import { cn } from '@/lib/utils'

interface LogoServerProps {
  context?: BrandingContextType | string
  location?: PlacementLocation
  size?: { width: number; height: number }
  variant?: LogoVariant
  showText?: boolean
  className?: string
  href?: string
}

/**
 * Server component version of Logo
 * Uses default logo path without API call
 */
export function LogoServer({
  context,
  location: _location = 'header',
  size,
  variant,
  showText = true,
  className,
  href = '/',
}: LogoServerProps) {
  // Determine size based on context and location
  let logoSize = size
  let logoVariant = variant

  if (!logoSize) {
    if (context === 'auth' || (typeof context === 'string' && context.includes('auth'))) {
      logoSize = { width: 32, height: 32 }
      logoVariant = LogoVariant.INVERTED
    } else {
      logoSize = { width: 32, height: 32 }
      logoVariant = LogoVariant.DEFAULT
    }
  }

  if (!logoVariant) {
    logoVariant = context === 'auth' || (typeof context === 'string' && context.includes('auth'))
      ? LogoVariant.INVERTED
      : LogoVariant.DEFAULT
  }

  const isInverted = logoVariant === LogoVariant.INVERTED
  const logoSrc = '/logo.svg'

  return (
    <Link
      href={href}
      className={cn('inline-flex items-center gap-3 group transition-opacity hover:opacity-80', className)}
      aria-label="Go to Doculet homepage"
    >
      <Image
        src={logoSrc}
        alt="Doculet"
        width={logoSize.width}
        height={logoSize.height}
        priority
        className={cn(isInverted && 'brightness-0 invert')}
      />
      {showText && (
        <span className={cn('text-heading-sm font-semibold', isInverted && 'text-white')}>
          Doculet
        </span>
      )}
    </Link>
  )
}

