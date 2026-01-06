'use client'

/**
 * LogoutButton Component
 *
 * Client component that handles user sign out with loading state.
 * Calls the signOut server action and shows a spinner while signing out.
 */

import { useState, useTransition } from 'react'
import { LogOut, Loader2 } from 'lucide-react'
import { signOut } from '@/lib/auth/actions'
import { cn } from '@/lib/utils'
import { Button } from '@/interface/components/ui/Button'

export interface LogoutButtonProps {
  /** Visual variant of the button */
  variant?: 'default' | 'ghost' | 'menu-item' | 'sidebar'
  /** Button size */
  size?: 'sm' | 'md' | 'lg'
  /** Show icon with text */
  showIcon?: boolean
  /** Show text label */
  showLabel?: boolean
  /** Custom class name */
  className?: string
  /** Called before sign out starts */
  onSignOutStart?: () => void
}

export function LogoutButton({
  variant = 'default',
  size = 'md',
  showIcon = true,
  showLabel = true,
  className,
  onSignOutStart,
}: LogoutButtonProps) {
  const [isPending, startTransition] = useTransition()
  const [isLoading, setIsLoading] = useState(false)

  const handleSignOut = () => {
    onSignOutStart?.()
    setIsLoading(true)
    startTransition(async () => {
      await signOut()
    })
  }

  const loading = isPending || isLoading

  // Size classes
  const sizeClasses = {
    sm: 'text-body-sm px-2 py-1',
    md: 'text-body-sm px-3 py-2',
    lg: 'text-body-md px-4 py-2.5',
  }

  const iconSizes = {
    sm: 'h-3.5 w-3.5',
    md: 'h-4 w-4',
    lg: 'h-5 w-5',
  }

  // Variant-specific rendering
  if (variant === 'menu-item') {
    return (
      <button
        type="button"
        onClick={handleSignOut}
        disabled={loading}
        className={cn(
          'w-full flex items-center gap-2',
          'px-3 py-2 rounded-md',
          'text-body-sm text-fg-muted',
          'hover:bg-surface-hover hover:text-error',
          'transition-colors duration-150',
          'disabled:opacity-50 disabled:cursor-not-allowed',
          className
        )}
      >
        {loading ? (
          <Loader2 className={cn(iconSizes[size], 'animate-spin')} />
        ) : (
          showIcon && <LogOut className={iconSizes[size]} />
        )}
        {showLabel && <span>{loading ? 'Signing out...' : 'Sign out'}</span>}
      </button>
    )
  }

  if (variant === 'sidebar') {
    return (
      <button
        type="button"
        onClick={handleSignOut}
        disabled={loading}
        className={cn(
          'w-full flex items-center gap-3',
          'px-3 py-2.5 rounded-lg',
          'text-body-sm font-medium text-fg-muted',
          'hover:bg-error/10 hover:text-error',
          'border border-transparent hover:border-error/20',
          'transition-all duration-150',
          'disabled:opacity-50 disabled:cursor-not-allowed',
          className
        )}
      >
        {loading ? (
          <Loader2 className={cn(iconSizes[size], 'animate-spin')} />
        ) : (
          showIcon && <LogOut className={iconSizes[size]} />
        )}
        {showLabel && <span>{loading ? 'Signing out...' : 'Sign out'}</span>}
      </button>
    )
  }

  if (variant === 'ghost') {
    return (
      <button
        type="button"
        onClick={handleSignOut}
        disabled={loading}
        className={cn(
          'inline-flex items-center justify-center gap-2',
          sizeClasses[size],
          'rounded-md',
          'text-fg-muted hover:text-error',
          'hover:bg-error/10',
          'transition-colors duration-150',
          'disabled:opacity-50 disabled:cursor-not-allowed',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-error/20',
          className
        )}
      >
        {loading ? (
          <Loader2 className={cn(iconSizes[size], 'animate-spin')} />
        ) : (
          showIcon && <LogOut className={iconSizes[size]} />
        )}
        {showLabel && <span>{loading ? 'Signing out...' : 'Sign out'}</span>}
      </button>
    )
  }

  // Default variant uses Button component
  return (
    <Button
      type="button"
      variant="secondary"
      size={size}
      onClick={handleSignOut}
      disabled={loading}
      className={cn('gap-2', className)}
    >
      {loading ? (
        <Loader2 className={cn(iconSizes[size], 'animate-spin')} />
      ) : (
        showIcon && <LogOut className={iconSizes[size]} />
      )}
      {showLabel && <span>{loading ? 'Signing out...' : 'Sign out'}</span>}
    </Button>
  )
}

LogoutButton.displayName = 'LogoutButton'

export default LogoutButton
