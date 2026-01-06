'use client'

/**
 * UptimeChart Component
 *
 * 90-day uptime visualization with daily bars.
 * Shows green/yellow/red bars for each day based on uptime percentage.
 * Includes tooltip with percentage and overall uptime display.
 */

import { useState, useMemo } from 'react'
import { cn } from '@/lib/utils'

interface UptimeDay {
  date: string
  uptimePercentage: number
  totalChecks: number
  successfulChecks: number
}

interface UptimeChartProps {
  serviceName: string
  displayName: string
  history: UptimeDay[]
  overallUptime: number
  days?: number
  className?: string
}

/**
 * Get color class based on uptime percentage
 */
function getUptimeColor(percentage: number): string {
  if (percentage >= 99) return 'bg-emerald-500'
  if (percentage >= 95) return 'bg-yellow-500'
  if (percentage >= 90) return 'bg-orange-500'
  return 'bg-red-500'
}

/**
 * Get status label based on uptime percentage
 */
function getUptimeLabel(percentage: number): string {
  if (percentage >= 99) return 'Operational'
  if (percentage >= 95) return 'Degraded'
  if (percentage >= 90) return 'Partial Outage'
  return 'Major Outage'
}

/**
 * Format date for display
 */
function formatDate(dateString: string): string {
  const date = new Date(dateString)
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function UptimeChart({
  displayName,
  history,
  overallUptime,
  days = 90,
  className,
}: UptimeChartProps) {
  const [hoveredDay, setHoveredDay] = useState<UptimeDay | null>(null)
  const [tooltipPosition, setTooltipPosition] = useState({ x: 0, y: 0 })

  // Fill in missing days with 100% uptime (no data = assumed operational)
  const filledHistory = useMemo(() => {
    const historyMap = new Map(history.map((h) => [h.date, h]))
    const filled: UptimeDay[] = []

    for (let i = days - 1; i >= 0; i--) {
      const date = new Date()
      date.setDate(date.getDate() - i)
      const dateString = date.toISOString().split('T')[0]

      filled.push(
        historyMap.get(dateString) || {
          date: dateString,
          uptimePercentage: 100,
          totalChecks: 0,
          successfulChecks: 0,
        }
      )
    }

    return filled
  }, [history, days])

  const handleMouseEnter = (day: UptimeDay, event: React.MouseEvent) => {
    setHoveredDay(day)
    const rect = (event.target as HTMLElement).getBoundingClientRect()
    setTooltipPosition({
      x: rect.left + rect.width / 2,
      y: rect.top,
    })
  }

  const handleMouseLeave = () => {
    setHoveredDay(null)
  }

  return (
    <div className={cn('relative', className)}>
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <span
          className="text-sm font-medium"
          style={{ color: 'var(--marketing-text-primary)' }}
        >
          {displayName}
        </span>
        <span
          className="text-sm"
          style={{ color: 'var(--marketing-text-muted)' }}
        >
          {overallUptime.toFixed(2)}% uptime
        </span>
      </div>

      {/* Chart */}
      <div className="flex gap-[2px]">
        {filledHistory.map((day, index) => (
          <div
            key={day.date}
            className={cn(
              'flex-1 h-8 rounded-sm cursor-pointer transition-all duration-150',
              getUptimeColor(day.uptimePercentage),
              hoveredDay?.date === day.date && 'ring-2 ring-offset-1 ring-gray-400'
            )}
            style={{
              opacity: day.totalChecks === 0 ? 0.3 : 1,
              minWidth: index < filledHistory.length - 30 ? '2px' : '4px',
            }}
            onMouseEnter={(e) => handleMouseEnter(day, e)}
            onMouseLeave={handleMouseLeave}
            role="img"
            aria-label={`${formatDate(day.date)}: ${day.uptimePercentage.toFixed(2)}% uptime`}
          />
        ))}
      </div>

      {/* Date labels */}
      <div className="flex justify-between mt-2">
        <span className="text-xs" style={{ color: 'var(--marketing-text-muted)' }}>
          {days} days ago
        </span>
        <span className="text-xs" style={{ color: 'var(--marketing-text-muted)' }}>
          Today
        </span>
      </div>

      {/* Tooltip */}
      {hoveredDay && (
        <div
          className="fixed z-50 px-3 py-2 text-xs rounded-lg shadow-lg pointer-events-none"
          style={{
            left: tooltipPosition.x,
            top: tooltipPosition.y - 60,
            transform: 'translateX(-50%)',
            backgroundColor: 'var(--marketing-text-primary)',
            color: 'white',
          }}
        >
          <div className="font-medium">{formatDate(hoveredDay.date)}</div>
          <div className="mt-1">
            <span
              className={cn(
                'inline-block w-2 h-2 rounded-full mr-1.5',
                getUptimeColor(hoveredDay.uptimePercentage)
              )}
            />
            {hoveredDay.uptimePercentage.toFixed(2)}% - {getUptimeLabel(hoveredDay.uptimePercentage)}
          </div>
          {hoveredDay.totalChecks > 0 && (
            <div className="text-gray-300 mt-0.5">
              {hoveredDay.successfulChecks}/{hoveredDay.totalChecks} checks passed
            </div>
          )}
        </div>
      )}
    </div>
  )
}

/**
 * Skeleton loader for UptimeChart
 */
export function UptimeChartSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn('animate-pulse', className)}>
      <div className="flex items-center justify-between mb-3">
        <div className="h-4 w-32 bg-gray-200 rounded" />
        <div className="h-4 w-24 bg-gray-200 rounded" />
      </div>
      <div className="flex gap-[2px]">
        {Array.from({ length: 90 }).map((_, i) => (
          <div key={i} className="flex-1 h-8 bg-gray-200 rounded-sm" style={{ minWidth: '2px' }} />
        ))}
      </div>
      <div className="flex justify-between mt-2">
        <div className="h-3 w-16 bg-gray-200 rounded" />
        <div className="h-3 w-12 bg-gray-200 rounded" />
      </div>
    </div>
  )
}

export default UptimeChart
