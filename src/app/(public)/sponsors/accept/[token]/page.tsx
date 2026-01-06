'use client'

import { useState, useEffect, useCallback, use } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  UserPlus,
  CheckCircle,
  XCircle,
  Loader2,
  AlertTriangle,
} from 'lucide-react'

interface Invitation {
  id: string
  status: string
  sponsorName: string
  sponsorEmail: string
  relationship: string
  message: string | null
  invitedEmail: string
  createdAt: string
  alreadyProcessed: boolean
}

export default function AcceptInvitationPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params)
  const router = useRouter()
  const [invitation, setInvitation] = useState<Invitation | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchInvitation = useCallback(async () => {
    try {
      setIsLoading(true)
      setError(null)
      const response = await fetch(`/api/sponsor/invitations/${token}`)
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to load invitation')
      }

      if (data.success) {
        setInvitation(data.invitation)
      }
    } catch (_err) {
      setError(_err instanceof Error ? _err.message : 'Failed to load invitation')
    } finally {
      setIsLoading(false)
    }
  }, [token])

  useEffect(() => {
    fetchInvitation()
  }, [fetchInvitation])

  const handleResponse = async (action: 'accept' | 'decline') => {
    try {
      setIsProcessing(true)
      const response = await fetch(`/api/sponsor/invitations/${token}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      })
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to process invitation')
      }

      if (data.success) {
        router.push(data.redirectTo || '/student/dashboard')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to process invitation')
    } finally {
      setIsProcessing(false)
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    })
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-marketing-bg-light flex items-center justify-center p-6">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-brand-primary mx-auto mb-4" />
          <p className="text-marketing-text-muted">Loading invitation...</p>
        </div>
      </div>
    )
  }

  if (error || !invitation) {
    return (
      <div className="min-h-screen bg-marketing-bg-light">
        <header className="bg-white border-b border-marketing-border">
          <div className="max-w-[1200px] mx-auto px-6 lg:px-8 h-16 flex items-center justify-between">
            <Link href="/" className="text-[20px] font-semibold text-marketing-text-primary">
              Doculet
            </Link>
          </div>
        </header>
        <main className="max-w-[600px] mx-auto px-6 py-20 text-center">
          <div className="w-20 h-20 bg-status-error-subtle rounded-full flex items-center justify-center mx-auto mb-6">
            <XCircle className="w-10 h-10 text-status-error" />
          </div>
          <h1 className="text-[clamp(28px,4vw,40px)] font-light tracking-[-0.02em] text-marketing-text-primary mb-3">
            Invitation Not Found
          </h1>
          <p className="text-[16px] text-marketing-text-muted mb-8">
            {error || 'This invitation link is invalid or has expired.'}
          </p>
          <Link
            href="/"
            className="inline-flex h-12 px-6 bg-brand-primary text-white text-[15px] font-medium rounded-[10px] hover:bg-brand-primary/90 transition-colors duration-fast ease-smooth items-center"
          >
            Return Home
          </Link>
        </main>
      </div>
    )
  }

  if (invitation.alreadyProcessed) {
    return (
      <div className="min-h-screen bg-marketing-bg-light">
        <header className="bg-white border-b border-marketing-border">
          <div className="max-w-[1200px] mx-auto px-6 lg:px-8 h-16 flex items-center justify-between">
            <Link href="/" className="text-[20px] font-semibold text-marketing-text-primary">
              Doculet
            </Link>
          </div>
        </header>
        <main className="max-w-[600px] mx-auto px-6 py-20 text-center">
          <div className="w-20 h-20 bg-status-warning-subtle rounded-full flex items-center justify-center mx-auto mb-6">
            <AlertTriangle className="w-10 h-10 text-status-warning" />
          </div>
          <h1 className="text-[clamp(28px,4vw,40px)] font-light tracking-[-0.02em] text-marketing-text-primary mb-3">
            Already Processed
          </h1>
          <p className="text-[16px] text-marketing-text-muted mb-8">
            This invitation has already been {invitation.status === 'accepted' ? 'accepted' : 'declined'}.
          </p>
          <Link
            href="/login"
            className="inline-flex h-12 px-6 bg-brand-primary text-white text-[15px] font-medium rounded-[10px] hover:bg-brand-primary/90 transition-colors duration-fast ease-smooth items-center"
          >
            Sign In
          </Link>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-marketing-bg-light">
      <header className="bg-white border-b border-marketing-border">
        <div className="max-w-[1200px] mx-auto px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link href="/" className="text-[20px] font-semibold text-marketing-text-primary">
            Doculet
          </Link>
        </div>
      </header>

      <main className="max-w-[600px] mx-auto px-6 py-12">
        <div className="bg-white rounded-[12px] border border-marketing-border shadow-sm p-8">
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-brand-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <UserPlus className="w-8 h-8 text-brand-primary" />
            </div>
            <h1 className="text-[clamp(28px,4vw,40px)] font-light tracking-[-0.02em] text-marketing-text-primary mb-2">
              Sponsor Invitation
            </h1>
            <p className="text-[16px] text-marketing-text-muted">
              You've been invited to become a sponsor
            </p>
          </div>

          {/* Invitation Details */}
          <div className="bg-marketing-bg-light rounded-[12px] p-6 mb-6">
            <div className="space-y-4 text-[14px]">
              <div>
                <span className="text-marketing-text-muted">Invited by:</span>{' '}
                <span className="text-marketing-text-primary font-medium">{invitation.sponsorName}</span>
              </div>
              <div>
                <span className="text-marketing-text-muted">Relationship:</span>{' '}
                <span className="text-marketing-text-primary font-medium capitalize">
                  {invitation.relationship}
                </span>
              </div>
              <div>
                <span className="text-marketing-text-muted">Invited on:</span>{' '}
                <span className="text-marketing-text-primary font-medium">
                  {formatDate(invitation.createdAt)}
                </span>
              </div>
              {invitation.message && (
                <div className="pt-4 border-t border-marketing-border">
                  <p className="text-marketing-text-muted mb-2">Message:</p>
                  <p className="text-marketing-text-primary">{invitation.message}</p>
                </div>
              )}
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-3 p-4 rounded-xl bg-status-error-subtle text-status-error mb-6">
              <AlertTriangle className="w-5 h-5 flex-shrink-0" />
              <p className="text-[14px]">{error}</p>
            </div>
          )}

          {/* Actions */}
          <div className="space-y-3">
            <button
              onClick={() => handleResponse('accept')}
              disabled={isProcessing}
              className="w-full px-6 py-3 bg-brand-primary text-white rounded-[10px] hover:bg-brand-primary/90 transition-colors duration-fast ease-smooth flex items-center justify-center gap-2 text-[14px] font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <CheckCircle className="w-4 h-4" />
                  Accept Invitation
                </>
              )}
            </button>

            <button
              onClick={() => handleResponse('decline')}
              disabled={isProcessing}
              className="w-full px-6 py-3 bg-white border border-marketing-border text-marketing-text-primary rounded-[10px] hover:bg-marketing-bg-light transition-colors duration-fast ease-smooth flex items-center justify-center gap-2 text-[14px] font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <XCircle className="w-4 h-4" />
              Decline
            </button>
          </div>
        </div>
      </main>
    </div>
  )
}

