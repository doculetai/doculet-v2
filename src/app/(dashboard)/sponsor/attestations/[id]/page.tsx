'use client'

/**
 * Attestation Detail Page
 *
 * Detailed view of an attestation request with signing functionality.
 */

import { useMemo } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button, Card, CardHeader, CardContent, Badge } from '@/interface/components/ui'
import { EmptyState } from '@/interface/components/student'
import {
  ArrowLeft,
  User,
  CheckCircle2,
  Clock,
  Shield,
  Download,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { formatDistanceToNow } from 'date-fns'
import { useAttestation } from '@/lib/react-query/hooks'

// ============================================================================
// Main Component
// ============================================================================

export default function AttestationDetailPage() {
  const params = useParams()
  const router = useRouter()
  const attestationId = params.id as string

  // Fetch attestation from API
  const { data: attestation, isLoading, error } = useAttestation(attestationId)
  // signMutation removed - not currently used
  
  // Compute formatted dates using useMemo to avoid impure function calls during render
  const createdAtFormatted = useMemo(() => {
    if (!attestation?.createdAt) return ''
    return formatDistanceToNow(new Date(attestation.createdAt), { addSuffix: true })
  }, [attestation?.createdAt])
  
  const expiresAtFormatted = useMemo(() => {
    if (!attestation?.expiresAt) return ''
    return formatDistanceToNow(new Date(attestation.expiresAt), { addSuffix: true })
  }, [attestation?.expiresAt])
  
  const signedAtFormatted = useMemo(() => {
    if (!attestation?.signedAt) return null
    return formatDistanceToNow(new Date(attestation.signedAt), { addSuffix: true })
  }, [attestation?.signedAt])

  // Map API data to page format - MUST be before early returns per React hooks rules
  const pageAttestation = useMemo(() => {
    if (!attestation) return null
    return {
      id: attestation.id,
      documentName: attestation.documentId || 'Attestation Document', // TODO: Get from document
      documentType: 'Attestation', // TODO: Get from document
      studentName: 'Student', // TODO: Get student name from related student data
      studentEmail: '', // Not in attestation DTO
      status: attestation.status,
      documentUrl: `#`, // TODO: Get document URL
    }
  }, [attestation])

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
  if (error || !attestation) {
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
          title="Attestation not found"
          description="We couldn't find this attestation request."
          onAction={() => router.back()}
          actionLabel="Go Back"
        />
      </div>
    )
  }

  if (!pageAttestation) return null

  const canSign = pageAttestation.status === 'pending'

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
          <h1 className="text-heading-xl font-semibold text-fg mb-1">Attestation Request</h1>
          <p className="text-body-md text-fg-muted">Review and sign the attestation document</p>
        </div>
      </div>

      {/* Status Card */}
      <Card className={cn(pageAttestation.status === 'pending' && 'border-status-warning')}>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div
                className={cn(
                  'w-10 h-10 rounded-lg flex items-center justify-center',
                  pageAttestation.status === 'pending'
                    ? 'bg-status-warning-subtle'
                    : 'bg-status-success-subtle'
                )}
              >
                {pageAttestation.status === 'pending' ? (
                  <Clock className="w-5 h-5 text-status-warning" />
                ) : (
                  <CheckCircle2 className="w-5 h-5 text-status-success" />
                )}
              </div>
              <div>
                <h3 className="font-medium text-fg">{pageAttestation.documentName}</h3>
                <p className="text-body-sm text-fg-muted">
                  {pageAttestation.status === 'pending' ? 'Awaiting your signature' : 'Attestation signed'}
                </p>
              </div>
            </div>
            <Badge
              variant={pageAttestation.status === 'pending' ? 'warning' : 'success'}
            >
              {pageAttestation.status}
            </Badge>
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
                <p className="text-body-sm font-medium text-fg">{pageAttestation.studentName}</p>
                {pageAttestation.studentEmail && (
                  <p className="text-body-sm text-fg-muted">{pageAttestation.studentEmail}</p>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Document Details */}
      <Card>
        <CardHeader>
          <h2 className="text-heading-md font-semibold text-fg">Document Details</h2>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <span className="text-body-xs text-fg-muted">Document Type</span>
              <p className="text-body-sm font-medium text-fg">{pageAttestation.documentType}</p>
            </div>
            <div>
              <span className="text-body-xs text-fg-muted">Requested</span>
              <p className="text-body-sm font-medium text-fg">
                {createdAtFormatted}
              </p>
            </div>
            <div>
              <span className="text-body-xs text-fg-muted">Expires</span>
              <p className="text-body-sm font-medium text-fg">
                {expiresAtFormatted}
              </p>
            </div>
            {signedAtFormatted && (
              <div>
                <span className="text-body-xs text-fg-muted">Signed</span>
                <p className="text-body-sm font-medium text-fg">
                  {signedAtFormatted}
                </p>
              </div>
            )}
            <div className="flex items-center gap-2">
              <a
                href={pageAttestation.documentUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-outline btn-sm flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                Download Document
              </a>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Actions */}
      {canSign && (
        <Card className="bg-brand-primary-subtle border-brand-primary/20">
          <CardContent className="pt-6">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <h3 className="text-heading-md font-semibold text-fg mb-1">
                  Ready to sign this attestation?
                </h3>
                <p className="text-body-sm text-fg-muted">
                  Review the document and sign to complete the attestation request.
                </p>
              </div>
              <Link href={`/attest/${attestationId}`}>
                <Button size="lg" className="flex items-center gap-2">
                  <Shield className="w-4 h-4" />
                  Sign Attestation
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

