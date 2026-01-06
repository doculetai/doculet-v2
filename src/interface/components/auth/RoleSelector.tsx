'use client'

/**
 * RoleSelector Component
 *
 * Role selection UI for signup flow.
 * Shows role options with descriptions and visual indicators.
 */

import { GraduationCap, Users, Building2, Check } from 'lucide-react'
import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

export type SignupRole = 'student' | 'sponsor' | 'university'

export interface RoleSelectorProps {
  /** Currently selected role */
  value?: SignupRole
  /** Called when role is selected */
  onChange?: (role: SignupRole) => void
  /** Disabled state */
  disabled?: boolean
  /** Error message */
  error?: string
  /** Additional class names */
  className?: string
}

interface RoleOption {
  value: SignupRole
  label: string
  description: string
  icon: ReactNode
}

const ROLE_OPTIONS: RoleOption[] = [
  {
    value: 'student',
    label: 'Student',
    description: 'I need to verify my finances for a US university application',
    icon: <GraduationCap className="h-6 w-6" />,
  },
  {
    value: 'sponsor',
    label: 'Sponsor',
    description: 'I want to provide financial attestation for a student',
    icon: <Users className="h-6 w-6" />,
  },
  {
    value: 'university',
    label: 'University',
    description: 'I want to verify applicant financial documents',
    icon: <Building2 className="h-6 w-6" />,
  },
]

export function RoleSelector({
  value,
  onChange,
  disabled = false,
  error,
  className,
}: RoleSelectorProps) {
  return (
    <fieldset className={className} disabled={disabled}>
      <legend className="sr-only">Select your role</legend>

      <div className="space-y-3" role="radiogroup" aria-label="Account type">
        {ROLE_OPTIONS.map((option) => {
          const isSelected = value === option.value

          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => onChange?.(option.value)}
              disabled={disabled}
              className={cn(
                // Base styles
                'w-full p-4 rounded-lg',
                'text-left',
                'transition-all duration-150 ease-out',
                'outline-none',
                'border-2',

                // Default state
                !isSelected && [
                  'bg-surface border-border-light',
                  'hover:border-border-medium hover:bg-surface-hover',
                ],

                // Selected state
                isSelected && [
                  'bg-[var(--brand-primary-subtle)] border-brand',
                ],

                // Focus state
                'focus-visible:ring-2 focus-visible:ring-brand/20',

                // Disabled state
                'disabled:opacity-50 disabled:cursor-not-allowed'
              )}
            >
              <div className="flex items-start gap-4">
                {/* Icon */}
                <div
                  className={cn(
                    'p-2 rounded-lg transition-colors',
                    isSelected
                      ? 'bg-brand text-white'
                      : 'bg-surface-tertiary text-fg-muted'
                  )}
                >
                  {option.icon}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        'text-label-md font-medium',
                        isSelected ? 'text-brand' : 'text-fg'
                      )}
                    >
                      {option.label}
                    </span>
                    {isSelected && (
                      <Check className="h-4 w-4 text-brand" aria-hidden="true" />
                    )}
                  </div>
                  <p className="text-body-sm text-fg-muted mt-0.5">
                    {option.description}
                  </p>
                </div>
              </div>
            </button>
          )
        })}
      </div>

      {/* Error message */}
      {error && (
        <p className="text-body-xs text-error mt-2 animate-fade-in" role="alert">
          {error}
        </p>
      )}
    </fieldset>
  )
}

export default RoleSelector
