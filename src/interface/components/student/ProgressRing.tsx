'use client'

/**
 * Progress Ring
 *
 * A compact circular progress indicator for showing
 * completion status in cards and summaries.
 */

interface ProgressRingProps {
  progress: number
  size?: 'sm' | 'md' | 'lg'
  showLabel?: boolean
  color?: 'brand' | 'success' | 'warning' | 'error'
  className?: string
}

export function ProgressRing({
  progress,
  size = 'md',
  showLabel = true,
  color = 'brand',
  className = '',
}: ProgressRingProps) {
  const clampedProgress = Math.min(100, Math.max(0, progress))

  const sizeConfig = {
    sm: { width: 32, strokeWidth: 3, fontSize: 'text-[10px]' },
    md: { width: 48, strokeWidth: 4, fontSize: 'text-xs' },
    lg: { width: 64, strokeWidth: 5, fontSize: 'text-sm' },
  }

  const colorConfig = {
    brand: 'var(--brand-primary)',
    success: 'var(--status-success)',
    warning: 'var(--status-warning)',
    error: 'var(--status-error)',
  }

  const config = sizeConfig[size]
  const radius = (config.width - config.strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - (clampedProgress / 100) * circumference

  return (
    <div className={`relative inline-flex items-center justify-center ${className}`}>
      <svg
        width={config.width}
        height={config.width}
        className="-rotate-90"
      >
        {/* Background circle */}
        <circle
          cx={config.width / 2}
          cy={config.width / 2}
          r={radius}
          fill="none"
          stroke="var(--border-light)"
          strokeWidth={config.strokeWidth}
        />
        {/* Progress circle */}
        <circle
          cx={config.width / 2}
          cy={config.width / 2}
          r={radius}
          fill="none"
          stroke={colorConfig[color]}
          strokeWidth={config.strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          className="transition-all duration-500 ease-out"
        />
      </svg>
      {showLabel && (
        <span
          className={`absolute font-semibold ${config.fontSize}`}
          style={{ color: colorConfig[color] }}
        >
          {Math.round(clampedProgress)}
        </span>
      )}
    </div>
  )
}
