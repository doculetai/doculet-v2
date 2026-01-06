/**
 * Skeleton Loader Component
 *
 * Branded skeleton loader with shimmer animation using brand colors.
 */

import { cn } from '@/lib/utils'

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * Width of the skeleton (e.g., "100%", "200px", "w-64")
   */
  width?: string | number
  /**
   * Height of the skeleton (e.g., "20px", "h-8")
   */
  height?: string | number
  /**
   * Shape of the skeleton
   */
  variant?: 'rectangular' | 'circular' | 'text'
  /**
   * Number of lines for text variant
   */
  lines?: number
}

export function Skeleton({
  className,
  width,
  height,
  variant = 'rectangular',
  lines = 1,
  style,
  ...props
}: SkeletonProps) {
  const baseStyles: React.CSSProperties = {
    width: width ? (typeof width === 'number' ? `${width}px` : width) : undefined,
    height: height ? (typeof height === 'number' ? `${height}px` : height) : undefined,
    ...style,
  }

  if (variant === 'text' && lines > 1) {
    return (
      <div className={cn('space-y-2', className)} {...props}>
        {Array.from({ length: lines }).map((_, i) => (
          <div
            key={i}
            className={cn(
              'h-4 bg-muted animate-pulse rounded',
              i === lines - 1 && 'w-3/4' // Last line is shorter
            )}
            style={baseStyles}
          />
        ))}
      </div>
    )
  }

  const shapeClasses = {
    rectangular: 'rounded',
    circular: 'rounded-full',
    text: 'rounded',
  }

  return (
    <div
      className={cn(
        'bg-muted animate-pulse',
        shapeClasses[variant],
        className
      )}
      style={baseStyles}
      {...props}
    />
  )
}

