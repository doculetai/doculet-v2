'use client'

/**
 * Share Link Access Page
 *
 * Password-protected document viewer with redacted preview.
 * Shows blurred preview until password is entered correctly.
 */

import { useState, useEffect, use } from 'react'
import { Button, Input } from '@/interface/components/ui'

// ============================================================================
// TYPES
// ============================================================================

interface SharedDocument {
  id: string
  name: string
  type: string
  sharedBy: string
  expiresAt?: Date
  passwordProtected: boolean
  accessCount: number
  maxAccess?: number
}

interface ShareLinkAPIResponse {
  success: boolean
  data?: {
    documentId: string
    documentName: string | null
    documentType: string
    sharedBy: string
    expiresAt: string | null
    passwordProtected: boolean
    accessCount: number
    maxAccess: number | null
    showVerificationBadge: boolean
    showTrustScore: boolean
    showDocumentDetails: boolean
    isAuthenticated?: boolean
  }
  error?: string
}

// ============================================================================
// COMPONENTS
// ============================================================================

function RedactedPreview() {
  return (
    <div className="relative bg-surface rounded-2xl border border-border-light overflow-hidden">
      {/* Blurred document preview */}
      <div className="relative h-[500px] bg-gradient-to-br from-zinc-100 to-zinc-200 filter blur-md">
        {/* Fake document structure */}
        <div className="absolute inset-8 space-y-6">
          <div className="h-8 w-48 bg-zinc-400/50 rounded" />
          <div className="h-4 w-full bg-zinc-300/50 rounded" />
          <div className="h-4 w-3/4 bg-zinc-300/50 rounded" />
          <div className="h-4 w-5/6 bg-zinc-300/50 rounded" />
          <div className="mt-8 h-32 w-full bg-zinc-300/30 rounded" />
          <div className="h-4 w-full bg-zinc-300/50 rounded" />
          <div className="h-4 w-2/3 bg-zinc-300/50 rounded" />
        </div>
      </div>

      {/* Overlay */}
      <div className="absolute inset-0 bg-white/60 backdrop-blur-sm flex items-center justify-center">
        <div className="text-center p-8">
          <div className="h-16 w-16 bg-brand/10 text-brand rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-fg mb-2">Password Protected</h3>
          <p className="text-sm text-fg-muted max-w-xs">
            Enter the password provided by the document owner to view this document.
          </p>
        </div>
      </div>
    </div>
  )
}

function DocumentPreview() {
  return (
    <div className="bg-surface rounded-2xl border border-border-light overflow-hidden">
      {/* Document header */}
      <div className="bg-brand/5 border-b border-border-light p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 bg-brand/10 text-brand rounded-lg flex items-center justify-center">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <div>
            <div className="font-semibold text-fg">Academic Transcript</div>
            <div className="text-sm text-fg-muted">University of Lagos</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="ghost">
            <svg className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Download
          </Button>
          <Button size="sm" variant="ghost">
            <svg className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
            </svg>
            Print
          </Button>
        </div>
      </div>

      {/* Document content (mock) */}
      <div className="p-8 min-h-[500px] bg-white">
        <div className="max-w-2xl mx-auto space-y-6">
          {/* Header */}
          <div className="text-center border-b border-border-light pb-6">
            <div className="text-2xl font-bold text-fg mb-2">University of Lagos</div>
            <div className="text-lg text-fg-muted">Official Academic Transcript</div>
          </div>

          {/* Student Info */}
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-fg-muted">Student Name:</span>
              <span className="ml-2 font-medium text-fg">Adebayo Ogundimu</span>
            </div>
            <div>
              <span className="text-fg-muted">Matric Number:</span>
              <span className="ml-2 font-medium text-fg">190401234</span>
            </div>
            <div>
              <span className="text-fg-muted">Faculty:</span>
              <span className="ml-2 font-medium text-fg">Engineering</span>
            </div>
            <div>
              <span className="text-fg-muted">Department:</span>
              <span className="ml-2 font-medium text-fg">Computer Engineering</span>
            </div>
          </div>

          {/* Grades Table */}
          <div className="border border-border-light rounded-lg overflow-hidden mt-8">
            <table className="w-full text-sm">
              <thead className="bg-surface-cream">
                <tr>
                  <th className="px-4 py-3 text-left font-medium text-fg">Course Code</th>
                  <th className="px-4 py-3 text-left font-medium text-fg">Course Title</th>
                  <th className="px-4 py-3 text-center font-medium text-fg">Units</th>
                  <th className="px-4 py-3 text-center font-medium text-fg">Grade</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-light">
                <tr>
                  <td className="px-4 py-3 text-fg-muted">CPE 501</td>
                  <td className="px-4 py-3 text-fg">Digital Signal Processing</td>
                  <td className="px-4 py-3 text-center text-fg">3</td>
                  <td className="px-4 py-3 text-center font-medium text-emerald-600">A</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 text-fg-muted">CPE 503</td>
                  <td className="px-4 py-3 text-fg">Computer Architecture</td>
                  <td className="px-4 py-3 text-center text-fg">3</td>
                  <td className="px-4 py-3 text-center font-medium text-emerald-600">A</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 text-fg-muted">CPE 505</td>
                  <td className="px-4 py-3 text-fg">Microprocessor Systems</td>
                  <td className="px-4 py-3 text-center text-fg">3</td>
                  <td className="px-4 py-3 text-center font-medium text-blue-600">B</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Verification badge */}
          <div className="flex items-center justify-center pt-8 border-t border-border-light">
            <div className="flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-700 rounded-full">
              <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 5.225-3.34 9.67-8 11.317C5.34 16.67 2 12.225 2 7c0-.682.057-1.35.166-2.001zm11.541 3.708a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <span className="text-sm font-medium">Verified by Doculet</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function PasswordForm({
  onSuccess,
  document,
  token,
}: {
  onSuccess: () => void
  document: SharedDocument
  token: string
}) {
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      // Validate password with API
      const response = await fetch(`/api/v2/public/share/${token}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      })
      const data: ShareLinkAPIResponse = await response.json()

      if (data.success) {
        onSuccess()
      } else {
        setError(data.error || 'Incorrect password. Please try again.')
      }
    } catch (err) {
      console.error('Password validation failed:', err)
      setError('Failed to verify password. Please try again.')
    }

    setLoading(false)
  }

  return (
    <div className="mx-auto max-w-md">
      <div className="bg-surface rounded-2xl border border-border-light p-8">
        <div className="text-center mb-8">
          <div className="h-16 w-16 bg-brand/10 text-brand rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
          <h2 className="text-xl font-bold text-fg mb-2">Enter Password</h2>
          <p className="text-sm text-fg-muted">
            This document is password protected. Enter the password to view.
          </p>
        </div>

        {/* Document info */}
        <div className="bg-surface-cream rounded-xl p-4 mb-6">
          <div className="text-sm text-fg-muted mb-1">Document</div>
          <div className="font-medium text-fg">{document.name}</div>
          <div className="text-xs text-fg-muted mt-2">Shared by {document.sharedBy}</div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="password" className="block text-sm font-medium text-fg mb-2">
              Password
            </label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className={error ? 'border-error' : ''}
            />
            {error && (
              <p className="mt-2 text-sm text-error">{error}</p>
            )}
          </div>

          <Button
            type="submit"
            fullWidth
            size="lg"
            loading={loading}
            loadingText="Verifying..."
          >
            Access Document
          </Button>
        </form>

      </div>
    </div>
  )
}

// ============================================================================
// PAGE
// ============================================================================

export default function SharePage({
  params,
}: {
  params: Promise<{ token: string }>
}) {
  const { token } = use(params)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [document, setDocument] = useState<SharedDocument | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Fetch share link data on mount
  useEffect(() => {
    async function fetchShareLink() {
      try {
        const response = await fetch(`/api/v2/public/share/${token}`)
        const data: ShareLinkAPIResponse = await response.json()

        if (!data.success || !data.data) {
          setError(data.error || 'Share link not found or has expired')
          setLoading(false)
          return
        }

        // Map API response to SharedDocument
        const apiData = data.data
        setDocument({
          id: apiData.documentId,
          name: apiData.documentName || 'Shared Document',
          type: apiData.documentType,
          sharedBy: apiData.sharedBy,
          expiresAt: apiData.expiresAt ? new Date(apiData.expiresAt) : undefined,
          passwordProtected: apiData.passwordProtected,
          accessCount: apiData.accessCount,
          maxAccess: apiData.maxAccess ?? undefined,
        })
        setLoading(false)
      } catch (err) {
        console.error('Failed to fetch share link:', err)
        setError('Failed to load shared document. Please try again.')
        setLoading(false)
      }
    }

    fetchShareLink()
  }, [token])

  // Handle successful password authentication
  const handleAuthSuccess = async () => {
    setIsAuthenticated(true)
    // Refresh document data with authenticated details
    try {
      const response = await fetch(`/api/v2/public/share/${token}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}), // Password already validated
      })
      const data: ShareLinkAPIResponse = await response.json()
      if (data.success && data.data) {
        setDocument(prev => prev ? {
          ...prev,
          name: data.data?.documentName || prev.name,
          accessCount: data.data?.accessCount ?? prev.accessCount,
        } : prev)
      }
    } catch (err) {
      console.error('Failed to record access:', err)
    }
  }

  // Loading state
  if (loading) {
    return (
      <div className="py-12">
        <div className="mx-auto max-w-4xl px-6">
          <div className="text-center">
            <div className="animate-spin h-12 w-12 border-4 border-brand border-t-transparent rounded-full mx-auto mb-4" />
            <p className="text-fg-muted">Loading shared document...</p>
          </div>
        </div>
      </div>
    )
  }

  // Error state
  if (error || !document) {
    return (
      <div className="py-12">
        <div className="mx-auto max-w-4xl px-6">
          <div className="text-center">
            <div className="h-16 w-16 bg-error/10 text-error rounded-full flex items-center justify-center mx-auto mb-6">
              <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-fg mb-2">Share Link Not Found</h2>
            <p className="text-fg-muted max-w-md mx-auto">
              {error || 'This share link may have expired, been revoked, or does not exist.'}
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="py-12">
      <div className="mx-auto max-w-4xl px-6">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-brand/10 text-brand rounded-full text-sm font-medium mb-6">
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
            </svg>
            Shared Document
          </div>
          <h1 className="text-display-md text-fg mb-4">{document.name}</h1>
          <div className="flex items-center justify-center gap-6 text-sm text-fg-muted">
            <span>Shared by {document.sharedBy}</span>
            {document.expiresAt && (
              <span>
                Expires {document.expiresAt.toLocaleDateString('en-NG', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })}
              </span>
            )}
          </div>
        </div>

        {/* Content */}
        {document.passwordProtected && !isAuthenticated ? (
          <div className="grid lg:grid-cols-2 gap-8 items-start">
            <RedactedPreview />
            <PasswordForm
              document={document}
              token={token}
              onSuccess={handleAuthSuccess}
            />
          </div>
        ) : (
          <DocumentPreview />
        )}

        {/* Access info */}
        {document.maxAccess && (
          <div className="mt-8 text-center text-sm text-fg-muted">
            This document has been accessed {document.accessCount} of {document.maxAccess} times
          </div>
        )}
      </div>
    </div>
  )
}
