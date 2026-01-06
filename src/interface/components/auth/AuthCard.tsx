'use client'

/**
 * AuthCard Component
 *
 * Container wrapper for authentication forms with subtle shadow and
 * institutional styling. Features a refined border and glass-like quality.
 */

import type { AuthCardProps } from './types'
import { cn } from '@/lib/utils'

const maxWidthStyles = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
}

export function AuthCard({
  children,
  className,
  maxWidth = 'md',
}: AuthCardProps) {
  return (
    <div
      className={cn(
        // Base card styles
        'w-full',
        maxWidthStyles[maxWidth],

        // Background and border
        'bg-surface rounded-xl',
        'border border-border-light',

        // Shadow - refined institutional look
        'shadow-lg',

        // Padding
        'p-8 sm:p-10',

        // Animation
        'animate-fade-up',

        className
      )}
    >
      {children}
    </div>
  )
}

AuthCard.displayName = 'AuthCard'

export default AuthCard
