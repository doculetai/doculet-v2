'use client'

/**
 * Verification Detail Page
 *
 * Detailed view of a student verification request.
 */

import { useParams, useRouter } from 'next/navigation'
import { Button, Card, CardHeader, CardContent, Badge, LoadingState, ErrorState } from '@/interface/components/ui'
import { EmptyState } from '@/interface/components/student'
import {
  ArrowLeft,
  FileText,
  User,
  CheckCircle2,
  Clock,
  Shield,
  Download,
  Eye,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useVerification } from '@/lib/react-query/hooks'

// ============================================================================
// Main Component
// ============================================================================

export default function VerificationDetailPage() {
  const params = useParams()
  const router = useRouter()
  const verificationId = params.id as string

  // Fetch verification from API
  const { data: verification, isLoading, error } = useVerification(verificationId)

  // Map API verification to page format
  // Note: VerificationDTO doesn't have student/document info directly - uses IDs
  const pageVerification = verification ? {
    id: verification.id,
    studentName: `User ${verification.userId.slice(0, 8)}`,
    studentEmail: '',
    documentName: `Document ${verification.documentId.slice(0, 8)}`,
    documentType: verification.tier,
    status: verification.status === 'in_progress' ? 'in_review' as const
      : verification.status === 'verified' ? 'verified' as const
      : verification.status === 'rejected' ? 'rejected' as const
      : 'pending' as const,
    trustScore: verification.trustScore || 0,
    createdAt: new Date(verification.createdAt),
    documents: [] as { id: string; name: string; type: string; url: string }[],
  } : null

  // Loading state
  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 bg-surface-tertiary rounded animate-pulse" />
        <div className="h-64 bg-surface-tertiary rounded-xl animate-pulse" />
      </div>
    )
  }

  // Error state
  if (error || !pageVerification) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Button
            variant="outline"
            size="sm"
            onClick={() => router.back()}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </Button>
        </div>
        <EmptyState
          variant="generic"
          title="Verification not found"
          description="We couldn't find this verification request."
          actionLabel="Go Back"
          onAction={() => router.back()}
        />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button
          variant="outline"
          size="sm"
          onClick={() => router.back()}
          className="flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </Button>
        <div>
          <h1 className="text-heading-xl font-semibold text-fg mb-1">Verification Request</h1>
          <p className="text-body-md text-fg-muted">Review student verification documents</p>
        </div>
      </div>

      {/* Status Card */}
      <Card className={cn(pageVerification.status === 'pending' && 'border-status-warning')}>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div
                className={cn(
                  'w-10 h-10 rounded-lg flex items-center justify-center',
                  pageVerification.status === 'pending'
                    ? 'bg-status-warning-subtle'
                    : 'bg-status-success-subtle'
                )}
              >
                {pageVerification.status === 'pending' ? (
                  <Clock className="w-5 h-5 text-status-warning" />
                ) : (
                  <CheckCircle2 className="w-5 h-5 text-status-success" />
                )}
              </div>
              <div>
                <h3 className="font-medium text-fg">{pageVerification.documentName}</h3>
                <p className="text-body-sm text-fg-muted">
                  {pageVerification.status === 'pending' ? 'Awaiting review' : 'Verification completed'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Badge variant={pageVerification.status === 'pending' ? 'warning' : 'success'}>
                {pageVerification.status}
              </Badge>
              <div className="text-right">
                <p className="text-body-xs text-fg-muted">Trust Score</p>
                <p className="text-heading-sm font-semibold text-fg">{pageVerification.trustScore}/100</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Student Information */}
      <Card>
        <CardHeader>
          <h2 className="text-heading-md font-semibold text-fg">Student Information</h2>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <User className="w-5 h-5 text-fg-muted" />
              <div>
                <p className="text-body-sm font-medium text-fg">{pageVerification.studentName}</p>
                <p className="text-body-sm text-fg-muted">{pageVerification.studentEmail}</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Documents */}
      <Card>
        <CardHeader>
          <h2 className="text-heading-md font-semibold text-fg">Documents</h2>
          <p className="text-body-sm text-fg-muted">
            Documents submitted for verification review
          </p>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {pageVerification.documents.map((doc) => (
              <div
                key={doc.id}
                className="flex items-center justify-between p-4 bg-surface-tertiary rounded-lg"
              >
                <div className="flex items-center gap-3">
                  <FileText className="w-5 h-5 text-fg-muted" />
                  <div>
                    <h4 className="font-medium text-fg">{doc.name}</h4>
                    <p className="text-body-sm text-fg-muted capitalize">{doc.type}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" className="flex items-center gap-2">
                    <Eye className="w-4 h-4" />
                    View
                  </Button>
                  <Button variant="outline" size="sm" className="flex items-center gap-2">
                    <Download className="w-4 h-4" />
                    Download
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Actions */}
      {pageVerification.status === 'pending' && (
        <Card className="bg-brand-primary-subtle border-brand-primary/20">
          <CardContent className="pt-6">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <h3 className="text-heading-md font-semibold text-fg mb-1">
                  Ready to review this verification?
                </h3>
                <p className="text-body-sm text-fg-muted">
                  Review the documents and approve or reject the verification request.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="lg">
                  Reject
                </Button>
                <Button size="lg" className="flex items-center gap-2">
                  <Shield className="w-4 h-4" />
                  Approve
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

