'use client'

/**
 * Referral Program Page
 *
 * Student referral program with:
 * - Unique referral code/link (copyable)
 * - Number of successful referrals
 * - Rewards earned (credits)
 * - List of referred users (name, status, reward)
 * - Share buttons (WhatsApp, Twitter, email)
 */

import { useState, useMemo, useCallback } from 'react'
import { Button, Badge, Card, Modal, ModalFooter } from '@/interface/components/ui'
import { EmptyState } from '@/interface/components/student'
import {
  useReferralStats,
  useReferrals,
  useShareReferralEmail,
  type ReferralFilters,
} from '@/lib/react-query/hooks/index'

// ============================================================================
// Types
// ============================================================================

// Referral status type (not exported from hooks)
type ReferralStatus = 'qualified' | 'signed_up' | 'pending' | 'expired'

type FilterStatus = 'all' | ReferralStatus

// ============================================================================
// Filter Options
// ============================================================================

const statusFilters: { value: FilterStatus; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'qualified', label: 'Qualified' },
  { value: 'signed_up', label: 'Signed Up' },
  { value: 'pending', label: 'Pending' },
  { value: 'expired', label: 'Expired' },
]

// ============================================================================
// Referrals Page Component
// ============================================================================

export default function ReferralsPage() {
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all')
  const [page, setPage] = useState(1)
  const [showEmailModal, setShowEmailModal] = useState(false)
  const [emailAddresses, setEmailAddresses] = useState('')
  const [emailMessage, setEmailMessage] = useState('')
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null)

  // Build filters for API
  const filters: ReferralFilters = useMemo(() => {
    const f: ReferralFilters = {}
    if (statusFilter !== 'all') f.status = statusFilter
    return f
  }, [statusFilter])

  // Fetch data
  const { data: stats, isLoading: statsLoading, error: statsError } = useReferralStats()
  const { data: referralsData, isLoading: referralsLoading, error: referralsError } = useReferrals(filters, page, 10)
  const shareEmail = useShareReferralEmail()

  const referrals = referralsData?.items ?? []
  const hasMore = referralsData?.hasMore ?? false

  // Copy to clipboard
  const copyToClipboard = useCallback(async (text: string, type: 'code' | 'link') => {
    try {
      await navigator.clipboard.writeText(text)
      setCopyFeedback(type === 'code' ? 'Code copied!' : 'Link copied!')
      setTimeout(() => setCopyFeedback(null), 2000)
    } catch {
      setCopyFeedback('Failed to copy')
      setTimeout(() => setCopyFeedback(null), 2000)
    }
  }, [])

  // Share via WhatsApp
  const shareViaWhatsApp = useCallback(() => {
    const referralLink = stats?.referralLink
    if (!referralLink) return
    const message = encodeURIComponent(
      `Join Doculet using my referral link and get started with document verification! ${referralLink}`
    )
    window.open(`https://wa.me/?text=${message}`, '_blank', 'noopener,noreferrer')
  }, [stats])

  // Share via Twitter
  const shareViaTwitter = useCallback(() => {
    const referralLink = stats?.referralLink
    if (!referralLink) return
    const text = encodeURIComponent(
      'Join me on Doculet for secure document verification!'
    )
    const url = encodeURIComponent(referralLink)
    window.open(`https://twitter.com/intent/tweet?text=${text}&url=${url}`, '_blank', 'noopener,noreferrer')
  }, [stats])

  // Handle email share
  const handleEmailShare = async () => {
    const emails = emailAddresses
      .split(/[,\n]/)
      .map((e) => e.trim())
      .filter((e) => e.length > 0)

    if (emails.length === 0) return

    try {
      await shareEmail.mutateAsync({ emails, message: emailMessage || undefined })
      setShowEmailModal(false)
      setEmailAddresses('')
      setEmailMessage('')
    } catch (error) {
      console.error('Failed to send referral emails:', error)
    }
  }

  // Loading state
  const isLoading = statsLoading || referralsLoading
  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="h-8 w-48 bg-surface-raised rounded animate-pulse" />
            <div className="h-5 w-64 bg-surface-raised rounded animate-pulse mt-2" />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-28 bg-surface-raised rounded-xl animate-pulse" />
          ))}
        </div>
        <div className="h-40 bg-surface-raised rounded-xl animate-pulse" />
        <div className="h-64 bg-surface-raised rounded-xl animate-pulse" />
      </div>
    )
  }

  // Error state
  if (statsError || referralsError) {
    return (
      <div className="py-16 text-center">
        <div className="w-16 h-16 bg-danger/10 rounded-full flex items-center justify-center mx-auto mb-4">
          <ExclamationIcon className="w-8 h-8 text-danger" />
        </div>
        <h3 className="text-heading-md text-fg mb-2">Failed to load referral data</h3>
        <p className="text-body-md text-fg-muted mb-6">
          {(statsError || referralsError) instanceof Error
            ? (statsError || referralsError)?.message
            : 'An unexpected error occurred'}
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
          <h1 className="text-heading-xl text-fg">Referral Program</h1>
          <p className="text-body-md text-fg-muted mt-1">
            Invite friends and earn credits for each successful referral
          </p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-label-sm text-fg-muted">Total Referrals</p>
              <p className="text-heading-lg text-fg mt-1">{stats?.totalReferrals ?? 0}</p>
            </div>
            <div className="p-2 bg-brand/10 rounded-lg">
              <UsersIcon className="w-5 h-5 text-brand" />
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-label-sm text-fg-muted">Successful</p>
              <p className="text-heading-lg text-success mt-1">{stats?.successfulReferrals ?? 0}</p>
            </div>
            <div className="p-2 bg-success/10 rounded-lg">
              <CheckCircleIcon className="w-5 h-5 text-success" />
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-label-sm text-fg-muted">Pending</p>
              <p className="text-heading-lg text-warning mt-1">{stats?.pendingReferrals ?? 0}</p>
            </div>
            <div className="p-2 bg-warning/10 rounded-lg">
              <ClockIcon className="w-5 h-5 text-warning" />
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-label-sm text-fg-muted">Credits Earned</p>
              <p className="text-heading-lg text-brand mt-1">{formatCredits(stats?.totalCreditsEarned ?? 0)}</p>
            </div>
            <div className="p-2 bg-brand/10 rounded-lg">
              <CurrencyIcon className="w-5 h-5 text-brand" />
            </div>
          </div>
        </Card>
      </div>

      {/* Referral Code & Share Section */}
      <Card className="p-6">
        <h2 className="text-heading-md text-fg mb-4">Your Referral Link</h2>

        {/* Referral Code */}
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="flex-1">
            <label htmlFor="referral-code" className="block text-label-sm text-fg-muted mb-2">
              Referral Code
            </label>
            <div className="relative">
              <input
                id="referral-code"
                type="text"
                value={stats?.referralCode ?? ''}
                readOnly
                className="
                  w-full px-4 py-3 pr-24
                  bg-surface-tertiary text-fg text-heading-sm font-mono
                  border border-border-light rounded-xl
                  focus:outline-none
                "
                aria-describedby="referral-code-help"
              />
              <Button
                variant="secondary"
                size="sm"
                className="absolute right-2 top-1/2 -translate-y-1/2"
                onClick={() => copyToClipboard(stats?.referralCode ?? '', 'code')}
                aria-label="Copy referral code"
              >
                <CopyIcon className="w-4 h-4" />
              </Button>
            </div>
          </div>

          <div className="flex-1">
            <label htmlFor="referral-link" className="block text-label-sm text-fg-muted mb-2">
              Referral Link
            </label>
            <div className="relative">
              <input
                id="referral-link"
                type="text"
                value={stats?.referralLink ?? ''}
                readOnly
                className="
                  w-full px-4 py-3 pr-24
                  bg-surface-tertiary text-fg text-body-sm
                  border border-border-light rounded-xl
                  focus:outline-none truncate
                "
                aria-describedby="referral-link-help"
              />
              <Button
                variant="secondary"
                size="sm"
                className="absolute right-2 top-1/2 -translate-y-1/2"
                onClick={() => copyToClipboard(stats?.referralLink ?? '', 'link')}
                aria-label="Copy referral link"
              >
                <CopyIcon className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>

        {/* Copy Feedback */}
        {copyFeedback && (
          <div className="mb-4 p-3 bg-success-bg text-success text-body-sm rounded-lg animate-fade-up">
            {copyFeedback}
          </div>
        )}

        {/* Share Buttons */}
        <div className="flex flex-wrap gap-3">
          <Button
            variant="secondary"
            onClick={shareViaWhatsApp}
            className="flex items-center gap-2"
            aria-label="Share via WhatsApp"
          >
            <WhatsAppIcon className="w-5 h-5 text-[#25D366]" />
            WhatsApp
          </Button>

          <Button
            variant="secondary"
            onClick={shareViaTwitter}
            className="flex items-center gap-2"
            aria-label="Share via Twitter"
          >
            <TwitterIcon className="w-5 h-5 text-[#1DA1F2]" />
            Twitter
          </Button>

          <Button
            variant="secondary"
            onClick={() => setShowEmailModal(true)}
            className="flex items-center gap-2"
            aria-label="Share via email"
          >
            <EmailIcon className="w-5 h-5 text-fg-muted" />
            Email
          </Button>
        </div>
      </Card>

      {/* Referred Users Section */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-heading-md text-fg">Referred Users</h2>

          {/* Filter Tabs */}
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
                  px-3 py-1.5 text-label-sm font-medium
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

        {/* Referrals List */}
        {referrals.length > 0 ? (
          <>
            <Card className="overflow-hidden" padding="none">
              <div className="overflow-x-auto">
                <table className="w-full" role="table">
                  <thead className="bg-surface-tertiary border-b border-border-light">
                    <tr>
                      <th scope="col" className="px-4 py-3 text-left text-label-sm font-medium text-fg-muted">
                        Name
                      </th>
                      <th scope="col" className="px-4 py-3 text-left text-label-sm font-medium text-fg-muted">
                        Status
                      </th>
                      <th scope="col" className="px-4 py-3 text-left text-label-sm font-medium text-fg-muted">
                        Signed Up
                      </th>
                      <th scope="col" className="px-4 py-3 text-right text-label-sm font-medium text-fg-muted">
                        Reward
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-light">
                    {referrals.map((referral, index) => (
                      <tr
                        key={referral.id}
                        className="hover:bg-surface-hover transition-colors animate-fade-up"
                        style={{ animationDelay: `${index * 30}ms` }}
                      >
                        <td className="px-4 py-3">
                          <div>
                            <p className="text-label-md text-fg">{referral.name}</p>
                            <p className="text-body-xs text-fg-muted">{referral.email}</p>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={referral.status} />
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-body-sm text-fg-muted">
                            {formatDate(new Date(referral.signedUpAt))}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <span className={`text-label-md font-medium ${
                              referral.rewardStatus === 'credited' ? 'text-success' : 'text-fg-muted'
                            }`}>
                              {formatCredits(referral.rewardAmount)}
                            </span>
                            <RewardStatusBadge status={referral.rewardStatus} />
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            {/* Pagination */}
            <div className="flex items-center justify-between mt-4">
              <p className="text-body-sm text-fg-muted">
                Showing {referrals.length} of {referralsData?.total ?? 0} referrals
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
        ) : (
          <EmptyState
            variant="generic"
            title="No referrals yet"
            description="Share your referral link with friends to start earning credits. You'll earn rewards when they sign up and complete verification."
            actionLabel="Copy referral link"
            onAction={() => copyToClipboard(stats?.referralLink ?? '', 'link')}
          />
        )}
      </section>

      {/* Email Share Modal */}
      <Modal
        open={showEmailModal}
        onClose={() => setShowEmailModal(false)}
        title="Share via Email"
        description="Send your referral link to friends via email"
      >
        <div className="space-y-4">
          <div>
            <label htmlFor="email-addresses" className="block text-label-sm text-fg mb-2">
              Email Addresses
            </label>
            <textarea
              id="email-addresses"
              value={emailAddresses}
              onChange={(e) => setEmailAddresses(e.target.value)}
              placeholder="Enter email addresses (comma or newline separated)"
              rows={3}
              className="
                w-full px-4 py-3
                bg-surface text-fg text-body-md
                border border-border-light rounded-lg
                placeholder:text-fg-placeholder
                focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand
                transition-colors resize-none
              "
              aria-describedby="email-addresses-help"
            />
            <p id="email-addresses-help" className="mt-1 text-body-xs text-fg-muted">
              Separate multiple emails with commas or new lines
            </p>
          </div>

          <div>
            <label htmlFor="email-message" className="block text-label-sm text-fg mb-2">
              Personal Message (Optional)
            </label>
            <textarea
              id="email-message"
              value={emailMessage}
              onChange={(e) => setEmailMessage(e.target.value)}
              placeholder="Add a personal message to your invitation..."
              rows={3}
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

        <ModalFooter>
          <Button variant="secondary" onClick={() => setShowEmailModal(false)}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handleEmailShare}
            disabled={!emailAddresses.trim() || shareEmail.isPending}
            loading={shareEmail.isPending}
          >
            Send Invitations
          </Button>
        </ModalFooter>
      </Modal>
    </div>
  )
}

// ============================================================================
// Helper Components
// ============================================================================

function StatusBadge({ status }: { status: ReferralStatus }) {
  const config: Record<ReferralStatus, { variant: 'success' | 'warning' | 'secondary' | 'danger'; label: string }> = {
    qualified: { variant: 'success', label: 'Qualified' },
    signed_up: { variant: 'warning', label: 'Signed Up' },
    pending: { variant: 'secondary', label: 'Pending' },
    expired: { variant: 'danger', label: 'Expired' },
  }
  const { variant, label } = config[status]
  return <Badge variant={variant} size="sm">{label}</Badge>
}

function RewardStatusBadge({ status }: { status: 'pending' | 'credited' | 'expired' }) {
  const config: Record<typeof status, { variant: 'success' | 'warning' | 'danger'; label: string }> = {
    credited: { variant: 'success', label: 'Credited' },
    pending: { variant: 'warning', label: 'Pending' },
    expired: { variant: 'danger', label: 'Expired' },
  }
  const { variant, label } = config[status]
  return <Badge variant={variant} size="sm">{label}</Badge>
}

// ============================================================================
// Helpers
// ============================================================================

function formatCredits(amount: number): string {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}

function formatDate(date: Date): string {
  return date.toLocaleDateString('en-NG', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

// ============================================================================
// Icons
// ============================================================================

function UsersIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
    </svg>
  )
}

function CheckCircleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  )
}

function ClockIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  )
}

function CurrencyIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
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

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="currentColor" viewBox="0 0 24 24">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  )
}

function TwitterIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="currentColor" viewBox="0 0 24 24">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  )
}

function EmailIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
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
