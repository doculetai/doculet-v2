'use client'

/**
 * Digital Certificates Page
 *
 * Digital verification certificates with:
 * - List of issued certificates
 * - Certificate details: document, verification date, issuer, status
 * - Download certificate (PDF)
 * - Share certificate link
 * - QR code for public verification
 */

import { useState, useMemo, useCallback } from 'react'
import { Button, Badge, Card, Modal, ModalFooter, Input } from '@/interface/components/ui'
import { EmptyState } from '@/interface/components/student'
import {
  useCertificates,
  useDownloadCertificate,
  useShareCertificate,
  type CertificateFilters,
  type CertificateDTO,
} from '@/lib/react-query/hooks/index'

// Type alias for backwards compatibility
type Certificate = CertificateDTO

// ============================================================================
// Types
// ============================================================================

// Certificate status type (not exported from hooks)
type CertificateStatus = 'valid' | 'expired' | 'revoked' | 'pending'
type FilterStatus = 'all' | CertificateStatus

// ============================================================================
// Filter Options
// ============================================================================

const statusFilters: { value: FilterStatus; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'valid', label: 'Valid' },
  { value: 'expired', label: 'Expired' },
  { value: 'revoked', label: 'Revoked' },
  { value: 'pending', label: 'Pending' },
]

// ============================================================================
// Certificates Page Component
// ============================================================================

export default function CertificatesPage() {
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [page, setPage] = useState(1)

  // Detail modal state
  const [showDetailModal, setShowDetailModal] = useState(false)
  const [selectedCertificate, setSelectedCertificate] = useState<Certificate | null>(null)

  // Share modal state
  const [showShareModal, setShowShareModal] = useState(false)
  const [shareEmails, setShareEmails] = useState('')
  const [shareMessage, setShareMessage] = useState('')
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null)

  // Build filters for API
  const filters: CertificateFilters = useMemo(() => {
    const f: CertificateFilters = {}
    if (statusFilter !== 'all') f.status = statusFilter
    if (searchQuery) f.search = searchQuery
    return f
  }, [statusFilter, searchQuery])

  // Fetch data
  const { data: certificatesData, isLoading, error } = useCertificates(filters, page, 10)
  const downloadCertificate = useDownloadCertificate()
  const shareCertificate = useShareCertificate()

  const certificates = certificatesData?.items ?? []
  const hasMore = certificatesData?.hasMore ?? false

  // Copy to clipboard
  const copyToClipboard = useCallback(async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopyFeedback('Link copied!')
      setTimeout(() => setCopyFeedback(null), 2000)
    } catch {
      setCopyFeedback('Failed to copy')
      setTimeout(() => setCopyFeedback(null), 2000)
    }
  }, [])

  // Handle view details
  const handleViewDetails = (certificate: Certificate) => {
    setSelectedCertificate(certificate)
    setShowDetailModal(true)
  }

  // Handle download
  const handleDownload = async (certificate: Certificate) => {
    try {
      const result = await downloadCertificate.mutateAsync(certificate.id)
      // Create download link
      const url = URL.createObjectURL(result.blob)
      const link = document.createElement('a')
      link.href = url
      link.download = result.filename
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
    } catch (error) {
      console.error('Failed to download certificate:', error)
    }
  }

  // Handle share
  const handleOpenShare = (certificate: Certificate) => {
    setSelectedCertificate(certificate)
    setShowShareModal(true)
  }

  // Handle email share
  const handleEmailShare = async () => {
    if (!selectedCertificate) return

    const emails = shareEmails
      .split(/[,\n]/)
      .map((e) => e.trim())
      .filter((e) => e.length > 0)

    if (emails.length === 0) return

    try {
      await shareCertificate.mutateAsync({
        certificateId: selectedCertificate.id,
        emails,
        message: shareMessage || undefined,
      })
      setShowShareModal(false)
      setShareEmails('')
      setShareMessage('')
    } catch (error) {
      console.error('Failed to share certificate:', error)
    }
  }

  // Loading state
  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="h-8 w-48 bg-surface-raised rounded animate-pulse" />
            <div className="h-5 w-64 bg-surface-raised rounded animate-pulse mt-2" />
          </div>
        </div>
        <div className="space-y-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-24 bg-surface-raised rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    )
  }

  // Error state
  if (error) {
    return (
      <div className="py-16 text-center">
        <div className="w-16 h-16 bg-danger/10 rounded-full flex items-center justify-center mx-auto mb-4">
          <ExclamationIcon className="w-8 h-8 text-danger" />
        </div>
        <h3 className="text-heading-md text-fg mb-2">Failed to load certificates</h3>
        <p className="text-body-md text-fg-muted mb-6">
          {error instanceof Error ? error.message : 'An unexpected error occurred'}
        </p>
        <Button variant="secondary" onClick={() => window.location.reload()}>
          Try again
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-heading-xl text-fg">Digital Certificates</h1>
          <p className="text-body-md text-fg-muted mt-1">
            View and share your verification certificates with QR codes for instant verification
          </p>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card className="p-4">
          <p className="text-label-sm text-fg-muted">Total Certificates</p>
          <p className="text-heading-lg text-fg mt-1">{certificatesData?.total ?? 0}</p>
        </Card>
        <Card className="p-4">
          <p className="text-label-sm text-fg-muted">Valid</p>
          <p className="text-heading-lg text-success mt-1">
            {certificates.filter((c) => c.status === 'valid').length}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-label-sm text-fg-muted">Expired</p>
          <p className="text-heading-lg text-warning mt-1">
            {certificates.filter((c) => c.status === 'expired').length}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-label-sm text-fg-muted">Pending</p>
          <p className="text-heading-lg text-fg-muted mt-1">
            {certificates.filter((c) => c.status === 'pending').length}
          </p>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        {/* Search */}
        <div className="flex-1 max-w-md">
          <div className="relative">
            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-fg-muted" />
            <Input
              type="text"
              placeholder="Search certificates..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                setPage(1)
              }}
              className="pl-10"
              aria-label="Search certificates"
            />
          </div>
        </div>

        {/* Status Filter */}
        <div className="flex rounded-lg border border-border-light overflow-hidden">
          {statusFilters.map((filter) => (
            <button
              key={filter.value}
              type="button"
              onClick={() => {
                setStatusFilter(filter.value)
                setPage(1)
              }}
              className={`
                px-3 py-2 text-label-sm font-medium
                transition-colors
                ${statusFilter === filter.value
                  ? 'bg-brand text-white'
                  : 'bg-surface text-fg-muted hover:bg-surface-hover'
                }
              `}
              aria-pressed={statusFilter === filter.value}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </div>

      {/* Certificates List */}
      {certificates.length > 0 ? (
        <>
          <div className="space-y-4">
            {certificates.map((certificate, index) => (
              <CertificateCard
                key={certificate.id}
                certificate={certificate}
                index={index}
                onViewDetails={() => handleViewDetails(certificate)}
                onDownload={() => handleDownload(certificate)}
                onShare={() => handleOpenShare(certificate)}
                isDownloading={downloadCertificate.isPending && downloadCertificate.variables === certificate.id}
              />
            ))}
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between mt-4">
            <p className="text-body-sm text-fg-muted">
              Showing {certificates.length} of {certificatesData?.total ?? 0} certificates
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={!hasMore}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        </>
      ) : searchQuery || statusFilter !== 'all' ? (
        <div className="py-16 text-center">
          <SearchIcon className="w-12 h-12 text-fg-muted mx-auto mb-4" />
          <h3 className="text-heading-md text-fg mb-2">No certificates found</h3>
          <p className="text-body-md text-fg-muted mb-6">
            Try adjusting your search or filters
          </p>
          <Button
            variant="secondary"
            onClick={() => {
              setSearchQuery('')
              setStatusFilter('all')
              setPage(1)
            }}
          >
            Clear filters
          </Button>
        </div>
      ) : (
        <EmptyState
          variant="verifications"
          title="No certificates yet"
          description="Certificates are issued when your documents are successfully verified. Upload and verify your documents to receive digital certificates."
          actionLabel="Upload documents"
          actionHref="/student/documents/upload"
        />
      )}

      {/* Certificate Detail Modal */}
      <Modal
        open={showDetailModal}
        onClose={() => setShowDetailModal(false)}
        title="Certificate Details"
        size="lg"
      >
        {selectedCertificate && (
          <div className="space-y-6">
            {/* Certificate Header */}
            <div className="flex items-start gap-4 p-4 bg-surface-tertiary rounded-lg">
              <div className="w-12 h-12 bg-brand/10 rounded-lg flex items-center justify-center flex-shrink-0">
                <CertificateIcon className="w-6 h-6 text-brand" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-heading-sm text-fg">{selectedCertificate.documentName}</h3>
                <p className="text-body-sm text-fg-muted capitalize">
                  {selectedCertificate.documentType.replace('_', ' ')}
                </p>
                <div className="mt-2">
                  <CertificateStatusBadge status={selectedCertificate.status} />
                </div>
              </div>
            </div>

            {/* Certificate Info Grid */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-label-sm text-fg-muted mb-1">Certificate Number</p>
                <p className="text-body-md text-fg font-mono">{selectedCertificate.certificateNumber}</p>
              </div>
              <div>
                <p className="text-label-sm text-fg-muted mb-1">Verification Date</p>
                <p className="text-body-md text-fg">
                  {new Date(selectedCertificate.verificationDate).toLocaleDateString('en-NG', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}
                </p>
              </div>
              <div>
                <p className="text-label-sm text-fg-muted mb-1">Issued By</p>
                <div className="flex items-center gap-2">
                  {selectedCertificate.issuer.logo && (
                    <img
                      src={selectedCertificate.issuer.logo}
                      alt=""
                      className="w-5 h-5 rounded"
                    />
                  )}
                  <p className="text-body-md text-fg">{selectedCertificate.issuer.name}</p>
                </div>
              </div>
              {selectedCertificate.expiresAt && (
                <div>
                  <p className="text-label-sm text-fg-muted mb-1">Expires</p>
                  <p className="text-body-md text-fg">
                    {new Date(selectedCertificate.expiresAt).toLocaleDateString()}
                  </p>
                </div>
              )}
            </div>

            {/* QR Code Section */}
            <div className="border-t border-border-light pt-6">
              <h4 className="text-label-md text-fg mb-4">QR Code for Verification</h4>
              <div className="flex flex-col sm:flex-row items-center gap-6">
                <div className="w-40 h-40 bg-white p-3 rounded-lg shadow-card">
                  <img
                    src={selectedCertificate.qrCode}
                    alt="Certificate verification QR code"
                    className="w-full h-full"
                  />
                </div>
                <div className="flex-1 text-center sm:text-left">
                  <p className="text-body-sm text-fg-muted mb-4">
                    Scan this QR code to instantly verify this certificate. Anyone with a smartphone
                    can verify the authenticity of your documents.
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => copyToClipboard(selectedCertificate.publicUrl)}
                    >
                      <LinkIcon className="w-4 h-4 mr-2" />
                      Copy Verification Link
                    </Button>
                  </div>
                </div>
              </div>
            </div>

            {/* Verification Metadata */}
            {selectedCertificate.metadata && (
              <div className="border-t border-border-light pt-6">
                <h4 className="text-label-md text-fg mb-3">Verification Details</h4>
                <div className="grid grid-cols-2 gap-3 text-body-sm">
                  {selectedCertificate.metadata.verificationTier && (
                    <div className="flex justify-between p-2 bg-surface-tertiary rounded">
                      <span className="text-fg-muted">Verification Tier</span>
                      <span className="text-fg capitalize">{selectedCertificate.metadata.verificationTier}</span>
                    </div>
                  )}
                  {selectedCertificate.metadata.confidenceScore && (
                    <div className="flex justify-between p-2 bg-surface-tertiary rounded">
                      <span className="text-fg-muted">Confidence Score</span>
                      <span className="text-fg">{selectedCertificate.metadata.confidenceScore}%</span>
                    </div>
                  )}
                  {selectedCertificate.metadata.verifierName && (
                    <div className="flex justify-between p-2 bg-surface-tertiary rounded col-span-2">
                      <span className="text-fg-muted">Verified By</span>
                      <span className="text-fg">{selectedCertificate.metadata.verifierName}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Copy Feedback */}
            {copyFeedback && (
              <div className="p-3 bg-success-bg text-success text-body-sm rounded-lg animate-fade-up">
                {copyFeedback}
              </div>
            )}
          </div>
        )}

        <ModalFooter>
          <Button variant="secondary" onClick={() => setShowDetailModal(false)}>
            Close
          </Button>
          {selectedCertificate && selectedCertificate.status === 'valid' && (
            <>
              <Button
                variant="secondary"
                onClick={() => {
                  setShowDetailModal(false)
                  handleOpenShare(selectedCertificate)
                }}
              >
                <ShareIcon className="w-4 h-4 mr-2" />
                Share
              </Button>
              <Button
                variant="primary"
                onClick={() => handleDownload(selectedCertificate)}
                loading={downloadCertificate.isPending}
              >
                <DownloadIcon className="w-4 h-4 mr-2" />
                Download PDF
              </Button>
            </>
          )}
        </ModalFooter>
      </Modal>

      {/* Share Modal */}
      <Modal
        open={showShareModal}
        onClose={() => setShowShareModal(false)}
        title="Share Certificate"
        description={selectedCertificate?.documentName}
      >
        <div className="space-y-4">
          {/* Share Link */}
          {selectedCertificate && (
            <div>
              <label htmlFor="share-link" className="block text-label-sm text-fg mb-2">
                Public Verification Link
              </label>
              <div className="relative">
                <input
                  id="share-link"
                  type="text"
                  value={selectedCertificate.publicUrl}
                  readOnly
                  className="
                    w-full px-4 py-3 pr-24
                    bg-surface-tertiary text-fg text-body-sm
                    border border-border-light rounded-lg
                    focus:outline-none truncate
                  "
                />
                <Button
                  variant="secondary"
                  size="sm"
                  className="absolute right-2 top-1/2 -translate-y-1/2"
                  onClick={() => copyToClipboard(selectedCertificate.publicUrl)}
                  aria-label="Copy verification link"
                >
                  <CopyIcon className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}

          {copyFeedback && (
            <div className="p-3 bg-success-bg text-success text-body-sm rounded-lg animate-fade-up">
              {copyFeedback}
            </div>
          )}

          <div className="border-t border-border-light pt-4">
            <h4 className="text-label-md text-fg mb-3">Share via Email</h4>
            <div className="space-y-4">
              <div>
                <label htmlFor="share-emails" className="block text-label-sm text-fg mb-2">
                  Email Addresses
                </label>
                <textarea
                  id="share-emails"
                  value={shareEmails}
                  onChange={(e) => setShareEmails(e.target.value)}
                  placeholder="Enter email addresses (comma or newline separated)"
                  rows={2}
                  className="
                    w-full px-4 py-3
                    bg-surface text-fg text-body-md
                    border border-border-light rounded-lg
                    placeholder:text-fg-placeholder
                    focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand
                    transition-colors resize-none
                  "
                />
              </div>

              <div>
                <label htmlFor="share-message" className="block text-label-sm text-fg mb-2">
                  Message (Optional)
                </label>
                <textarea
                  id="share-message"
                  value={shareMessage}
                  onChange={(e) => setShareMessage(e.target.value)}
                  placeholder="Add a personal message..."
                  rows={2}
                  className="
                    w-full px-4 py-3
                    bg-surface text-fg text-body-md
                    border border-border-light rounded-lg
                    placeholder:text-fg-placeholder
                    focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand
                    transition-colors resize-none
                  "
                />
              </div>
            </div>
          </div>
        </div>

        <ModalFooter>
          <Button variant="secondary" onClick={() => setShowShareModal(false)}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handleEmailShare}
            disabled={!shareEmails.trim() || shareCertificate.isPending}
            loading={shareCertificate.isPending}
          >
            Send
          </Button>
        </ModalFooter>
      </Modal>
    </div>
  )
}

// ============================================================================
// Certificate Card Component
// ============================================================================

interface CertificateCardProps {
  certificate: Certificate
  index: number
  onViewDetails: () => void
  onDownload: () => void
  onShare: () => void
  isDownloading: boolean
}

function CertificateCard({
  certificate,
  index,
  onViewDetails,
  onDownload,
  onShare,
  isDownloading,
}: CertificateCardProps) {
  return (
    <Card
      className="animate-fade-up"
      style={{ animationDelay: `${index * 30}ms` }}
      hoverable
      onClick={onViewDetails}
    >
      <div className="flex items-center gap-4">
        {/* Certificate Icon */}
        <div className="w-12 h-12 bg-brand/10 rounded-lg flex items-center justify-center flex-shrink-0">
          <CertificateIcon className="w-6 h-6 text-brand" />
        </div>

        {/* Certificate Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="text-label-md text-fg truncate">{certificate.documentName}</h3>
            <CertificateStatusBadge status={certificate.status} />
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-body-sm text-fg-muted">
            <span className="capitalize">{certificate.documentType.replace('_', ' ')}</span>
            <span>Verified: {new Date(certificate.verificationDate).toLocaleDateString()}</span>
            <span className="flex items-center gap-1">
              <BuildingIcon className="w-3.5 h-3.5" />
              {certificate.issuer.name}
            </span>
          </div>
        </div>

        {/* QR Code Preview */}
        <div
          className="w-12 h-12 bg-white p-1 rounded border border-border-light hidden sm:block flex-shrink-0"
          title="QR code for verification"
        >
          <img
            src={certificate.qrCode}
            alt=""
            className="w-full h-full"
          />
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1 flex-shrink-0" onClick={(e) => e.stopPropagation()}>
          <Button
            variant="ghost"
            size="sm"
            onClick={onShare}
            disabled={certificate.status !== 'valid'}
            aria-label="Share certificate"
          >
            <ShareIcon className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={onDownload}
            disabled={certificate.status !== 'valid' || isDownloading}
            loading={isDownloading}
            aria-label="Download certificate"
          >
            <DownloadIcon className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </Card>
  )
}

// ============================================================================
// Helper Components
// ============================================================================

function CertificateStatusBadge({ status }: { status: CertificateStatus }) {
  const config: Record<CertificateStatus, { variant: 'success' | 'warning' | 'danger' | 'secondary'; label: string }> = {
    valid: { variant: 'success', label: 'Valid' },
    expired: { variant: 'warning', label: 'Expired' },
    revoked: { variant: 'danger', label: 'Revoked' },
    pending: { variant: 'secondary', label: 'Pending' },
  }
  const { variant, label } = config[status]
  return <Badge variant={variant} size="sm">{label}</Badge>
}

// ============================================================================
// Icons
// ============================================================================

function SearchIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
    </svg>
  )
}

function CertificateIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
    </svg>
  )
}

function DownloadIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
    </svg>
  )
}

function ShareIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M7.217 10.907a2.25 2.25 0 100 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186l9.566-5.314m-9.566 7.5l9.566 5.314m0 0a2.25 2.25 0 103.935 2.186 2.25 2.25 0 00-3.935-2.186zm0-12.814a2.25 2.25 0 103.933-2.185 2.25 2.25 0 00-3.933 2.185z" />
    </svg>
  )
}

function CopyIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.666 3.888A2.25 2.25 0 0013.5 2.25h-3c-1.03 0-1.9.693-2.166 1.638m7.332 0c.055.194.084.4.084.612v0a.75.75 0 01-.75.75H9a.75.75 0 01-.75-.75v0c0-.212.03-.418.084-.612m7.332 0c.646.049 1.288.11 1.927.184 1.1.128 1.907 1.077 1.907 2.185V19.5a2.25 2.25 0 01-2.25 2.25H6.75A2.25 2.25 0 014.5 19.5V6.257c0-1.108.806-2.057 1.907-2.185a48.208 48.208 0 011.927-.184" />
    </svg>
  )
}

function LinkIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m13.35-.622l1.757-1.757a4.5 4.5 0 00-6.364-6.364l-4.5 4.5a4.5 4.5 0 001.242 7.244" />
    </svg>
  )
}

function BuildingIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 21h19.5m-18-18v18m10.5-18v18m6-13.5V21M6.75 6.75h.75m-.75 3h.75m-.75 3h.75m3-6h.75m-.75 3h.75m-.75 3h.75M6.75 21v-3.375c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21M3 3h12m-.75 4.5H21m-3.75 3.75h.008v.008h-.008v-.008zm0 3h.008v.008h-.008v-.008zm0 3h.008v.008h-.008v-.008z" />
    </svg>
  )
}

function ExclamationIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
    </svg>
  )
}
