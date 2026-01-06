'use client'

/**
 * Verification Status Page
 *
 * Public verification status checker with detailed error explanations.
 * Shows full verification details on success.
 */

import { useState, useEffect, use } from 'react'
import Link from 'next/link'
import { Button, Input } from '@/interface/components/ui'

// ============================================================================
// TYPES
// ============================================================================

type VerificationStatus = 'verified' | 'expired' | 'revoked' | 'not_found' | 'invalid_format'

interface VerificationResult {
  status: VerificationStatus
  documentType?: string
  holderName?: string
  issuedBy?: string
  issuedDate?: Date
  expiryDate?: Date
  verificationId?: string
  trustScore?: number
  errorDetails?: {
    title: string
    description: string
    suggestion: string
  }
}

interface VerificationAPIResponse {
  success: boolean
  data?: {
    status: VerificationStatus
    documentType?: string
    holderName?: string
    issuedBy?: string
    issuedDate?: string
    expiryDate?: string
    verificationId?: string
    trustScore?: number
    errorDetails?: {
      title: string
      description: string
      suggestion: string
    }
  }
  error?: string
}

// ============================================================================
// COMPONENTS
// ============================================================================

function VerificationForm({
  initialCode,
  onVerify,
}: {
  initialCode?: string
  onVerify: (code: string) => void
}) {
  const [code, setCode] = useState(initialCode || '')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (code.trim()) {
      onVerify(code.trim().toUpperCase())
    }
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-md mx-auto">
      <div className="flex gap-3">
        <Input
          type="text"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="Enter verification code"
          className="flex-1 font-mono text-center text-lg tracking-wider"
        />
        <Button type="submit" size="lg">
          Verify
        </Button>
      </div>
      <p className="mt-3 text-xs text-fg-muted text-center">
        Enter the verification code from the document or certificate
      </p>
    </form>
  )
}

function SuccessResult({ result }: { result: VerificationResult }) {
  return (
    <div className="max-w-2xl mx-auto">
      {/* Success banner */}
      <div className="bg-emerald-500 text-white rounded-t-2xl p-8 text-center">
        <div className="h-20 w-20 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg className="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h2 className="text-2xl font-bold mb-2">Verification Successful</h2>
        <p className="text-white/80">This document has been verified as authentic</p>
      </div>

      {/* Details */}
      <div className="bg-surface border border-border-light border-t-0 rounded-b-2xl p-8">
        <div className="space-y-6">
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <div className="text-sm text-fg-muted mb-1">Document Type</div>
              <div className="font-semibold text-fg">{result.documentType}</div>
            </div>
            <div>
              <div className="text-sm text-fg-muted mb-1">Holder Name</div>
              <div className="font-semibold text-fg">{result.holderName}</div>
            </div>
            <div>
              <div className="text-sm text-fg-muted mb-1">Verified By</div>
              <div className="font-semibold text-fg">{result.issuedBy}</div>
            </div>
            <div>
              <div className="text-sm text-fg-muted mb-1">Verification Date</div>
              <div className="font-semibold text-fg">
                {result.issuedDate?.toLocaleDateString('en-NG', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </div>
            </div>
          </div>

          {/* Trust score */}
          {result.trustScore && (
            <div className="pt-6 border-t border-border-light">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-fg">Trust Score</span>
                <span className="text-lg font-bold text-emerald-600">{result.trustScore}%</span>
              </div>
              <div className="h-3 bg-surface-cream rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-emerald-400 to-emerald-500 rounded-full transition-all duration-500"
                  style={{ width: `${result.trustScore}%` }}
                />
              </div>
            </div>
          )}

          {/* Verification ID */}
          <div className="pt-6 border-t border-border-light">
            <div className="flex items-center justify-between bg-surface-cream rounded-xl p-4">
              <div>
                <div className="text-xs text-fg-muted mb-1">Verification ID</div>
                <code className="font-mono text-fg">{result.verificationId}</code>
              </div>
              <Button variant="ghost" size="sm">
                Copy
              </Button>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-3 pt-4">
            <Link href={`/certificate/${result.verificationId}`} className="flex-1">
              <Button fullWidth variant="secondary">
                View Full Certificate
              </Button>
            </Link>
            <Button fullWidth className="flex-1">
              Download Report
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

function ErrorResult({ result }: { result: VerificationResult }) {
  const errorConfig = {
    expired: {
      icon: '⌛',
      color: 'bg-amber-500',
      textColor: 'text-amber-700',
      bgColor: 'bg-amber-50',
    },
    revoked: {
      icon: '🚫',
      color: 'bg-red-500',
      textColor: 'text-red-700',
      bgColor: 'bg-red-50',
    },
    not_found: {
      icon: '❓',
      color: 'bg-zinc-500',
      textColor: 'text-zinc-700',
      bgColor: 'bg-zinc-50',
    },
    invalid_format: {
      icon: '⚠️',
      color: 'bg-orange-500',
      textColor: 'text-orange-700',
      bgColor: 'bg-orange-50',
    },
    verified: {
      icon: '✓',
      color: 'bg-emerald-500',
      textColor: 'text-emerald-700',
      bgColor: 'bg-emerald-50',
    },
  }

  const config = errorConfig[result.status]

  return (
    <div className="max-w-2xl mx-auto">
      {/* Error banner */}
      <div className={`${config.color} text-white rounded-t-2xl p-8 text-center`}>
        <div className="text-5xl mb-4">{config.icon}</div>
        <h2 className="text-2xl font-bold mb-2">
          {result.errorDetails?.title || 'Verification Failed'}
        </h2>
      </div>

      {/* Details */}
      <div className="bg-surface border border-border-light border-t-0 rounded-b-2xl p-8">
        {/* Error explanation */}
        <div className={`${config.bgColor} ${config.textColor} rounded-xl p-6 mb-6`}>
          <h3 className="font-semibold mb-2">What happened?</h3>
          <p className="text-sm opacity-90">
            {result.errorDetails?.description || 'The verification code you entered could not be found in our system.'}
          </p>
        </div>

        {/* Document info if available */}
        {result.documentType && (
          <div className="bg-surface-cream rounded-xl p-4 mb-6">
            <div className="grid md:grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-fg-muted">Document Type:</span>
                <span className="ml-2 font-medium text-fg">{result.documentType}</span>
              </div>
              {result.holderName && (
                <div>
                  <span className="text-fg-muted">Holder:</span>
                  <span className="ml-2 font-medium text-fg">{result.holderName}</span>
                </div>
              )}
              {result.expiryDate && (
                <div>
                  <span className="text-fg-muted">Expired:</span>
                  <span className="ml-2 font-medium text-fg">
                    {result.expiryDate.toLocaleDateString('en-NG', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Suggestion */}
        <div className="border border-border-light rounded-xl p-6">
          <h3 className="font-semibold text-fg mb-2 flex items-center gap-2">
            <svg className="h-5 w-5 text-brand" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            What you can do
          </h3>
          <p className="text-sm text-fg-muted">
            {result.errorDetails?.suggestion || 'Double-check the code and try again, or contact the document holder for a valid verification code.'}
          </p>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-3 mt-6">
          <Button fullWidth variant="secondary" onClick={() => window.location.reload()}>
            Try Another Code
          </Button>
          <Link href="/contact" className="flex-1">
            <Button fullWidth>
              Contact Support
            </Button>
          </Link>
        </div>
      </div>
    </div>
  )
}

function NotFoundResult() {
  return (
    <div className="max-w-2xl mx-auto">
      <div className="bg-zinc-500 text-white rounded-t-2xl p-8 text-center">
        <div className="text-5xl mb-4">🔍</div>
        <h2 className="text-2xl font-bold mb-2">Document Not Found</h2>
      </div>

      <div className="bg-surface border border-border-light border-t-0 rounded-b-2xl p-8">
        <div className="bg-zinc-50 text-zinc-700 rounded-xl p-6 mb-6">
          <h3 className="font-semibold mb-2">What happened?</h3>
          <p className="text-sm opacity-90">
            We couldn&apos;t find any document matching this verification code in our system.
            This could mean the code was entered incorrectly or the document hasn&apos;t been
            verified through Doculet.
          </p>
        </div>

        <div className="border border-border-light rounded-xl p-6">
          <h3 className="font-semibold text-fg mb-3">Possible reasons:</h3>
          <ul className="space-y-2 text-sm text-fg-muted">
            <li className="flex items-start gap-2">
              <span className="text-fg-disabled mt-0.5">•</span>
              The verification code may have been entered incorrectly
            </li>
            <li className="flex items-start gap-2">
              <span className="text-fg-disabled mt-0.5">•</span>
              The document may not have been verified through Doculet
            </li>
            <li className="flex items-start gap-2">
              <span className="text-fg-disabled mt-0.5">•</span>
              The verification record may have been permanently deleted
            </li>
          </ul>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 mt-6">
          <Button fullWidth variant="secondary" onClick={() => window.location.reload()}>
            Try Another Code
          </Button>
          <Link href="/contact" className="flex-1">
            <Button fullWidth>
              Report Issue
            </Button>
          </Link>
        </div>
      </div>
    </div>
  )
}

// ============================================================================
// PAGE
// ============================================================================

export default function VerifyPage({
  params,
}: {
  params: Promise<{ code: string }>
}) {
  const { code: initialCode } = use(params)
  const [result, setResult] = useState<VerificationResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [searchedCode, setSearchedCode] = useState<string | null>(null)

  const handleVerify = async (code: string) => {
    setLoading(true)
    setSearchedCode(code)

    try {
      // Call the verification API
      const response = await fetch(`/api/v2/public/verify/${encodeURIComponent(code)}`)
      const data: VerificationAPIResponse = await response.json()

      if (data.success && data.data) {
        // Map API response to VerificationResult
        const apiResult = data.data
        setResult({
          status: apiResult.status,
          documentType: apiResult.documentType,
          holderName: apiResult.holderName,
          issuedBy: apiResult.issuedBy,
          issuedDate: apiResult.issuedDate ? new Date(apiResult.issuedDate) : undefined,
          expiryDate: apiResult.expiryDate ? new Date(apiResult.expiryDate) : undefined,
          verificationId: apiResult.verificationId,
          trustScore: apiResult.trustScore,
          errorDetails: apiResult.errorDetails,
        })
      } else {
        setResult({
          status: 'not_found',
          errorDetails: {
            title: 'Verification Failed',
            description: data.error || 'We couldn\'t verify this code.',
            suggestion: 'Double-check the code and try again.',
          },
        })
      }
    } catch (err) {
      console.error('Verification API call failed:', err)
      setResult({
        status: 'not_found',
        errorDetails: {
          title: 'Service Unavailable',
          description: 'Unable to connect to the verification service.',
          suggestion: 'Please try again in a few moments.',
        },
      })
    }

    setLoading(false)
  }

  // Auto-verify if code is in URL
  useEffect(() => {
    if (initialCode && initialCode !== 'new') {
      // Using void to explicitly handle the promise
      void (async () => {
        await handleVerify(initialCode.toUpperCase())
      })()
    }
  }, [initialCode])

  return (
    <div className="py-12">
      <div className="mx-auto max-w-4xl px-6">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-brand/10 text-brand rounded-full text-sm font-medium mb-6">
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
            Document Verification
          </div>
          <h1 className="text-display-md text-fg mb-4">Verify a Document</h1>
          <p className="text-lg text-fg-muted max-w-xl mx-auto">
            Enter the verification code from any Doculet-verified document to
            check its authenticity and view verification details.
          </p>
        </div>

        {/* Verification form */}
        {!loading && !result && (
          <VerificationForm
            initialCode={initialCode === 'new' ? '' : initialCode}
            onVerify={handleVerify}
          />
        )}

        {/* Loading state */}
        {loading && (
          <div className="text-center py-16">
            <div className="animate-spin h-12 w-12 border-4 border-brand border-t-transparent rounded-full mx-auto mb-4" />
            <p className="text-fg-muted">Verifying document...</p>
            <p className="text-sm text-fg-disabled mt-2">Code: {searchedCode}</p>
          </div>
        )}

        {/* Results */}
        {!loading && result && (
          <div className="mt-8">
            {result.status === 'verified' ? (
              <SuccessResult result={result} />
            ) : result.status === 'not_found' ? (
              <NotFoundResult />
            ) : (
              <ErrorResult result={result} />
            )}

            {/* New search */}
            <div className="mt-12">
              <div className="text-center text-sm text-fg-muted mb-4">
                Verify another document
              </div>
              <VerificationForm onVerify={handleVerify} />
            </div>
          </div>
        )}

        {/* Help text */}
        <div className="mt-16 bg-surface-cream rounded-2xl p-6 text-center">
          <h3 className="font-semibold text-fg mb-2">Need Help?</h3>
          <p className="text-sm text-fg-muted mb-4">
            Verification codes are found on Doculet-verified documents and certificates.
            They typically start with &quot;VER-&quot; or &quot;CERT-&quot; followed by numbers.
          </p>
          <Link href="/contact">
            <Button variant="secondary" size="sm">
              Contact Support
            </Button>
          </Link>
        </div>
      </div>
    </div>
  )
}
