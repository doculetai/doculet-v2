'use client'

/**
 * Certificate View Page
 *
 * Public document certificate display with full audit trail.
 * Shows verification steps, digital signatures, and hashes.
 * Supports print and PDF download.
 */

import { useState, useEffect, use } from 'react'
import { Button } from '@/interface/components/ui'

// ============================================================================
// TYPES
// ============================================================================

interface VerificationStep {
  id: string
  name: string
  status: 'passed' | 'failed' | 'pending'
  timestamp: Date
  details: string
  signature?: string
}

interface CertificateData {
  id: string
  documentType: string
  documentName: string
  holderName: string
  holderEmail?: string
  issuedBy: string
  issuedDate: Date
  expiryDate?: Date
  status: 'verified' | 'pending' | 'expired' | 'revoked'
  trustScore: number
  verificationSteps: VerificationStep[]
  documentHash: string
  certificateHash: string
}

interface CertificateAPIResponse {
  success: boolean
  data?: {
    id: string
    documentType: string
    documentName: string
    holderName: string
    holderEmail?: string
    issuedBy: string
    issuedDate: string
    expiryDate?: string
    status: 'verified' | 'pending' | 'expired' | 'revoked'
    trustScore: number
    riskLevel: string
    verificationSteps: Array<{
      id: string
      name: string
      status: 'passed' | 'failed' | 'pending'
      timestamp: string
      details: string
      signature?: string
    }>
    documentHash: string
    certificateHash: string
  }
  error?: string
}

// ============================================================================
// COMPONENTS
// ============================================================================

function CertificateHeader({ certificate }: { certificate: CertificateData }) {
  const statusConfig = {
    verified: { label: 'Verified', color: 'bg-emerald-500', icon: '✓' },
    pending: { label: 'Pending', color: 'bg-amber-500', icon: '⏳' },
    expired: { label: 'Expired', color: 'bg-zinc-500', icon: '⌛' },
    revoked: { label: 'Revoked', color: 'bg-red-500', icon: '✗' },
  }

  const status = statusConfig[certificate.status]

  return (
    <div className="bg-gradient-to-br from-[#021845] via-[#053195] to-[#042878] text-white py-16 px-6">
      <div className="mx-auto max-w-4xl">
        {/* Status Badge */}
        <div className="flex items-center justify-center mb-8">
          <div className={`flex items-center gap-3 px-6 py-3 ${status.color} rounded-full shadow-lg`}>
            <span className="text-2xl">{status.icon}</span>
            <span className="text-lg font-semibold">{status.label}</span>
          </div>
        </div>

        {/* Certificate ID */}
        <div className="text-center mb-8">
          <div className="text-sm text-white/60 uppercase tracking-wider mb-2">Certificate ID</div>
          <div className="text-2xl font-mono font-bold">{certificate.id}</div>
        </div>

        {/* Main Info */}
        <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-2xl p-8">
          <div className="text-center mb-6">
            <div className="text-sm text-white/60 mb-2">Document Type</div>
            <div className="text-xl font-semibold">{certificate.documentType}</div>
          </div>

          <div className="grid md:grid-cols-2 gap-6 pt-6 border-t border-white/20">
            <div>
              <div className="text-sm text-white/60 mb-1">Holder Name</div>
              <div className="font-semibold">{certificate.holderName}</div>
            </div>
            <div>
              <div className="text-sm text-white/60 mb-1">Verified By</div>
              <div className="font-semibold">{certificate.issuedBy}</div>
            </div>
            <div>
              <div className="text-sm text-white/60 mb-1">Verification Date</div>
              <div className="font-semibold">
                {certificate.issuedDate.toLocaleDateString('en-NG', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </div>
            </div>
            <div>
              <div className="text-sm text-white/60 mb-1">Trust Score</div>
              <div className="flex items-center gap-2">
                <div className="flex-1 h-2 bg-white/20 rounded-full overflow-hidden max-w-32">
                  <div
                    className="h-full bg-emerald-400 rounded-full"
                    style={{ width: `${certificate.trustScore}%` }}
                  />
                </div>
                <span className="font-bold text-emerald-400">{certificate.trustScore}%</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function AuditTrail({ steps }: { steps: VerificationStep[] }) {
  return (
    <div className="bg-surface rounded-2xl border border-border-light p-8">
      <h2 className="text-heading-lg text-fg mb-6 flex items-center gap-3">
        <svg className="h-6 w-6 text-brand" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
        </svg>
        Verification Audit Trail
      </h2>

      <div className="space-y-4">
        {steps.map((step, index) => (
          <div
            key={step.id}
            className="relative pl-8 pb-6 last:pb-0"
          >
            {/* Timeline line */}
            {index < steps.length - 1 && (
              <div className="absolute left-[11px] top-6 bottom-0 w-0.5 bg-border-light" />
            )}

            {/* Status dot */}
            <div className={`absolute left-0 top-1 h-6 w-6 rounded-full flex items-center justify-center ${
              step.status === 'passed'
                ? 'bg-emerald-100 text-emerald-600'
                : step.status === 'failed'
                ? 'bg-red-100 text-red-600'
                : 'bg-amber-100 text-amber-600'
            }`}>
              {step.status === 'passed' ? (
                <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              ) : step.status === 'failed' ? (
                <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
              ) : (
                <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
                </svg>
              )}
            </div>

            {/* Content */}
            <div className="ml-4">
              <div className="flex items-center justify-between mb-1">
                <h3 className="font-semibold text-fg">{step.name}</h3>
                <span className="text-xs text-fg-muted">
                  {step.timestamp.toLocaleTimeString('en-NG', {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                  })}
                </span>
              </div>
              <p className="text-sm text-fg-muted mb-2">{step.details}</p>
              {step.signature && (
                <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-surface-cream rounded-lg">
                  <svg className="h-4 w-4 text-brand" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                  </svg>
                  <code className="text-xs font-mono text-fg-muted">{step.signature}</code>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function DocumentHashes({ certificate }: { certificate: CertificateData }) {
  return (
    <div className="bg-surface rounded-2xl border border-border-light p-8">
      <h2 className="text-heading-lg text-fg mb-6 flex items-center gap-3">
        <svg className="h-6 w-6 text-brand" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
        </svg>
        Cryptographic Signatures
      </h2>

      <div className="space-y-4">
        <div className="p-4 bg-surface-cream rounded-xl">
          <div className="text-sm text-fg-muted mb-2">Document Hash</div>
          <code className="text-sm font-mono text-fg break-all">{certificate.documentHash}</code>
        </div>
        <div className="p-4 bg-surface-cream rounded-xl">
          <div className="text-sm text-fg-muted mb-2">Certificate Hash</div>
          <code className="text-sm font-mono text-fg break-all">{certificate.certificateHash}</code>
        </div>
      </div>

      <p className="mt-4 text-xs text-fg-muted">
        These cryptographic hashes ensure the integrity of the document and certificate.
        Any modification to the original will produce a different hash.
      </p>
    </div>
  )
}

function ActionButtons() {
  const handlePrint = () => {
    window.print()
  }

  const handleDownload = () => {
    // In production, this would generate a PDF
    alert('PDF download would be triggered here')
  }

  return (
    <div className="flex flex-col sm:flex-row gap-4 justify-center print:hidden">
      <Button
        size="lg"
        onClick={handlePrint}
        className="gap-2"
      >
        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
        </svg>
        Print Certificate
      </Button>
      <Button
        size="lg"
        variant="secondary"
        onClick={handleDownload}
        className="gap-2"
      >
        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
        </svg>
        Download PDF
      </Button>
    </div>
  )
}

// ============================================================================
// PAGE
// ============================================================================

export default function CertificatePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = use(params)
  const [certificate, setCertificate] = useState<CertificateData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function fetchCertificate() {
      try {
        const response = await fetch(`/api/v2/public/certificate/${encodeURIComponent(id)}`)
        const data: CertificateAPIResponse = await response.json()

        if (data.success && data.data) {
          // Map API response to CertificateData
          const apiData = data.data
          setCertificate({
            id: apiData.id,
            documentType: apiData.documentType,
            documentName: apiData.documentName,
            holderName: apiData.holderName,
            holderEmail: apiData.holderEmail,
            issuedBy: apiData.issuedBy,
            issuedDate: new Date(apiData.issuedDate),
            expiryDate: apiData.expiryDate ? new Date(apiData.expiryDate) : undefined,
            status: apiData.status,
            trustScore: apiData.trustScore,
            verificationSteps: apiData.verificationSteps.map(step => ({
              ...step,
              timestamp: new Date(step.timestamp),
            })),
            documentHash: apiData.documentHash,
            certificateHash: apiData.certificateHash,
          })
        } else {
          setError(data.error || 'Certificate not found')
        }
      } catch (err) {
        console.error('Failed to fetch certificate:', err)
        setError('Failed to load certificate. Please try again.')
      }
      setLoading(false)
    }

    fetchCertificate()
  }, [id])

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin h-12 w-12 border-4 border-brand border-t-transparent rounded-full mx-auto mb-4" />
          <p className="text-fg-muted">Loading certificate...</p>
        </div>
      </div>
    )
  }

  if (!certificate || error) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-center max-w-md mx-auto px-6">
          <div className="h-16 w-16 bg-error/10 text-error rounded-full flex items-center justify-center mx-auto mb-6">
            <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-fg mb-2">Certificate Not Found</h2>
          <p className="text-fg-muted">{error || 'The certificate you\'re looking for doesn\'t exist or has been removed.'}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="pb-20">
      <CertificateHeader certificate={certificate} />

      <div className="mx-auto max-w-4xl px-6 py-12 space-y-8">
        <ActionButtons />
        <AuditTrail steps={certificate.verificationSteps} />
        <DocumentHashes certificate={certificate} />
      </div>
    </div>
  )
}
