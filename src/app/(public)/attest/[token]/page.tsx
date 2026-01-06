'use client'

import { useState, useEffect, useCallback } from 'react'
import type { FormEvent } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import {
  CheckCircle,
  User,
  DollarSign,
  Shield,
  AlertCircle,
  Loader2,
  XCircle,
} from 'lucide-react'

interface AttestationData {
  id: string
  status: string
  student: {
    name: string
    email: string
    university: string
    program: string
    startDate: string
  }
  sponsor: {
    name: string
    email: string
    relationship: string
  }
  financialDetails: {
    annualAmount: string
    duration: string
    totalCommitment: string
  }
  expiresAt: string
}

export default function AttestPage() {
  const params = useParams()
  const token = params.token as string

  const [agreed, setAgreed] = useState(false)
  const [signature, setSignature] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isCompleted, setIsCompleted] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<AttestationData | null>(null)

  const fetchAttestationData = useCallback(async () => {
    try {
      setIsLoading(true)
      const response = await fetch(`/api/public/attest/${token}`)
      const result = await response.json()

      if (!response.ok) {
        setError(result.error || 'Failed to load attestation')
        return
      }

      if (result.data?.status === 'completed') {
        setIsCompleted(true)
      }

      setData(result.data)
    } catch (err) {
      setError('Failed to load attestation data')
       
      console.error('Fetch attestation error:', err)
    } finally {
      setIsLoading(false)
    }
  }, [token])

  useEffect(() => {
    fetchAttestationData()
  }, [fetchAttestationData])

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!agreed || !signature.trim()) return

    setIsSubmitting(true)
    try {
      const response = await fetch(`/api/public/attest/${token}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ signature, agreed }),
      })

      const result = await response.json()

      if (!response.ok) {
        setError(result.error || 'Failed to submit attestation')
        setIsSubmitting(false)
        return
      }

      setIsCompleted(true)
    } catch (err) {
      setError('Failed to submit attestation')
      console.error('Submit attestation error:', err)
    } finally {
      setIsSubmitting(false)
    }
  }

  // Loading state
  if (isLoading) {
    return (
      <div className="min-h-screen bg-marketing-bg-light flex items-center justify-center p-6">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-brand-primary mx-auto mb-4" />
          <p className="text-marketing-text-muted">Loading attestation...</p>
        </div>
      </div>
    )
  }

  // Error state
  if (error || !data) {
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
            {error?.includes('expired') ? 'Link Expired' : 'Attestation Not Found'}
          </h1>
          <p className="text-[16px] text-marketing-text-muted mb-8">
            {error || 'This attestation link is invalid or has expired. Please contact the student to request a new link.'}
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

  // Completed state
  if (isCompleted) {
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
          <div className="w-20 h-20 bg-status-success-subtle rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-10 h-10 text-status-success" />
          </div>
          <h1 className="text-[clamp(28px,4vw,40px)] font-light tracking-[-0.02em] text-marketing-text-primary mb-3">
            Attestation Complete
          </h1>
          <p className="text-[16px] text-marketing-text-muted mb-8">
            Your attestation has been successfully submitted. The student will be notified.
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

  return (
    <div className="min-h-screen bg-marketing-bg-light">
      <header className="bg-white border-b border-marketing-border">
        <div className="max-w-[1200px] mx-auto px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link href="/" className="text-[20px] font-semibold text-marketing-text-primary">
            Doculet
          </Link>
        </div>
      </header>

      <main className="max-w-[800px] mx-auto px-6 py-12">
        <div className="bg-white rounded-[12px] border border-marketing-border shadow-sm p-8">
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-brand-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <Shield className="w-8 h-8 text-brand-primary" />
            </div>
            <h1 className="text-[clamp(28px,4vw,40px)] font-light tracking-[-0.02em] text-marketing-text-primary mb-2">
              Financial Attestation
            </h1>
            <p className="text-[16px] text-marketing-text-muted">
              Please review and sign the financial attestation below
            </p>
          </div>

          {/* Student Info */}
          <div className="bg-marketing-bg-light rounded-[12px] p-6 mb-6">
            <h2 className="text-[18px] font-medium text-marketing-text-primary mb-4 flex items-center gap-2">
              <User className="w-5 h-5" />
              Student Information
            </h2>
            <div className="space-y-3 text-[14px]">
              <div>
                <span className="text-marketing-text-muted">Name:</span>{' '}
                <span className="text-marketing-text-primary font-medium">{data.student.name}</span>
              </div>
              <div>
                <span className="text-marketing-text-muted">University:</span>{' '}
                <span className="text-marketing-text-primary font-medium">{data.student.university}</span>
              </div>
              <div>
                <span className="text-marketing-text-muted">Program:</span>{' '}
                <span className="text-marketing-text-primary font-medium">{data.student.program}</span>
              </div>
            </div>
          </div>

          {/* Financial Details */}
          <div className="bg-marketing-bg-light rounded-[12px] p-6 mb-6">
            <h2 className="text-[18px] font-medium text-marketing-text-primary mb-4 flex items-center gap-2">
              <DollarSign className="w-5 h-5" />
              Financial Commitment
            </h2>
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <p className="text-[12px] text-marketing-text-muted mb-1">Annual Amount</p>
                <p className="text-[18px] font-medium text-marketing-text-primary">
                  {data.financialDetails.annualAmount}
                </p>
              </div>
              <div>
                <p className="text-[12px] text-marketing-text-muted mb-1">Duration</p>
                <p className="text-[18px] font-medium text-marketing-text-primary">
                  {data.financialDetails.duration}
                </p>
              </div>
              <div>
                <p className="text-[12px] text-marketing-text-muted mb-1">Total</p>
                <p className="text-[18px] font-medium text-marketing-text-primary">
                  {data.financialDetails.totalCommitment}
                </p>
              </div>
            </div>
          </div>

          {/* Signature Form */}
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-[14px] font-medium text-marketing-text-primary mb-2">
                Full Name (Signature)
              </label>
              <input
                type="text"
                value={signature}
                onChange={(e) => setSignature(e.target.value)}
                placeholder="Enter your full name"
                className="w-full px-4 py-3 rounded-xl border border-marketing-border bg-white text-marketing-text-primary placeholder:text-marketing-text-muted focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-brand-primary transition-all duration-fast ease-smooth text-[14px]"
                required
              />
            </div>

            <div className="flex items-start gap-3">
              <input
                type="checkbox"
                id="agree"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="mt-1 w-4 h-4 rounded border-marketing-border text-brand-primary focus:ring-brand-primary"
                required
              />
              <label htmlFor="agree" className="text-[14px] text-marketing-text-primary">
                I agree to the financial commitment outlined above and understand that this attestation
                will be used for university application purposes.
              </label>
            </div>

            {error && (
              <div className="flex items-center gap-3 p-4 rounded-xl bg-status-error-subtle text-status-error">
                <AlertCircle className="w-5 h-5 flex-shrink-0" />
                <p className="text-[14px]">{error}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting || !agreed || !signature.trim()}
              className="w-full px-6 py-3 bg-brand-primary text-white rounded-[10px] hover:bg-brand-primary/90 transition-colors duration-fast ease-smooth flex items-center justify-center gap-2 text-[14px] font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <CheckCircle className="w-4 h-4" />
                  Sign Attestation
                </>
              )}
            </button>
          </form>
        </div>
      </main>
    </div>
  )
}

