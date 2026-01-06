'use client'

/**
 * Application Checklist Page
 *
 * Shows progress toward a complete application package.
 */

import Link from 'next/link'
import { Card, CardContent, Badge } from '@/interface/components/ui'
import {
  CheckCircle2,
  Circle,
  Clock,
  ArrowRight,
  User,
  FileText,
  Shield,
  Users,
  Share2,
  Sparkles,
} from 'lucide-react'
import { cn } from '@/lib/utils'

// ============================================================================
// Types
// ============================================================================

interface ChecklistItem {
  id: string
  category: 'profile' | 'documents' | 'verification' | 'sponsor' | 'sharing'
  title: string
  description: string
  status: 'complete' | 'in_progress' | 'pending' | 'optional'
  priority: 'required' | 'recommended' | 'optional'
  actionUrl?: string
  actionLabel?: string
}

// ============================================================================
// Data
// ============================================================================

const categoryConfig = {
  profile: { icon: User, label: 'Profile', color: 'text-brand' },
  documents: { icon: FileText, label: 'Documents', color: 'text-status-info' },
  verification: { icon: Shield, label: 'Verification', color: 'text-status-success' },
  sponsor: { icon: Users, label: 'Sponsor', color: 'text-brand-gold' },
  sharing: { icon: Share2, label: 'Sharing', color: 'text-purple-600' },
}

const statusConfig = {
  complete: {
    icon: CheckCircle2,
    label: 'Complete',
    color: 'text-status-success',
    bg: 'bg-status-success-subtle',
  },
  in_progress: {
    icon: Clock,
    label: 'In Progress',
    color: 'text-status-warning',
    bg: 'bg-status-warning-subtle',
  },
  pending: {
    icon: Circle,
    label: 'Pending',
    color: 'text-fg-muted',
    bg: 'bg-surface-tertiary',
  },
  optional: {
    icon: Sparkles,
    label: 'Optional',
    color: 'text-fg-muted',
    bg: 'bg-surface-tertiary',
  },
}

// Mock checklist data (replace with API call)
const mockChecklist: ChecklistItem[] = [
  {
    id: '1',
    category: 'profile',
    title: 'Complete Profile',
    description: 'Add your personal information and contact details',
    status: 'complete',
    priority: 'required',
    actionUrl: '/student/profile',
    actionLabel: 'Edit Profile',
  },
  {
    id: '2',
    category: 'documents',
    title: 'Upload Documents',
    description: 'Upload at least 2 financial documents',
    status: 'in_progress',
    priority: 'required',
    actionUrl: '/student/documents',
    actionLabel: 'Upload Documents',
  },
  {
    id: '3',
    category: 'verification',
    title: 'Identity Verification',
    description: 'Complete BVN and face verification',
    status: 'pending',
    priority: 'required',
    actionUrl: '/student/verify',
    actionLabel: 'Start Verification',
  },
  {
    id: '4',
    category: 'sponsor',
    title: 'Sponsor Attestation',
    description: 'Get sponsor attestation (optional but recommended)',
    status: 'pending',
    priority: 'recommended',
    actionUrl: '/student/sponsors',
    actionLabel: 'Add Sponsor',
  },
  {
    id: '5',
    category: 'sharing',
    title: 'Create Credential Packet',
    description: 'Package your documents for sharing',
    status: 'pending',
    priority: 'optional',
    actionUrl: '/student/credentials',
    actionLabel: 'Create Packet',
  },
]

// ============================================================================
// Components
// ============================================================================

function ChecklistItemCard({ item }: { item: ChecklistItem }) {
  const category = categoryConfig[item.category]
  const status = statusConfig[item.status]
  const CategoryIcon = category.icon
  const StatusIcon = status.icon

  return (
    <Card className={cn(item.status === 'complete' && 'border-status-success')}>
      <CardContent className="pt-6">
        <div className="flex items-start gap-4">
          <div className={cn('w-10 h-10 rounded-lg flex items-center justify-center', status.bg)}>
            <StatusIcon className={cn('w-5 h-5', status.color)} />
          </div>
          <div className="flex-1">
            <div className="flex items-start justify-between gap-4 mb-2">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <h4 className="font-medium text-fg">{item.title}</h4>
                  {item.priority === 'required' && (
                    <Badge variant="danger" className="text-body-xs">
                      Required
                    </Badge>
                  )}
                  {item.priority === 'recommended' && (
                    <Badge variant="warning" className="text-body-xs">
                      Recommended
                    </Badge>
                  )}
                </div>
                <p className="text-body-sm text-fg-muted">{item.description}</p>
              </div>
              <div className="flex items-center gap-2 text-body-xs text-fg-muted">
                <CategoryIcon className={cn('w-4 h-4', category.color)} />
                <span>{category.label}</span>
              </div>
            </div>
            {item.actionUrl && item.actionLabel && (
              <Link href={item.actionUrl}>
                <button className="text-body-sm text-brand hover:text-brand-hover transition-colors flex items-center gap-1">
                  {item.actionLabel}
                  <ArrowRight className="w-3 h-3" />
                </button>
              </Link>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// ============================================================================
// Main Component
// ============================================================================

export default function ApplicationChecklistPage() {
  // Calculate progress
  const completed = mockChecklist.filter((item) => item.status === 'complete').length
  const total = mockChecklist.filter((item) => item.priority === 'required').length
  const progress = total > 0 ? Math.round((completed / total) * 100) : 0
  const readyToShare = completed === total

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-heading-xl font-semibold text-fg mb-1">Application Checklist</h1>
        <p className="text-body-md text-fg-muted">
          Track your progress toward a complete application package
        </p>
      </div>

      {/* Progress Card */}
      <Card className={cn(readyToShare && 'border-status-success')}>
        <CardContent className="pt-6">
          <div className="flex items-center gap-6">
            <div className="flex-shrink-0">
              <div className="relative w-20 h-20">
                <svg className="w-20 h-20 transform -rotate-90" viewBox="0 0 36 36">
                  <circle
                    cx="18"
                    cy="18"
                    r="16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                    className="text-border-light"
                  />
                  <circle
                    cx="18"
                    cy="18"
                    r="16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeDasharray={`${progress}, 100`}
                    className={readyToShare ? 'text-status-success' : 'text-brand'}
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className={`text-label-md font-semibold ${readyToShare ? 'text-status-success' : 'text-brand'}`}>
                    {progress}%
                  </span>
                </div>
              </div>
            </div>
            <div className="flex-1">
              <h3 className="text-heading-md font-semibold text-fg mb-1">
                {readyToShare ? 'Ready to Share!' : 'Application Progress'}
              </h3>
              <p className="text-body-sm text-fg-muted mb-4">
                {completed} of {total} required items completed ({progress}%)
              </p>
              <div className="flex items-center gap-4">
                <div>
                  <span className="text-body-xs text-fg-muted">Completed</span>
                  <p className="text-heading-sm font-semibold text-status-success">{completed}</p>
                </div>
                <div>
                  <span className="text-body-xs text-fg-muted">Remaining</span>
                  <p className="text-heading-sm font-semibold text-fg">{total - completed}</p>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Checklist Items */}
      <div className="space-y-4">
        {mockChecklist.map((item) => (
          <ChecklistItemCard key={item.id} item={item} />
        ))}
      </div>

      {/* Ready to Share CTA */}
      {readyToShare && (
        <Card className="bg-status-success-subtle border-status-success">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-heading-md font-semibold text-fg mb-1">
                  Your application is ready!
                </h3>
                <p className="text-body-sm text-fg-muted">
                  All required items are complete. You can now create a credential packet to share
                  with universities.
                </p>
              </div>
              <Link href="/student/credentials">
                <button className="btn btn-primary flex items-center gap-2">
                  Create Packet
                  <ArrowRight className="w-4 h-4" />
                </button>
              </Link>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

