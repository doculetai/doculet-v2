'use client'

import { useState, useEffect, useCallback, use } from 'react'
import Link from 'next/link'
import {
  Heart,
  Loader2,
  AlertTriangle,
  ArrowRight,
  ArrowLeft,
  CheckCircle,
} from 'lucide-react'

interface InvitationInfo {
  id: string
  studentName: string
  studentEmail: string
  relationship: string
  message: string | null
  invitedEmail: string
  createdAt: string
}

export default function SponsorJoinPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params)
  const [invitation, setInvitation] = useState<InvitationInfo | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [step, setStep] = useState(1) // 1: Account, 2: Profile, 3: Complete
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    firstName: '',
    lastName: '',
    phone: '',
    company: '',
    jobTitle: '',
    relationship: 'parent',
  })

  const fetchInvitation = useCallback(async () => {
    try {
      setIsLoading(true)
      const response = await fetch(`/api/student/sponsors/invitation/${token}`)
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Invalid invitation link')
      }

      if (data.success) {
        setInvitation(data.invitation)
        setFormData((prev) => ({
          ...prev,
          email: data.invitation.invitedEmail,
          relationship: data.invitation.relationship || 'parent',
        }))
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load invitation')
    } finally {
      setIsLoading(false)
    }
  }, [token])

  useEffect(() => {
    fetchInvitation()
  }, [fetchInvitation])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (step === 1) {
      if (formData.password !== formData.confirmPassword) {
        setError('Passwords do not match')
        return
      }
      if (formData.password.length < 8) {
        setError('Password must be at least 8 characters')
        return
      }
      setStep(2)
      return
    }

    if (step === 2) {
      setIsSubmitting(true)
      try {
        const response = await fetch(`/api/sponsor/join/${token}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData),
        })

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.error || 'Failed to create account')
        }

        if (data.success) {
          setStep(3)
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to create account')
      } finally {
        setIsSubmitting(false)
      }
    }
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

  if (error && !invitation) {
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
            <AlertTriangle className="w-10 h-10 text-status-error" />
          </div>
          <h1 className="text-[clamp(28px,4vw,40px)] font-light tracking-[-0.02em] text-marketing-text-primary mb-3">
            Invitation Not Found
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

  if (step === 3) {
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
            Account Created!
          </h1>
          <p className="text-[16px] text-marketing-text-muted mb-8">
            Your sponsor account has been created successfully. You can now sign in to get started.
          </p>
          <Link
            href="/login"
            className="inline-flex h-12 px-6 bg-brand-primary text-white text-[15px] font-medium rounded-[10px] hover:bg-brand-primary/90 transition-colors duration-fast ease-smooth items-center gap-2"
          >
            Sign In
            <ArrowRight className="w-4 h-4" />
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
              <Heart className="w-8 h-8 text-brand-primary" />
            </div>
            <h1 className="text-[clamp(28px,4vw,40px)] font-light tracking-[-0.02em] text-marketing-text-primary mb-2">
              Join as Sponsor
            </h1>
            <p className="text-[16px] text-marketing-text-muted">
              {step === 1
                ? 'Create your account to get started'
                : 'Complete your profile information'}
            </p>
          </div>

          {invitation && (
            <div className="bg-marketing-bg-light rounded-[12px] p-4 mb-6">
              <p className="text-[14px] text-marketing-text-muted mb-1">Invited by:</p>
              <p className="text-[16px] font-medium text-marketing-text-primary">
                {invitation.studentName}
              </p>
            </div>
          )}

          {error && (
            <div className="flex items-center gap-3 p-4 rounded-xl bg-status-error-subtle text-status-error mb-6">
              <AlertTriangle className="w-5 h-5 flex-shrink-0" />
              <p className="text-[14px]">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {step === 1 ? (
              <>
                <div>
                  <label className="block text-[14px] font-medium text-marketing-text-primary mb-2">
                    Email
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-marketing-border bg-white text-marketing-text-primary placeholder:text-marketing-text-muted focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-brand-primary transition-all duration-fast ease-smooth text-[14px]"
                    required
                    disabled
                  />
                </div>
                <div>
                  <label className="block text-[14px] font-medium text-marketing-text-primary mb-2">
                    Password
                  </label>
                  <input
                    type="password"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    placeholder="At least 8 characters"
                    className="w-full px-4 py-3 rounded-xl border border-marketing-border bg-white text-marketing-text-primary placeholder:text-marketing-text-muted focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-brand-primary transition-all duration-fast ease-smooth text-[14px]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[14px] font-medium text-marketing-text-primary mb-2">
                    Confirm Password
                  </label>
                  <input
                    type="password"
                    value={formData.confirmPassword}
                    onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-marketing-border bg-white text-marketing-text-primary placeholder:text-marketing-text-muted focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-brand-primary transition-all duration-fast ease-smooth text-[14px]"
                    required
                  />
                </div>
              </>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[14px] font-medium text-marketing-text-primary mb-2">
                      First Name
                    </label>
                    <input
                      type="text"
                      value={formData.firstName}
                      onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl border border-marketing-border bg-white text-marketing-text-primary placeholder:text-marketing-text-muted focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-brand-primary transition-all duration-fast ease-smooth text-[14px]"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[14px] font-medium text-marketing-text-primary mb-2">
                      Last Name
                    </label>
                    <input
                      type="text"
                      value={formData.lastName}
                      onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl border border-marketing-border bg-white text-marketing-text-primary placeholder:text-marketing-text-muted focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-brand-primary transition-all duration-fast ease-smooth text-[14px]"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[14px] font-medium text-marketing-text-primary mb-2">
                    Phone (Optional)
                  </label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-marketing-border bg-white text-marketing-text-primary placeholder:text-marketing-text-muted focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-brand-primary transition-all duration-fast ease-smooth text-[14px]"
                  />
                </div>
                <div>
                  <label className="block text-[14px] font-medium text-marketing-text-primary mb-2">
                    Relationship
                  </label>
                  <select
                    value={formData.relationship}
                    onChange={(e) => setFormData({ ...formData, relationship: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-marketing-border bg-white text-marketing-text-primary focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-brand-primary transition-all duration-fast ease-smooth text-[14px]"
                    required
                  >
                    <option value="parent">Parent</option>
                    <option value="guardian">Guardian</option>
                    <option value="employer">Employer</option>
                    <option value="organization">Organization</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </>
            )}

            <div className="flex items-center gap-4 pt-4">
              {step === 2 && (
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="flex items-center gap-2 text-[14px] text-marketing-text-muted hover:text-marketing-text-primary transition-colors duration-fast ease-smooth"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Back
                </button>
              )}
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex-1 px-6 py-3 bg-brand-primary text-white rounded-[10px] hover:bg-brand-primary/90 transition-colors duration-fast ease-smooth flex items-center justify-center gap-2 text-[14px] font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Creating Account...
                  </>
                ) : (
                  <>
                    {step === 1 ? 'Continue' : 'Create Account'}
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  )
}

