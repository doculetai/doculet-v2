'use client'

/**
 * Credential Packets Page
 *
 * Credential packet management with:
 * - List of created credential packets (bundles of verified documents)
 * - Create new packet (select documents to include)
 * - Share packet via link
 * - Packet expiry management
 * - View packet analytics (views, downloads)
 */

import { useState, useMemo, useCallback } from 'react'
import { Button, Badge, Card, Modal, ModalFooter, Input } from '@/interface/components/ui'
import { EmptyState } from '@/interface/components/student'
import {
  useCredentialPackets,
  useCreateCredentialPacket,
  useGeneratePacketShareLink,
  useRevokePacketShareLink,
  useDeleteCredentialPacket,
  useDocuments,
  type CredentialPacketFilters,
  type CredentialPacketDTO,
} from '@/lib/react-query/hooks/index'

// ============================================================================
// Types
// ============================================================================

// Credential packet status type (not exported from hooks)
type CredentialPacketStatus = 'active' | 'expired' | 'revoked' | 'draft'

// Type alias for backwards compatibility
type CredentialPacket = CredentialPacketDTO

type FilterStatus = 'all' | CredentialPacketStatus

// ============================================================================
// Filter Options
// ============================================================================

const statusFilters: { value: FilterStatus; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'expired', label: 'Expired' },
  { value: 'revoked', label: 'Revoked' },
  { value: 'draft', label: 'Draft' },
]

const expiryOptions = [
  { value: 0, label: 'Never expires' },
  { value: 7 * 24 * 60 * 60, label: '7 days' },
  { value: 30 * 24 * 60 * 60, label: '30 days' },
  { value: 90 * 24 * 60 * 60, label: '90 days' },
]

// ============================================================================
// Credentials Page Component
// ============================================================================

export default function CredentialsPage() {
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [page, setPage] = useState(1)

  // Create packet modal state
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [newPacketName, setNewPacketName] = useState('')
  const [newPacketDescription, setNewPacketDescription] = useState('')
  const [selectedDocumentIds, setSelectedDocumentIds] = useState<string[]>([])
  const [expiryDuration, setExpiryDuration] = useState(30 * 24 * 60 * 60)
  const [maxViews, setMaxViews] = useState<number | undefined>(undefined)

  // Share modal state
  const [showShareModal, setShowShareModal] = useState(false)
  const [selectedPacket, setSelectedPacket] = useState<CredentialPacket | null>(null)
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null)

  // Analytics modal state
  const [showAnalyticsModal, setShowAnalyticsModal] = useState(false)
  const [analyticsPacket, setAnalyticsPacket] = useState<CredentialPacket | null>(null)

  // Build filters for API
  const filters: CredentialPacketFilters = useMemo(() => {
    const f: CredentialPacketFilters = {}
    if (statusFilter !== 'all') f.status = statusFilter
    if (searchQuery) f.search = searchQuery
    return f
  }, [statusFilter, searchQuery])

  // Fetch data
  const { data: packetsData, isLoading, error } = useCredentialPackets(filters, page, 10)
  const { data: documentsData, isLoading: docsLoading } = useDocuments({ status: 'verified' }, 1, 100)

  const createPacket = useCreateCredentialPacket()
  const generateShareLink = useGeneratePacketShareLink()
  const revokeShareLink = useRevokePacketShareLink()
  const deletePacket = useDeleteCredentialPacket()

  const packets = packetsData?.items ?? []
  const hasMore = packetsData?.hasMore ?? false
  const verifiedDocuments = documentsData?.items ?? []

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

  // Handle create packet
  const handleCreatePacket = async () => {
    if (!newPacketName.trim() || selectedDocumentIds.length === 0) return

    try {
      await createPacket.mutateAsync({
        name: newPacketName.trim(),
        description: newPacketDescription.trim() || undefined,
        documentIds: selectedDocumentIds,
        expiresIn: expiryDuration || undefined,
        maxViews: maxViews,
      })
      setShowCreateModal(false)
      resetCreateForm()
    } catch (error) {
      console.error('Failed to create packet:', error)
    }
  }

  const resetCreateForm = () => {
    setNewPacketName('')
    setNewPacketDescription('')
    setSelectedDocumentIds([])
    setExpiryDuration(30 * 24 * 60 * 60)
    setMaxViews(undefined)
  }

  // Handle share
  const handleShare = async (packet: CredentialPacket) => {
    setSelectedPacket(packet)
    if (!packet.shareUrl) {
      try {
        await generateShareLink.mutateAsync({
          packetId: packet.id,
          expiresIn: 30 * 24 * 60 * 60,
        })
      } catch (error) {
        console.error('Failed to generate share link:', error)
      }
    }
    setShowShareModal(true)
  }

  // Handle revoke
  const handleRevokeLink = async (packetId: string) => {
    if (!confirm('Are you sure you want to revoke this share link? It will no longer be accessible.')) return
    try {
      await revokeShareLink.mutateAsync(packetId)
      setShowShareModal(false)
    } catch (error) {
      console.error('Failed to revoke share link:', error)
    }
  }

  // Handle delete
  const handleDelete = async (packetId: string) => {
    if (!confirm('Are you sure you want to delete this credential packet?')) return
    try {
      await deletePacket.mutateAsync(packetId)
    } catch (error) {
      console.error('Failed to delete packet:', error)
    }
  }

  // Handle view analytics
  const handleViewAnalytics = (packet: CredentialPacket) => {
    setAnalyticsPacket(packet)
    setShowAnalyticsModal(true)
  }

  // Toggle document selection
  const toggleDocumentSelection = (docId: string) => {
    setSelectedDocumentIds((prev) =>
      prev.includes(docId) ? prev.filter((id) => id !== docId) : [...prev, docId]
    )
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
          <div className="h-10 w-40 bg-surface-raised rounded animate-pulse" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-48 bg-surface-raised rounded-xl animate-pulse" />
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
        <h3 className="text-heading-md text-fg mb-2">Failed to load credential packets</h3>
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
          <h1 className="text-heading-xl text-fg">Credential Packets</h1>
          <p className="text-body-md text-fg-muted mt-1">
            Bundle your verified documents into shareable credential packets
          </p>
        </div>
        <Button variant="primary" size="lg" onClick={() => setShowCreateModal(true)}>
          <PlusIcon className="w-4 h-4 mr-2" />
          Create Packet
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        {/* Search */}
        <div className="flex-1 max-w-md">
          <div className="relative">
            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-fg-muted" />
            <Input
              type="text"
              placeholder="Search packets..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                setPage(1)
              }}
              className="pl-10"
              aria-label="Search credential packets"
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

      {/* Packets Grid */}
      {packets.length > 0 ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {packets.map((packet, index) => (
              <PacketCard
                key={packet.id}
                packet={packet}
                index={index}
                onShare={() => handleShare(packet)}
                onViewAnalytics={() => handleViewAnalytics(packet)}
                onDelete={() => handleDelete(packet.id)}
              />
            ))}
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between mt-4">
            <p className="text-body-sm text-fg-muted">
              Showing {packets.length} of {packetsData?.total ?? 0} packets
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
          <h3 className="text-heading-md text-fg mb-2">No packets found</h3>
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
          variant="share"
          title="No credential packets yet"
          description="Create your first credential packet to bundle and share your verified documents with universities, employers, or sponsors."
          actionLabel="Create your first packet"
          onAction={() => setShowCreateModal(true)}
        />
      )}

      {/* Create Packet Modal */}
      <Modal
        open={showCreateModal}
        onClose={() => {
          setShowCreateModal(false)
          resetCreateForm()
        }}
        title="Create Credential Packet"
        description="Bundle your verified documents into a shareable packet"
        size="lg"
      >
        <div className="space-y-6">
          {/* Packet Name */}
          <div>
            <label htmlFor="packet-name" className="block text-label-sm text-fg mb-2">
              Packet Name <span className="text-error">*</span>
            </label>
            <Input
              id="packet-name"
              type="text"
              value={newPacketName}
              onChange={(e) => setNewPacketName(e.target.value)}
              placeholder="e.g., University Application Documents"
            />
          </div>

          {/* Description */}
          <div>
            <label htmlFor="packet-description" className="block text-label-sm text-fg mb-2">
              Description
            </label>
            <textarea
              id="packet-description"
              value={newPacketDescription}
              onChange={(e) => setNewPacketDescription(e.target.value)}
              placeholder="Brief description of this credential packet..."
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

          {/* Document Selection */}
          <div>
            <label className="block text-label-sm text-fg mb-2">
              Select Documents <span className="text-error">*</span>
            </label>
            {docsLoading ? (
              <div className="h-32 bg-surface-tertiary rounded-lg animate-pulse" />
            ) : verifiedDocuments.length > 0 ? (
              <div className="max-h-48 overflow-y-auto border border-border-light rounded-lg divide-y divide-border-light">
                {verifiedDocuments.map((doc) => (
                  <label
                    key={doc.id}
                    className={`
                      flex items-center gap-3 p-3 cursor-pointer
                      hover:bg-surface-hover transition-colors
                      ${selectedDocumentIds.includes(doc.id) ? 'bg-brand/5' : ''}
                    `}
                  >
                    <input
                      type="checkbox"
                      checked={selectedDocumentIds.includes(doc.id)}
                      onChange={() => toggleDocumentSelection(doc.id)}
                      className="w-4 h-4 rounded border-border text-brand focus:ring-brand"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-label-sm text-fg truncate">{doc.fileName}</p>
                      <p className="text-body-xs text-fg-muted capitalize">{doc.documentType.replace('_', ' ')}</p>
                    </div>
                    <Badge variant="success" size="sm">Verified</Badge>
                  </label>
                ))}
              </div>
            ) : (
              <div className="p-4 bg-surface-tertiary rounded-lg text-center">
                <p className="text-body-sm text-fg-muted">
                  No verified documents available. Upload and verify documents first.
                </p>
              </div>
            )}
            <p className="mt-1 text-body-xs text-fg-muted">
              {selectedDocumentIds.length} document(s) selected
            </p>
          </div>

          {/* Expiry Settings */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="expiry-duration" className="block text-label-sm text-fg mb-2">
                Link Expiry
              </label>
              <select
                id="expiry-duration"
                value={expiryDuration}
                onChange={(e) => setExpiryDuration(Number(e.target.value))}
                className="
                  w-full px-4 py-2.5
                  bg-surface text-fg text-body-md
                  border border-border-light rounded-lg
                  focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand
                  transition-colors
                "
              >
                {expiryOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="max-views" className="block text-label-sm text-fg mb-2">
                Max Views (Optional)
              </label>
              <Input
                id="max-views"
                type="number"
                min={1}
                value={maxViews ?? ''}
                onChange={(e) => setMaxViews(e.target.value ? Number(e.target.value) : undefined)}
                placeholder="Unlimited"
              />
            </div>
          </div>
        </div>

        <ModalFooter>
          <Button variant="secondary" onClick={() => {
            setShowCreateModal(false)
            resetCreateForm()
          }}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handleCreatePacket}
            disabled={!newPacketName.trim() || selectedDocumentIds.length === 0 || createPacket.isPending}
            loading={createPacket.isPending}
          >
            Create Packet
          </Button>
        </ModalFooter>
      </Modal>

      {/* Share Modal */}
      <Modal
        open={showShareModal}
        onClose={() => setShowShareModal(false)}
        title="Share Credential Packet"
        description={selectedPacket?.name}
      >
        {selectedPacket && (
          <div className="space-y-4">
            {selectedPacket.shareUrl ? (
              <>
                <div>
                  <label htmlFor="share-url" className="block text-label-sm text-fg mb-2">
                    Share Link
                  </label>
                  <div className="relative">
                    <input
                      id="share-url"
                      type="text"
                      value={selectedPacket.shareUrl}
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
                      onClick={() => {
                        if (selectedPacket.shareUrl) {
                          copyToClipboard(selectedPacket.shareUrl)
                        }
                      }}
                      aria-label="Copy share link"
                    >
                      <CopyIcon className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                {copyFeedback && (
                  <div className="p-3 bg-success-bg text-success text-body-sm rounded-lg animate-fade-up">
                    {copyFeedback}
                  </div>
                )}

                {selectedPacket.expiresAt && (
                  <p className="text-body-sm text-fg-muted">
                    Expires: {new Date(selectedPacket.expiresAt).toLocaleDateString()}
                  </p>
                )}

                <div className="flex items-center justify-between pt-4 border-t border-border-light">
                  <div className="text-body-sm text-fg-muted">
                    <span className="font-medium">{selectedPacket.currentViews}</span> views
                    {selectedPacket.maxViews && <span> / {selectedPacket.maxViews} max</span>}
                  </div>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => handleRevokeLink(selectedPacket.id)}
                    disabled={revokeShareLink.isPending}
                  >
                    Revoke Link
                  </Button>
                </div>
              </>
            ) : (
              <div className="text-center py-8">
                <div className="animate-spin w-8 h-8 border-2 border-brand border-t-transparent rounded-full mx-auto mb-4" />
                <p className="text-body-sm text-fg-muted">Generating share link...</p>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Analytics Modal */}
      <Modal
        open={showAnalyticsModal}
        onClose={() => setShowAnalyticsModal(false)}
        title="Packet Analytics"
        description={analyticsPacket?.name}
        size="lg"
      >
        {analyticsPacket && (
          <div className="space-y-6">
            <div className="grid grid-cols-3 gap-4">
              <div className="bg-surface-tertiary rounded-lg p-4 text-center">
                <p className="text-heading-lg text-fg">{analyticsPacket.currentViews}</p>
                <p className="text-body-sm text-fg-muted">Total Views</p>
              </div>
              <div className="bg-surface-tertiary rounded-lg p-4 text-center">
                <p className="text-heading-lg text-fg">{analyticsPacket.downloads}</p>
                <p className="text-body-sm text-fg-muted">Downloads</p>
              </div>
              <div className="bg-surface-tertiary rounded-lg p-4 text-center">
                <p className="text-heading-lg text-fg">{analyticsPacket.documents.length}</p>
                <p className="text-body-sm text-fg-muted">Documents</p>
              </div>
            </div>

            <div>
              <h4 className="text-label-md text-fg mb-3">Included Documents</h4>
              <div className="space-y-2">
                {analyticsPacket.documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-center justify-between p-3 bg-surface-tertiary rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      <DocumentIcon className="w-5 h-5 text-fg-muted" />
                      <div>
                        <p className="text-label-sm text-fg">{doc.fileName}</p>
                        <p className="text-body-xs text-fg-muted capitalize">{doc.type.replace('_', ' ')}</p>
                      </div>
                    </div>
                    <Badge variant={doc.status === 'verified' ? 'success' : 'secondary'} size="sm">
                      {doc.status}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-border-light">
              <div className="flex items-center justify-between text-body-sm text-fg-muted">
                <span>Created: {new Date(analyticsPacket.createdAt).toLocaleDateString()}</span>
                {analyticsPacket.expiresAt && (
                  <span>Expires: {new Date(analyticsPacket.expiresAt).toLocaleDateString()}</span>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

// ============================================================================
// Packet Card Component
// ============================================================================

interface PacketCardProps {
  packet: CredentialPacket
  index: number
  onShare: () => void
  onViewAnalytics: () => void
  onDelete: () => void
}

function PacketCard({ packet, index, onShare, onViewAnalytics, onDelete }: PacketCardProps) {
  return (
    <Card
      className="animate-fade-up"
      style={{ animationDelay: `${index * 30}ms` }}
      hoverable
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1 min-w-0">
          <h3 className="text-label-lg text-fg font-medium truncate">{packet.name}</h3>
          {packet.description && (
            <p className="text-body-sm text-fg-muted mt-1 line-clamp-2">{packet.description}</p>
          )}
        </div>
        <PacketStatusBadge status={packet.status} />
      </div>

      <div className="flex items-center gap-4 text-body-sm text-fg-muted mb-4">
        <span className="flex items-center gap-1">
          <DocumentIcon className="w-4 h-4" />
          {packet.documents.length} docs
        </span>
        <span className="flex items-center gap-1">
          <EyeIcon className="w-4 h-4" />
          {packet.currentViews} views
        </span>
        <span className="flex items-center gap-1">
          <DownloadIcon className="w-4 h-4" />
          {packet.downloads}
        </span>
      </div>

      {packet.expiresAt && (
        <p className="text-body-xs text-fg-muted mb-4">
          {new Date(packet.expiresAt) < new Date()
            ? 'Expired'
            : `Expires ${new Date(packet.expiresAt).toLocaleDateString()}`
          }
        </p>
      )}

      <div className="flex items-center gap-2 pt-3 border-t border-border-light">
        <Button
          variant="secondary"
          size="sm"
          onClick={onShare}
          disabled={packet.status === 'expired' || packet.status === 'revoked'}
          className="flex-1"
        >
          <ShareIcon className="w-4 h-4 mr-1" />
          Share
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={onViewAnalytics}
          aria-label="View analytics"
        >
          <ChartIcon className="w-4 h-4" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={onDelete}
          aria-label="Delete packet"
          className="text-error hover:bg-error/10"
        >
          <TrashIcon className="w-4 h-4" />
        </Button>
      </div>
    </Card>
  )
}

// ============================================================================
// Helper Components
// ============================================================================

function PacketStatusBadge({ status }: { status: CredentialPacketStatus }) {
  const config: Record<CredentialPacketStatus, { variant: 'success' | 'warning' | 'danger' | 'secondary'; label: string }> = {
    active: { variant: 'success', label: 'Active' },
    expired: { variant: 'danger', label: 'Expired' },
    revoked: { variant: 'danger', label: 'Revoked' },
    draft: { variant: 'secondary', label: 'Draft' },
  }
  const { variant, label } = config[status]
  return <Badge variant={variant} size="sm">{label}</Badge>
}

// ============================================================================
// Icons
// ============================================================================

function PlusIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
    </svg>
  )
}

function SearchIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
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

function DocumentIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
    </svg>
  )
}

function EyeIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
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

function ChartIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
    </svg>
  )
}

function TrashIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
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
