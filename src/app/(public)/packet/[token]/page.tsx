'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import {
  Package,
  FileText,
  Shield,
  ShieldCheck,
  Lock,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Loader2,
} from 'lucide-react'

interface PacketDocument {
  id: string
  type: string
  fileName: string
  status: string
  verification: {
    tier: number
    trustScore: number
    bankVerified: boolean
    identityVerified: boolean
    verifiedAt: string
  } | null
}

interface PacketData {
  id: string
  name: string
  description?: string
  documentCount: number
  totalBalance?: number
  verificationTier?: number
  trustScore?: number
  viewCount: number
  createdAt: string
  expiresAt?: string
  owner: { name: string }
  documents: PacketDocument[]
}

type ViewState = 'loading' | 'password_required' | 'viewing' | 'error'

const tierLabels: Record<number, string> = {
  1: 'AI Verified',
  2: 'Bank Confirmed',
  3: 'Fully Verified',
}

export default function PacketViewPage() {
  const params = useParams()
  const token = params.token as string

  const [viewState, setViewState] = useState<ViewState>('loading')
  const [packet, setPacket] = useState<PacketData | null>(null)
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isVerifying, setIsVerifying] = useState(false)

  useEffect(() => {
    async function fetchPacket() {
      try {
        const res = await fetch(`/api/public/packet/${token}`)
        const data = await res.json()

        if (!res.ok) {
          if (res.status === 401) {
            setViewState('password_required')
            return
          }
          setError(data.error || 'Failed to load packet')
          setViewState('error')
          return
        }

        setPacket(data.packet)
        setViewState('viewing')
      } catch (_err) {
        setError('Failed to load packet')
        setViewState('error')
      }
    }

    fetchPacket()
  }, [token])

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsVerifying(true)
    setError(null)

    try {
      const res = await fetch(`/api/public/packet/${token}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Invalid password')
        setIsVerifying(false)
        return
      }

      setPacket(data.packet)
      setViewState('viewing')
    } catch (_err) {
      setError('Failed to verify password')
    } finally {
      setIsVerifying(false)
    }
  }

  if (viewState === 'loading') {
    return (
      <div className="min-h-screen bg-marketing-bg-light flex items-center justify-center p-6">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-brand-primary mx-auto mb-4" />
          <p className="text-marketing-text-muted">Loading packet...</p>
        </div>
      </div>
    )
  }

  if (viewState === 'error') {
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
            Packet Not Found
          </h1>
          <p className="text-[16px] text-marketing-text-muted mb-8">{error}</p>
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

  if (viewState === 'password_required') {
    return (
      <div className="min-h-screen bg-marketing-bg-light">
        <header className="bg-white border-b border-marketing-border">
          <div className="max-w-[1200px] mx-auto px-6 lg:px-8 h-16 flex items-center justify-between">
            <Link href="/" className="text-[20px] font-semibold text-marketing-text-primary">
              Doculet
            </Link>
          </div>
        </header>
        <main className="max-w-[500px] mx-auto px-6 py-20">
          <div className="bg-white rounded-[12px] border border-marketing-border shadow-sm p-8">
            <div className="text-center mb-8">
              <div className="w-16 h-16 bg-brand-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <Lock className="w-8 h-8 text-brand-primary" />
              </div>
              <h1 className="text-[clamp(28px,4vw,40px)] font-light tracking-[-0.02em] text-marketing-text-primary mb-2">
                Password Required
              </h1>
              <p className="text-[16px] text-marketing-text-muted">
                This packet is password protected. Please enter the password to continue.
              </p>
            </div>

            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              <div>
                <label className="block text-[14px] font-medium text-marketing-text-primary mb-2">
                  Password
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter packet password"
                  className="w-full px-4 py-3 rounded-xl border border-marketing-border bg-white text-marketing-text-primary placeholder:text-marketing-text-muted focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-brand-primary transition-all duration-fast ease-smooth text-[14px]"
                  required
                  autoFocus
                />
              </div>

              {error && (
                <div className="flex items-center gap-3 p-4 rounded-xl bg-status-error-subtle text-status-error">
                  <AlertTriangle className="w-5 h-5 flex-shrink-0" />
                  <p className="text-[14px]">{error}</p>
                </div>
              )}

              <button
                type="submit"
                disabled={isVerifying || !password.trim()}
                className="w-full px-6 py-3 bg-brand-primary text-white rounded-[10px] hover:bg-brand-primary/90 transition-colors duration-fast ease-smooth flex items-center justify-center gap-2 text-[14px] font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isVerifying ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Verifying...
                  </>
                ) : (
                  <>
                    <Shield className="w-4 h-4" />
                    Unlock Packet
                  </>
                )}
              </button>
            </form>
          </div>
        </main>
      </div>
    )
  }

  if (!packet) return null

  return (
    <div className="min-h-screen bg-marketing-bg-light">
      <header className="bg-white border-b border-marketing-border">
        <div className="max-w-[1200px] mx-auto px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link href="/" className="text-[20px] font-semibold text-marketing-text-primary">
            Doculet
          </Link>
        </div>
      </header>

      <main className="max-w-[1000px] mx-auto px-6 py-12">
        {/* Header */}
        <div className="bg-white rounded-[12px] border border-marketing-border shadow-sm p-8 mb-6">
          <div className="flex items-start justify-between mb-6">
            <div>
              <div className="flex items-center gap-2 text-[14px] text-marketing-text-muted mb-2">
                <Package className="w-4 h-4" />
                Document Packet
              </div>
              <h1 className="text-[clamp(28px,4vw,40px)] font-light tracking-[-0.02em] text-marketing-text-primary mb-2">
                {packet.name}
              </h1>
              {packet.description && (
                <p className="text-[16px] text-marketing-text-muted">{packet.description}</p>
              )}
            </div>
            {packet.verificationTier && (
              <div className="text-right">
                <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-brand-primary/10 text-brand-primary rounded-full text-[12px] font-medium">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {tierLabels[packet.verificationTier]}
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-3 gap-4 pt-6 border-t border-marketing-border">
            <div>
              <p className="text-[12px] text-marketing-text-muted mb-1">Documents</p>
              <p className="text-[18px] font-medium text-marketing-text-primary">
                {packet.documentCount}
              </p>
            </div>
            <div>
              <p className="text-[12px] text-marketing-text-muted mb-1">Trust Score</p>
              <p className="text-[18px] font-medium text-marketing-text-primary">
                {packet.trustScore || 'N/A'}/100
              </p>
            </div>
            <div>
              <p className="text-[12px] text-marketing-text-muted mb-1">Views</p>
              <p className="text-[18px] font-medium text-marketing-text-primary">
                {packet.viewCount}
              </p>
            </div>
          </div>
        </div>

        {/* Documents */}
        <div className="bg-white rounded-[12px] border border-marketing-border shadow-sm p-8">
          <h2 className="text-[18px] font-medium text-marketing-text-primary mb-6 flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Documents ({packet.documents.length})
          </h2>

          <div className="space-y-4">
            {packet.documents.map((doc) => (
              <div
                key={doc.id}
                className="flex items-center justify-between p-4 bg-marketing-bg-light rounded-xl border border-marketing-border"
              >
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-brand-primary/10 rounded-lg flex items-center justify-center">
                    <FileText className="w-5 h-5 text-brand-primary" />
                  </div>
                  <div>
                    <p className="text-[14px] font-medium text-marketing-text-primary">
                      {doc.fileName}
                    </p>
                    <p className="text-[12px] text-marketing-text-muted">{doc.type}</p>
                  </div>
                </div>
                {doc.verification && (
                  <div className="flex items-center gap-2">
                    {doc.verification.bankVerified && (
                      <div className="w-6 h-6 bg-status-success rounded-full flex items-center justify-center">
                        <CheckCircle className="w-4 h-4 text-white" />
                      </div>
                    )}
                    <span className="text-[12px] text-marketing-text-muted">
                      {tierLabels[doc.verification.tier]}
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  )
}

