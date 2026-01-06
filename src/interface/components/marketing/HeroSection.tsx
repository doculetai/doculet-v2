/**
 * Hero Section
 *
 * Reusable hero component for marketing pages.
 * Brex-style clean design with large typography and optional email signup.
 */

import { ReactNode } from 'react'
import { LucideIcon } from 'lucide-react'

export interface HeroSectionProps {
  /** Badge text with optional icon */
  badge?: {
    text: string
    icon?: LucideIcon
  }
  /** Main headline */
  title: string | ReactNode
  /** Supporting description text */
  description?: string
  /** Content below description (buttons, forms, etc.) */
  children?: ReactNode
  /** Center or left align content */
  align?: 'center' | 'left'
  /** Maximum width of content */
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl'
  /** Optional right side content (e.g., dashboard preview) */
  rightContent?: ReactNode
  /** Background variant */
  variant?: 'white' | 'light' | 'gradient'
}

const maxWidthStyles = {
  sm: 'max-w-[500px]',
  md: 'max-w-[600px]',
  lg: 'max-w-[800px]',
  xl: 'max-w-[1000px]',
  '2xl': 'max-w-[1200px]',
}

const variantStyles = {
  white: 'bg-white',
  light: 'bg-[var(--marketing-bg-light)]',
  gradient: 'bg-gradient-to-br from-[var(--brand-primary)] to-[var(--brand-primary-active)]',
}

export function HeroSection({
  badge,
  title,
  description,
  children,
  align = 'center',
  maxWidth = 'lg',
  rightContent,
  variant = 'white',
}: HeroSectionProps) {
  const isGradient = variant === 'gradient'
  const textColor = isGradient ? 'text-white' : 'text-[var(--marketing-text-primary)]'
  const descriptionColor = isGradient ? 'text-white/80' : 'text-[var(--marketing-text-muted)]'

  return (
    <section
      className={`py-[72px] lg:py-[96px] relative overflow-hidden ${variantStyles[variant]}`}
    >
      {/* Background gradient shapes for white/light variants */}
      {variant !== 'gradient' && (
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-40 -right-40 w-96 h-96 bg-gradient-to-br from-[var(--brand-primary)]/10 to-[var(--brand-primary)]/5 rounded-full blur-3xl" />
          <div className="absolute top-1/2 -left-40 w-96 h-96 bg-gradient-to-br from-[var(--brand-primary)]/5 to-[var(--brand-primary)]/10 rounded-full blur-3xl" />
        </div>
      )}

      <div className="max-w-[1200px] mx-auto px-6 lg:px-8 relative z-10">
        {rightContent ? (
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            <div className={align === 'center' ? 'text-center lg:text-left' : ''}>
              {badge && (
                <div
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full mb-6 backdrop-blur-sm ${
                    isGradient
                      ? 'bg-white/20 border border-white/20'
                      : 'bg-[var(--brand-primary-subtle)] border border-[var(--brand-primary-subtle)]'
                  }`}
                >
                  {badge.icon && (
                    <badge.icon
                      className={`w-4 h-4 ${isGradient ? 'text-white' : 'text-[var(--brand-primary)]'}`}
                    />
                  )}
                  <span
                    className={`text-sm font-medium ${isGradient ? 'text-white' : 'text-[var(--brand-primary)]'}`}
                  >
                    {badge.text}
                  </span>
                </div>
              )}

              <h1
                className={`text-[42px] sm:text-[56px] lg:text-[72px] font-semibold leading-none tracking-[-0.02em] mb-6 ${textColor}`}
              >
                {title}
              </h1>

              {description && (
                <p
                  className={`text-[18px] lg:text-[20px] leading-[1.2] tracking-[-0.02em] max-w-xl mb-8 ${descriptionColor}`}
                >
                  {description}
                </p>
              )}

              {children && <div>{children}</div>}
            </div>

            <div className="relative hidden lg:block">{rightContent}</div>
          </div>
        ) : (
          <div
            className={`${maxWidthStyles[maxWidth]} ${align === 'center' ? 'mx-auto text-center' : ''}`}
          >
            {badge && (
              <div
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full mb-6 backdrop-blur-sm ${
                  isGradient
                    ? 'bg-white/20 border border-white/20'
                    : 'bg-[var(--brand-primary-subtle)] border border-[var(--brand-primary-subtle)]'
                }`}
              >
                {badge.icon && (
                  <badge.icon
                    className={`w-4 h-4 ${isGradient ? 'text-white' : 'text-[var(--brand-primary)]'}`}
                  />
                )}
                <span
                  className={`text-sm font-medium ${isGradient ? 'text-white' : 'text-[var(--brand-primary)]'}`}
                >
                  {badge.text}
                </span>
              </div>
            )}

            <h1
              className={`text-[42px] sm:text-[56px] lg:text-[72px] font-semibold leading-none tracking-[-0.02em] mb-6 ${textColor}`}
            >
              {title}
            </h1>

            {description && (
              <p
                className={`text-[18px] lg:text-[20px] leading-[1.2] tracking-[-0.02em] mb-8 ${descriptionColor}`}
              >
                {description}
              </p>
            )}

            {children && <div className="mt-8">{children}</div>}
          </div>
        )}
      </div>
    </section>
  )
}

