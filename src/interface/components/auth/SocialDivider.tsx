'use client'

/**
 * SocialDivider Component
 *
 * A divider with centered text, typically "or continue with".
 * Used to separate primary auth form from social login options.
 */

import type { SocialDividerProps } from './types'
import { cn } from '@/lib/utils'

export function SocialDivider({
  text = 'or continue with',
}: SocialDividerProps) {
  return (
    <div className="relative my-6">
      {/* Line */}
      <div
        className="absolute inset-0 flex items-center"
        aria-hidden="true"
      >
        <div className="w-full border-t border-border-light" />
      </div>

      {/* Text */}
      <div className="relative flex justify-center">
        <span
          className={cn(
            'px-4 text-body-sm text-fg-muted',
            'bg-surface'
          )}
        >
          {text}
        </span>
      </div>
    </div>
  )
}

SocialDivider.displayName = 'SocialDivider'

export default SocialDivider
