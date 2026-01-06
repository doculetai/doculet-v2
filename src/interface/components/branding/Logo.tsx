'use client'

/**
 * Logo Component
 *
 * Displays logo based on context and location with automatic sizing and variant selection.
 * Uses default logo for consistent hydration, then optionally fetches custom branding.
 */

import { useState, useEffect } from 'react'
import { usePathname } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import type { BrandingContextType } from '@/domain/shared/branding/value-objects/branding-context'
import type { PlacementLocation } from '@/domain/shared/branding/value-objects/placement-rule'
import { LogoVariant } from '@/domain/shared/branding/value-objects/logo-spec'
import { cn } from '@/lib/utils'

interface LogoProps {
  context?: BrandingContextType | string
  location?: PlacementLocation
  size?: { width: number; height: number }
  variant?: LogoVariant
  showText?: boolean
  className?: string
  href?: string
}

interface LogoConfig {
  path?: string
  altText?: string
  width?: number
  height?: number
  variant?: LogoVariant
}

export function Logo({
  context = 'marketing',
  location = 'header',
  size = { width: 32, height: 32 },
  variant,
  showText = true,
  className,
  href = '/',
}: LogoProps) {
  const pathname = usePathname()
  const [logoConfig, setLogoConfig] = useState<LogoConfig | null>(null)
  const [hasMounted, setHasMounted] = useState(false)

  // Mark as mounted to enable client-side fetching
  useEffect(() => {
    setHasMounted(true)
  }, [])

  // Fetch logo config after mount (client-side only)
  useEffect(() => {
    if (!hasMounted) return

    const fetchLogo = async () => {
      try {
        const params = new URLSearchParams()
        params.set('context', String(context))
        params.set('location', location)
        if (pathname) params.set('route', pathname)

        const response = await fetch(`/api/v2/branding/logo?${params.toString()}`)
        if (response.ok) {
          const data = await response.json()
          if (data.data) {
            setLogoConfig(data.data)
          }
        }
      } catch {
        // Silently fail - use default logo
      }
    }

    fetchLogo()
  }, [hasMounted, context, location, pathname])

  // Use provided values or fallbacks (consistent between server and client)
  const logoSize = size
  const logoVariant = variant ?? logoConfig?.variant ?? LogoVariant.DEFAULT
  const isInverted = logoVariant === LogoVariant.INVERTED
  const logoSrc = logoConfig?.path ?? '/logo.svg'
  const altText = logoConfig?.altText ?? 'Doculet'

  return (
    <Link
      href={href}
      className={cn('inline-flex items-center gap-3 group transition-opacity hover:opacity-80', className)}
      aria-label="Go to Doculet homepage"
    >
      <Image
        src={logoSrc}
        alt={altText}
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

