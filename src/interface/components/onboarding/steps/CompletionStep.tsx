'use client'

/**
 * CompletionStep Component
 *
 * Success screen with celebration UI:
 * - Confetti animation
 * - Summary of completed steps
 * - CTA button to go to dashboard
 */

import { useEffect, useState, useMemo } from 'react'
import Link from 'next/link'
import { Button } from '@/interface/components/ui/Button'
import { Card, CardContent } from '@/interface/components/ui/Card'
import { cn } from '@/lib/utils'
import type { StepConfig, OnboardingStepId, UserRole } from '../OnboardingProvider'

// ============================================================================
// Types
// ============================================================================

export interface CompletionStepProps {
  /** User's role */
  userRole: UserRole
  /** User's display name for personalization */
  userName?: string
  /** List of completed step IDs */
  completedSteps: OnboardingStepId[]
  /** All steps configuration */
  steps: StepConfig[]
  /** Called when user clicks to go to dashboard */
  onGoToDashboard?: () => void
}

// ============================================================================
// Confetti Component
// ============================================================================

interface ConfettiPiece {
  id: number
  x: number
  delay: number
  duration: number
  color: string
  size: number
  isRound: boolean
}

const CONFETTI_COLORS = [
  '#10B981', // success/green
  '#3B82F6', // blue
  '#F59E0B', // amber
  '#EC4899', // pink
  '#8B5CF6', // purple
  '#06B6D4', // cyan
]

function generateConfettiPieces(): ConfettiPiece[] {
  return Array.from({ length: 50 }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    delay: Math.random() * 0.5,
    duration: 2 + Math.random() * 2,
    color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)] ?? '#10B981',
    size: 6 + Math.random() * 8,
    isRound: Math.random() > 0.5,
  }))
}

function Confetti() {
  // Use lazy initialization to generate pieces on mount
  const [pieces, setPieces] = useState<ConfettiPiece[]>(generateConfettiPieces)

  useEffect(() => {
    // Clean up after animation
    const timer = setTimeout(() => setPieces([]), 4000)
    return () => clearTimeout(timer)
  }, [])

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-50">
      {pieces.map((piece) => (
        <div
          key={piece.id}
          className="absolute animate-confetti-fall"
          style={{
            left: `${piece.x}%`,
            animationDelay: `${piece.delay}s`,
            animationDuration: `${piece.duration}s`,
          }}
        >
          <div
            className="animate-confetti-spin"
            style={{
              width: piece.size,
              height: piece.size,
              backgroundColor: piece.color,
              borderRadius: piece.isRound ? '50%' : '0',
            }}
          />
        </div>
      ))}
    </div>
  )
}

// ============================================================================
// Role-specific content
// ============================================================================

const ROLE_CONTENT: Record<
  UserRole,
  {
    title: string
    subtitle: string
    features: Array<{ icon: string; title: string; description: string }>
  }
> = {
  student: {
    title: 'Welcome to Doculet!',
    subtitle: 'Your document verification journey starts now.',
    features: [
      {
        icon: 'document',
        title: 'Upload Documents',
        description: 'Securely store your academic and financial documents',
      },
      {
        icon: 'verify',
        title: 'Get Verified',
        description: 'Blockchain-backed verification for authenticity',
      },
      {
        icon: 'share',
        title: 'Share Securely',
        description: 'Control who sees your documents with secure links',
      },
    ],
  },
  sponsor: {
    title: 'Welcome to Doculet!',
    subtitle: 'Start verifying student documents today.',
    features: [
      {
        icon: 'verify',
        title: 'Verify Documents',
        description: 'Instantly verify student documents with confidence',
      },
      {
        icon: 'team',
        title: 'Manage Students',
        description: 'Track and manage your sponsored students',
      },
      {
        icon: 'report',
        title: 'Generate Reports',
        description: 'Create verification reports for compliance',
      },
    ],
  },
  university: {
    title: 'Welcome to Doculet!',
    subtitle: 'Issue verified documents with blockchain authenticity.',
    features: [
      {
        icon: 'issue',
        title: 'Issue Documents',
        description: 'Issue blockchain-verified academic credentials',
      },
      {
        icon: 'verify',
        title: 'Verify Requests',
        description: 'Handle verification requests from employers',
      },
      {
        icon: 'analytics',
        title: 'View Analytics',
        description: 'Track document issuance and verification stats',
      },
    ],
  },
}

// ============================================================================
// CompletionStep Component
// ============================================================================

export function CompletionStep({
  userRole,
  userName,
  completedSteps,
  steps,
  onGoToDashboard,
}: CompletionStepProps) {
  const [showConfetti, setShowConfetti] = useState(true)

  const content = ROLE_CONTENT[userRole]

  // Calculate completion stats
  const completionStats = useMemo(() => {
    const totalSteps = steps.filter((s) => s.id !== 'complete').length
    const completed = completedSteps.filter((id) => id !== 'complete').length
    return {
      completed,
      total: totalSteps,
      percentage: Math.round((completed / totalSteps) * 100),
    }
  }, [steps, completedSteps])

  // Hide confetti after animation
  useEffect(() => {
    const timer = setTimeout(() => setShowConfetti(false), 4000)
    return () => clearTimeout(timer)
  }, [])

  // Get display name
  const displayName = userName?.split(' ')[0] || 'there'

  return (
    <>
      {showConfetti && <Confetti />}

      <Card padding="lg" className="max-w-2xl mx-auto text-center">
        <CardContent>
          {/* Success animation */}
          <div className="relative mb-6">
            <div className="w-24 h-24 mx-auto rounded-full bg-success/10 flex items-center justify-center animate-scale-in">
              <div className="w-20 h-20 rounded-full bg-success/20 flex items-center justify-center">
                <SuccessIcon className="w-12 h-12 text-success animate-check-draw" />
              </div>
            </div>
            {/* Pulse rings */}
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-24 h-24 rounded-full bg-success/10 animate-ping" />
            </div>
          </div>

          {/* Header */}
          <h1 className="text-heading-xl text-fg mb-2">
            {userName ? `Hey ${displayName}, ${content.title.toLowerCase().replace('welcome ', '')}` : content.title}
          </h1>
          <p className="text-body-lg text-fg-muted mb-8">{content.subtitle}</p>

          {/* Completion badge */}
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-success/10 border border-success/20 rounded-full mb-8">
            <CheckCircleIcon className="w-5 h-5 text-success" />
            <span className="text-label-md text-fg">
              {completionStats.completed} of {completionStats.total} steps completed
            </span>
          </div>

          {/* Feature highlights */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
            {content.features.map((feature, index) => (
              <div
                key={index}
                className={cn(
                  'p-4 rounded-xl bg-surface-secondary',
                  'transform transition-all duration-300',
                  'hover:bg-surface-tertiary hover:-translate-y-1'
                )}
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <div className="w-10 h-10 mx-auto mb-3 rounded-lg bg-brand-primary-subtle flex items-center justify-center">
                  <FeatureIcon type={feature.icon} className="w-5 h-5 text-brand" />
                </div>
                <p className="text-label-md text-fg mb-1">{feature.title}</p>
                <p className="text-body-xs text-fg-muted">{feature.description}</p>
              </div>
            ))}
          </div>

          {/* CTA */}
          <Button
            variant="primary"
            size="lg"
            onClick={onGoToDashboard}
            className="min-w-[200px]"
          >
            Go to Dashboard
            <ArrowRightIcon className="w-5 h-5 ml-2" />
          </Button>

          {/* Help text */}
          <p className="text-body-sm text-fg-muted mt-6">
            Need help getting started?{' '}
            <Link href="/help" className="text-brand hover:underline">
              Check our guides
            </Link>
          </p>
        </CardContent>
      </Card>

      {/* CSS for custom animations */}
      <style jsx global>{`
        @keyframes confetti-fall {
          0% {
            transform: translateY(-100vh) rotate(0deg);
            opacity: 1;
          }
          100% {
            transform: translateY(100vh) rotate(720deg);
            opacity: 0;
          }
        }

        @keyframes confetti-spin {
          0% {
            transform: rotateX(0deg) rotateY(0deg);
          }
          100% {
            transform: rotateX(360deg) rotateY(360deg);
          }
        }

        @keyframes scale-in {
          0% {
            transform: scale(0);
            opacity: 0;
          }
          50% {
            transform: scale(1.1);
          }
          100% {
            transform: scale(1);
            opacity: 1;
          }
        }

        @keyframes check-draw {
          0% {
            stroke-dashoffset: 100;
          }
          100% {
            stroke-dashoffset: 0;
          }
        }

        .animate-confetti-fall {
          animation: confetti-fall linear forwards;
        }

        .animate-confetti-spin {
          animation: confetti-spin 1s linear infinite;
        }

        .animate-scale-in {
          animation: scale-in 0.5s ease-out forwards;
        }

        .animate-check-draw path {
          stroke-dasharray: 100;
          animation: check-draw 0.5s ease-out 0.3s forwards;
        }
      `}</style>
    </>
  )
}

// ============================================================================
// Icons
// ============================================================================

function SuccessIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={2}
      stroke="currentColor"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M4.5 12.75l6 6 9-13.5"
      />
    </svg>
  )
}

function CheckCircleIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
      />
    </svg>
  )
}

function ArrowRightIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={2}
      stroke="currentColor"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3"
      />
    </svg>
  )
}

function FeatureIcon({ type, className }: { type: string; className?: string }) {
  switch (type) {
    case 'document':
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
        </svg>
      )
    case 'verify':
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
        </svg>
      )
    case 'share':
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M7.217 10.907a2.25 2.25 0 100 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186l9.566-5.314m-9.566 7.5l9.566 5.314m0 0a2.25 2.25 0 103.935 2.186 2.25 2.25 0 00-3.935-2.186zm0-12.814a2.25 2.25 0 103.933-2.185 2.25 2.25 0 00-3.933 2.185z" />
        </svg>
      )
    case 'team':
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" />
        </svg>
      )
    case 'report':
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
        </svg>
      )
    case 'issue':
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v6m3-3H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      )
    case 'analytics':
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 14.25v2.25m3-4.5v4.5m3-6.75v6.75m3-9v9M6 20.25h12A2.25 2.25 0 0020.25 18V6A2.25 2.25 0 0018 3.75H6A2.25 2.25 0 003.75 6v12A2.25 2.25 0 006 20.25z" />
        </svg>
      )
    default:
      return null
  }
}

export default CompletionStep
