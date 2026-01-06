'use client'

/**
 * MagicLinkButton Component
 *
 * Button for requesting a passwordless magic link login.
 * Shows email input when clicked and handles submission.
 */

import { useState } from 'react'
import { Mail, Sparkles, ArrowLeft, Check } from 'lucide-react'

import { cn } from '@/lib/utils'
import { Button } from '@/interface/components/ui/Button'
import { Input } from '@/interface/components/ui/Input'

export interface MagicLinkButtonProps {
  /** Called when magic link is requested with email */
  onRequestMagicLink?: (email: string) => void | Promise<void>
  /** Default email to prefill */
  defaultEmail?: string
  /** Disabled state */
  disabled?: boolean
  /** Additional class names */
  className?: string
}

type ViewState = 'button' | 'form' | 'success'

export function MagicLinkButton({
  onRequestMagicLink,
  defaultEmail = '',
  disabled = false,
  className,
}: MagicLinkButtonProps) {
  const [view, setView] = useState<ViewState>('button')
  const [email, setEmail] = useState(defaultEmail)
  const [error, setError] = useState<string | undefined>()
  const [isLoading, setIsLoading] = useState(false)

  const validateEmail = (value: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return emailRegex.test(value)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(undefined)

    if (!email.trim()) {
      setError('Email is required')
      return
    }

    if (!validateEmail(email)) {
      setError('Please enter a valid email address')
      return
    }

    if (!onRequestMagicLink) {
      setView('success')
      return
    }

    setIsLoading(true)
    try {
      await onRequestMagicLink(email)
      setView('success')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send magic link')
    } finally {
      setIsLoading(false)
    }
  }

  // Initial button view
  if (view === 'button') {
    return (
      <button
        type="button"
        onClick={() => setView('form')}
        disabled={disabled}
        className={cn(
          'inline-flex items-center justify-center gap-2',
          'w-full h-11 px-4',
          'text-label-md font-medium',
          'rounded-md',
          'transition-all duration-150 ease-out',
          'outline-none',
          'bg-transparent text-fg-muted',
          'border border-border-light',
          'hover:bg-surface-hover hover:text-fg hover:border-border-medium',
          'active:bg-surface-tertiary',
          'focus-visible:ring-2 focus-visible:ring-brand/20 focus-visible:border-brand',
          'disabled:opacity-50 disabled:cursor-not-allowed',
          className
        )}
        aria-label="Sign in with magic link"
      >
        <Sparkles className="h-4 w-4" />
        <span>Sign in with magic link</span>
      </button>
    )
  }

  // Success view
  if (view === 'success') {
    return (
      <div
        className={cn(
          'p-4 rounded-lg',
          'bg-success-bg border border-[var(--status-success-border)]',
          'text-center',
          className
        )}
        role="alert"
      >
        <div className="flex justify-center mb-2">
          <div className="p-2 rounded-full bg-success/10">
            <Check className="h-5 w-5 text-success" />
          </div>
        </div>
        <p className="text-body-md text-[var(--status-success-text)] font-medium">
          Check your email
        </p>
        <p className="text-body-sm text-fg-muted mt-1">
          We sent a login link to{' '}
          <span className="font-medium text-fg">{email}</span>
        </p>
        <button
          type="button"
          onClick={() => {
            setView('button')
            setEmail(defaultEmail)
          }}
          className="mt-3 text-body-sm text-brand hover:underline"
        >
          Use a different email
        </button>
      </div>
    )
  }

  // Form view
  return (
    <form onSubmit={handleSubmit} className={cn('space-y-3', className)}>
      <div className="flex items-center gap-2 mb-2">
        <button
          type="button"
          onClick={() => setView('button')}
          className="p-1 rounded hover:bg-surface-hover transition-colors"
          aria-label="Go back"
        >
          <ArrowLeft className="h-4 w-4 text-fg-muted" />
        </button>
        <span className="text-label-sm text-fg-muted">
          Enter your email for a magic link
        </span>
      </div>

      <Input
        type="email"
        placeholder="you@example.com"
        value={email}
        onChange={(e) => {
          setEmail(e.target.value)
          if (error) setError(undefined)
        }}
        error={error}
        disabled={isLoading}
        startIcon={<Mail className="h-4 w-4" />}
        autoFocus
        autoComplete="email"
        aria-label="Email address"
      />

      <Button
        type="submit"
        variant="secondary"
        fullWidth
        loading={isLoading}
        loadingText="Sending..."
        disabled={disabled}
        startIcon={<Sparkles className="h-4 w-4" />}
      >
        Send magic link
      </Button>
    </form>
  )
}

export default MagicLinkButton
