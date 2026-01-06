'use client'

/**
 * Sponsor Student Detail Page
 *
 * Individual student view with documents, attestations, and sponsorship details.
 */

import { useMemo } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Button, Card, CardHeader, CardContent, Badge, LoadingState, ErrorState } from '@/interface/components/ui'
import { EmptyState } from '@/interface/components/student'
import { 
  useSponsorships, 
  useSharedDocuments,
  useSponsorVerifications,
} from '@/lib/react-query/hooks/index'
import {
  ArrowLeft,
  User,
  FileText,
  Shield,
  CheckCircle2,
  Clock,
  XCircle,
} from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'

// ============================================================================
// Main Component
// ============================================================================

export default function SponsorStudentDetailPage() {
  const params = useParams()
  const router = useRouter()
  const studentId = params.id as string

  // Fetch sponsorships (filter by student ID)
  const { data: sponsorshipsData, isLoading: sponsorshipsLoading, error: sponsorshipsError } = useSponsorships({}, 1, 100)
  const sponsorships = sponsorshipsData?.items ?? []
  const sponsorship = sponsorships.find((s) => s.studentId === studentId)

  // Fetch documents shared with sponsor for this student
  const { data: documentsData, isLoading: documentsLoading } = useSharedDocuments(
    { studentId },
    1,
    100
  )

  // Fetch verifications for this student
  const { data: verificationsData, isLoading: verificationsLoading } = useSponsorVerifications(
    { studentId },
    1,
    100
  )

  const isLoading = sponsorshipsLoading || documentsLoading || verificationsLoading
  const error = sponsorshipsError

  // Map student data from sponsorship
  // Note: SponsorshipSummaryDTO only has studentId, not full student details
  const student = useMemo(() => {
    if (!sponsorship) return null
    return {
      id: studentId,
      name: `Student ${studentId.slice(0, 8)}`, // Placeholder, would need separate API call for student details
      email: '',
      phone: '',
      status: sponsorship.status,
      joinedDate: new Date(sponsorship.createdAt),
      totalCredits: 0, // Not available in sponsorship summary
    }
  }, [sponsorship, studentId])

  // Map documents from API
  // Note: SharedDocumentListResponse items extend DocumentSummaryDTO
  const documents = useMemo(() => {
    if (!documentsData?.items) return []
    return documentsData.items.map((doc) => ({
      id: doc.id,
      name: doc.name ?? doc.fileName ?? 'Document',
      type: doc.documentType,
      status: doc.hasVerification ? 'verified' : 'pending',
    }))
  }, [documentsData])

  // Get verification status summary
  const verificationStats = useMemo(() => {
    if (!verificationsData?.items) return { verified: 0, pending: 0, rejected: 0 }
    const items = verificationsData.items
    return {
      verified: items.filter(v => v.status === 'verified').length,
      pending: items.filter(v => v.status === 'pending' || v.status === 'in_progress' || v.status === 'ai_complete' || v.status === 'bank_complete' || v.status === 'identity_complete').length,
      rejected: items.filter(v => v.status === 'rejected' || v.status === 'expired' || v.status === 'cancelled').length,
    }
  }, [verificationsData])
  
  // Compute formatted date using useMemo to avoid impure function calls during render
  const joinedDateFormatted = useMemo(() => {
    if (!student) return ''
    return formatDistanceToNow(student.joinedDate, { addSuffix: true })
  }, [student])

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
  if (error) {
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
        <div className="py-16 text-center">
          <ErrorState
            message={error instanceof Error ? error.message : 'Failed to load student data'}
          />
        </div>
      </div>
    )
  }

  // Not found state
  if (!student || !sponsorship) {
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
          title="Student not found"
          description="We couldn't find this student in your sponsored students list."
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
          <h1 className="text-heading-xl font-semibold text-fg mb-1">{student.name}</h1>
          <p className="text-body-md text-fg-muted">Sponsored Student Details</p>
        </div>
      </div>

      {/* Student Info */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-brand-primary-subtle flex items-center justify-center">
                <User className="w-5 h-5 text-brand" />
              </div>
              <div>
                <p className="text-body-xs text-fg-muted">Contact</p>
                <p className="text-body-sm font-medium text-fg">{student.email}</p>
                {student.phone && (
                  <p className="text-body-sm text-fg-muted">{student.phone}</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-brand-primary-subtle flex items-center justify-center">
                <Shield className="w-5 h-5 text-brand" />
              </div>
              <div>
                <p className="text-body-xs text-fg-muted">Status</p>
                <Badge
                  variant={
                    sponsorship.status === 'accepted'
                      ? 'success'
                      : sponsorship.status === 'pending'
                        ? 'warning'
                        : 'secondary'
                  }
                >
                  {sponsorship.statusLabel ?? sponsorship.status}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-brand-primary-subtle flex items-center justify-center">
                <FileText className="w-5 h-5 text-brand" />
              </div>
              <div>
                <p className="text-body-xs text-fg-muted">Total Credits</p>
                <p className="text-heading-md font-semibold text-fg">
                  ₦{student.totalCredits.toLocaleString()}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Documents */}
      <Card>
        <CardHeader>
          <h2 className="text-heading-md font-semibold text-fg">Documents</h2>
          <p className="text-body-sm text-fg-muted">
            Documents shared by {student.name} for verification
          </p>
        </CardHeader>
        <CardContent>
          {documents.length === 0 ? (
            <EmptyState
              variant="generic"
              title="No documents"
              description="This student hasn't shared any documents with you yet."
            />
          ) : (
            <div className="space-y-3">
              {documents.map((doc) => (
                <div
                  key={doc.id}
                  className="flex items-center justify-between p-4 bg-surface-tertiary rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <FileText className="w-5 h-5 text-fg-muted" />
                    <div>
                      <h4 className="font-medium text-fg">{doc.name}</h4>
                      <p className="text-body-sm text-fg-muted capitalize">{doc.type.replace('_', ' ')}</p>
                    </div>
                  </div>
                  {doc.status === 'verified' ? (
                    <Badge variant="success" className="flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      Verified
                    </Badge>
                  ) : doc.status === 'rejected' ? (
                    <Badge variant="danger" className="flex items-center gap-1">
                      <XCircle className="w-3 h-3" />
                      Rejected
                    </Badge>
                  ) : (
                    <Badge variant="warning" className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      Pending
                    </Badge>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Sponsorship Details */}
      <Card>
        <CardHeader>
          <h2 className="text-heading-md font-semibold text-fg">Sponsorship Details</h2>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <span className="text-body-xs text-fg-muted">Started</span>
              <p className="text-body-sm font-medium text-fg">
                {joinedDateFormatted}
              </p>
            </div>
            <div>
              <span className="text-body-xs text-fg-muted">Commitment</span>
              <p className="text-body-sm font-medium text-fg">
                {sponsorship.commitment?.formatted ?? 'No commitment'}
              </p>
            </div>
            <div>
              <span className="text-body-xs text-fg-muted">Verifications</span>
              <p className="text-body-sm font-medium text-fg">
                {verificationStats.verified} verified, {verificationStats.pending} pending
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

