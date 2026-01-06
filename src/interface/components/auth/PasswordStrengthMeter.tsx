'use client'

/**
 * PasswordStrengthMeter Component
 *
 * Real-time password strength indicator with visual feedback
 * and requirements checklist. Uses institutional color coding.
 */

import { useMemo } from 'react'
import type { PasswordStrengthMeterProps } from './types'
import { cn } from '@/lib/utils'
import {
  calculatePasswordStrength,
  PASSWORD_REQUIREMENT_LABELS,
} from './utils'

/**
 * Check icon for met requirements
 */
function CheckIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      className={cn('h-3.5 w-3.5', className)}
      aria-hidden="true"
    >
      <path
        d="M13.5 4.5L6 12L2.5 8.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/**
 * X icon for unmet requirements
 */
function XIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      className={cn('h-3.5 w-3.5', className)}
      aria-hidden="true"
    >
      <path
        d="M4 4L12 12M12 4L4 12"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function PasswordStrengthMeter({
  password,
  showRequirements = true,
}: PasswordStrengthMeterProps) {
  const strength = useMemo(
    () => calculatePasswordStrength(password),
    [password]
  )

  // Don't show anything if no password
  if (!password) {
    return null
  }

  const strengthColors = {
    0: 'bg-error',
    1: 'bg-warning',
    2: 'bg-yellow-500',
    3: 'bg-success',
    4: 'bg-brand',
  }

  const strengthTextColors = {
    0: 'text-error',
    1: 'text-warning',
    2: 'text-yellow-600',
    3: 'text-success',
    4: 'text-brand',
  }

  return (
    <div className="mt-3 space-y-3 animate-fade-in">
      {/* Strength bar */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-label-xs text-fg-muted">
            Password strength
          </span>
          <span
            className={cn(
              'text-label-xs font-medium',
              strengthTextColors[strength.score]
            )}
          >
            {strength.label}
          </span>
        </div>

        {/* Progress bar */}
        <div className="h-1.5 w-full bg-surface-tertiary rounded-full overflow-hidden">
          <div
            className={cn(
              'h-full rounded-full transition-all duration-300 ease-out',
              strengthColors[strength.score]
            )}
            style={{ width: `${((strength.score + 1) / 5) * 100}%` }}
            role="progressbar"
            aria-valuenow={strength.score}
            aria-valuemin={0}
            aria-valuemax={4}
            aria-label={`Password strength: ${strength.label}`}
          />
        </div>
      </div>

      {/* Requirements list */}
      {showRequirements && (
        <div className="space-y-1">
          {Object.entries(strength.requirements).map(([key, met]) => (
            <div
              key={key}
              className={cn(
                'flex items-center gap-2 text-body-xs',
                'transition-colors duration-150',
                met ? 'text-success' : 'text-fg-muted'
              )}
            >
              {met ? (
                <CheckIcon className="text-success" />
              ) : (
                <XIcon className="text-fg-disabled" />
              )}
              <span>
                {PASSWORD_REQUIREMENT_LABELS[key as keyof typeof PASSWORD_REQUIREMENT_LABELS]}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

PasswordStrengthMeter.displayName = 'PasswordStrengthMeter'

export default PasswordStrengthMeter
