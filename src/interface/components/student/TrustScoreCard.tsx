'use client'

/**
 * Trust Score Card
 *
 * A distinctive visualization of the student's verification trust score.
 * Features a circular progress indicator with animated segments and
 * a breakdown of contributing factors.
 */

import { useEffect, useState } from 'react'

export interface TrustScoreFactor {
  label: string
  score: number
  maxScore: number
  status: 'verified' | 'pending' | 'missing'
}

export interface TrustScoreCardProps {
  score: number
  maxScore?: number
  factors: TrustScoreFactor[]
  lastUpdated?: Date
  className?: string
  style?: React.CSSProperties
}

export function TrustScoreCard({
  score,
  maxScore = 100,
  factors,
  lastUpdated,
  className = '',
  style,
}: TrustScoreCardProps) {
  const [animatedScore, setAnimatedScore] = useState(0)
  const percentage = (score / maxScore) * 100

  // Animate the score on mount
  useEffect(() => {
    const duration = 1500
    const steps = 60
    const increment = score / steps
    let current = 0

    const timer = setInterval(() => {
      current += increment
      if (current >= score) {
        setAnimatedScore(score)
        clearInterval(timer)
      } else {
        setAnimatedScore(Math.floor(current))
      }
    }, duration / steps)

    return () => clearInterval(timer)
  }, [score])

  const getScoreColor = (pct: number) => {
    if (pct >= 80) return { stroke: 'var(--status-success)', bg: 'var(--status-success-bg)' }
    if (pct >= 60) return { stroke: 'var(--brand-primary)', bg: 'var(--brand-primary-subtle)' }
    if (pct >= 40) return { stroke: 'var(--status-warning)', bg: 'var(--status-warning-bg)' }
    return { stroke: 'var(--status-error)', bg: 'var(--status-error-bg)' }
  }

  const colors = getScoreColor(percentage)
  const circumference = 2 * Math.PI * 45
  const strokeDashoffset = circumference - (percentage / 100) * circumference

  const getStatusIcon = (status: TrustScoreFactor['status']) => {
    switch (status) {
      case 'verified':
        return (
          <svg className="w-4 h-4 text-success" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
          </svg>
        )
      case 'pending':
        return (
          <svg className="w-4 h-4 text-warning" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
          </svg>
        )
      case 'missing':
        return (
          <svg className="w-4 h-4 text-fg-muted" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
          </svg>
        )
    }
  }

  return (
    <div className={`bg-surface rounded-2xl border border-border-light overflow-hidden ${className}`} style={style}>
      {/* Header with gradient */}
      <div
        className="px-6 py-5 relative overflow-hidden"
        style={{ background: `linear-gradient(135deg, ${colors.bg} 0%, var(--surface-default) 100%)` }}
      >
        {/* Decorative pattern */}
        <div
          className="absolute inset-0 opacity-30"
          style={{
            backgroundImage: `radial-gradient(circle at 2px 2px, ${colors.stroke} 1px, transparent 0)`,
            backgroundSize: '24px 24px',
          }}
        />

        <div className="relative flex items-center gap-6">
          {/* Circular Progress */}
          <div className="relative w-28 h-28 flex-shrink-0">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
              {/* Background circle */}
              <circle
                cx="50"
                cy="50"
                r="45"
                fill="none"
                stroke="var(--border-light)"
                strokeWidth="8"
              />
              {/* Progress circle */}
              <circle
                cx="50"
                cy="50"
                r="45"
                fill="none"
                stroke={colors.stroke}
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-1000 ease-out"
                style={{
                  filter: `drop-shadow(0 0 8px ${colors.stroke}40)`,
                }}
              />
            </svg>
            {/* Score text */}
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span
                className="text-3xl font-bold tabular-nums"
                style={{ color: colors.stroke }}
              >
                {animatedScore}
              </span>
              <span className="text-xs text-fg-muted font-medium">/ {maxScore}</span>
            </div>
          </div>

          {/* Score Info */}
          <div className="flex-1">
            <h3 className="text-heading-sm text-fg mb-1">Trust Score</h3>
            <p className="text-body-sm text-fg-muted mb-3">
              {percentage >= 80 && 'Excellent! Your documents are highly trusted.'}
              {percentage >= 60 && percentage < 80 && 'Good progress. Add more verifications to boost your score.'}
              {percentage >= 40 && percentage < 60 && 'Getting there. Complete pending verifications.'}
              {percentage < 40 && 'Upload and verify more documents to build trust.'}
            </p>
            {lastUpdated && (
              <span className="text-label-xs text-fg-muted">
                Updated {formatRelativeTime(lastUpdated)}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Factors Breakdown */}
      <div className="px-6 py-4 border-t border-border-light">
        <h4 className="text-label-sm text-fg-muted mb-3">Score Breakdown</h4>
        <div className="space-y-3">
          {factors.map((factor, index) => (
            <div
              key={factor.label}
              className="flex items-center gap-3 animate-fade-up"
              style={{ animationDelay: `${index * 50}ms` }}
            >
              {getStatusIcon(factor.status)}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-body-sm text-fg truncate">{factor.label}</span>
                  <span className="text-label-sm text-fg-muted ml-2">
                    {factor.score}/{factor.maxScore}
                  </span>
                </div>
                <div className="h-1.5 bg-surface-tertiary rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${(factor.score / factor.maxScore) * 100}%`,
                      backgroundColor: factor.status === 'verified'
                        ? 'var(--status-success)'
                        : factor.status === 'pending'
                        ? 'var(--status-warning)'
                        : 'var(--border-medium)',
                    }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function formatRelativeTime(date: Date): string {
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  if (diffMins < 1) return 'just now'
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 7) return `${diffDays}d ago`
  return date.toLocaleDateString('en-NG', { month: 'short', day: 'numeric' })
}
