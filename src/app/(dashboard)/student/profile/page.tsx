'use client'

/**
 * Student Profile Page
 *
 * Comprehensive profile management with:
 * - Personal information editing
 * - Academic details
 * - Verification status overview
 * - Account settings quick access
 */

import { useState, useMemo } from 'react'
import { Button } from '@/interface/components/ui'
import { TrustScoreCard, ProgressRing } from '@/interface/components/student'
import { useUser } from '@/lib/react-query/hooks/user'
import type { UserDTO } from '@/application/user/dto'

// ============================================================================
// Types
// ============================================================================

interface StudentProfile {
  id: string
  firstName: string
  lastName: string
  email: string
  phone: string
  dateOfBirth: Date
  nationality: string
  avatar?: string
  // Academic
  university?: string
  course?: string
  yearOfStudy?: number
  studentId?: string
  // Verification
  bvnVerified: boolean
  ninVerified: boolean
  emailVerified: boolean
  phoneVerified: boolean
  // Status
  profileCompletion: number
  memberSince: Date
}

// ============================================================================
// Mock Data
// ============================================================================

const mockProfile: StudentProfile = {
  id: '1',
  firstName: 'Adaeze',
  lastName: 'Okonkwo',
  email: 'adaeze.okonkwo@student.edu.ng',
  phone: '+234 812 345 6789',
  dateOfBirth: new Date('2000-05-15'),
  nationality: 'Nigerian',
  university: 'University of Lagos',
  course: 'Computer Science',
  yearOfStudy: 3,
  studentId: 'UNI/2022/CS/1234',
  bvnVerified: true,
  ninVerified: true,
  emailVerified: true,
  phoneVerified: true,
  profileCompletion: 85,
  memberSince: new Date('2024-01-15'),
}

const mockTrustFactors = [
  { label: 'Identity Verification', score: 25, maxScore: 25, status: 'verified' as const },
  { label: 'Bank Statements', score: 20, maxScore: 25, status: 'verified' as const },
  { label: 'Academic Documents', score: 15, maxScore: 25, status: 'pending' as const },
  { label: 'Sponsor Attestation', score: 12, maxScore: 25, status: 'verified' as const },
]

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Calculate trust score from user data
 */
function calculateTrustScore(userData: UserDTO | undefined): number {
  if (!userData) return 0
  
  let score = 0
  if (userData.onboarding.identityVerified) score += 25
  if (userData.onboarding.emailVerified) score += 10
  if (userData.onboarding.phoneVerified) score += 10
  if (userData.profile.firstName && userData.profile.lastName) score += 10
  if (userData.profile.dateOfBirth) score += 5
  if (userData.studentData?.universityTarget) score += 10
  if (userData.studentData?.programOfStudy) score += 10
  // Bank statements and academic docs would need to be fetched separately
  // For now, we'll use a base score
  return Math.min(score, 100)
}

/**
 * Calculate trust factors from user data
 */
function calculateTrustFactors(userData: UserDTO | undefined): Array<{ label: string; score: number; maxScore: number; status: 'verified' | 'pending' | 'missing' }> {
  if (!userData) return mockTrustFactors
  
  return [
    {
      label: 'Identity Verification',
      score: userData.onboarding.identityVerified ? 25 : 0,
      maxScore: 25,
      status: userData.onboarding.identityVerified ? 'verified' : 'pending',
    },
    {
      label: 'Email Verification',
      score: userData.onboarding.emailVerified ? 10 : 0,
      maxScore: 10,
      status: userData.onboarding.emailVerified ? 'verified' : 'pending',
    },
    {
      label: 'Phone Verification',
      score: userData.onboarding.phoneVerified ? 10 : 0,
      maxScore: 10,
      status: userData.onboarding.phoneVerified ? 'verified' : 'pending',
    },
    {
      label: 'Profile Completion',
      score: userData.profile.firstName && userData.profile.lastName ? 10 : 0,
      maxScore: 10,
      status: userData.profile.firstName && userData.profile.lastName ? 'verified' : 'pending',
    },
    // Note: Bank Statements and Academic Documents would need separate API calls
    // For now, we'll show them as pending
    {
      label: 'Bank Statements',
      score: 0,
      maxScore: 25,
      status: 'pending',
    },
    {
      label: 'Academic Documents',
      score: 0,
      maxScore: 25,
      status: 'pending',
    },
  ]
}

// ============================================================================
// Profile Page Component
// ============================================================================

export default function StudentProfilePage() {
  const [activeTab, setActiveTab] = useState<'personal' | 'academic' | 'security'>('personal')
  
  // Fetch user profile from API
  const { data: userData, isLoading, error } = useUser()
  
  // Map API data to page format
  const profile = useMemo(() => {
    if (!userData) return mockProfile
    
    // Calculate profile completion (simplified)
    let completion = 0
    if (userData.profile.firstName) completion += 10
    if (userData.profile.lastName) completion += 10
    if (userData.profile.dateOfBirth) completion += 10
    if (userData.profile.nationality) completion += 10
    if (userData.phone) completion += 10
    if (userData.onboarding.emailVerified) completion += 10
    if (userData.onboarding.phoneVerified) completion += 10
    if (userData.onboarding.identityVerified) completion += 10
    if (userData.studentData?.universityTarget) completion += 10
    if (userData.studentData?.programOfStudy) completion += 10
    
    return {
      id: userData.id,
      firstName: userData.profile.firstName || '',
      lastName: userData.profile.lastName || '',
      email: userData.email,
      phone: userData.phone || '',
      dateOfBirth: userData.profile.dateOfBirth ? new Date(userData.profile.dateOfBirth) : new Date('2000-01-01'),
      nationality: userData.profile.nationality || '',
      avatar: userData.profile.avatar || undefined,
      university: userData.studentData?.universityTarget || undefined,
      course: userData.studentData?.programOfStudy || undefined,
      yearOfStudy: userData.studentData?.intendedEnrollmentYear || undefined,
      studentId: undefined, // Not in DTO
      bvnVerified: userData.onboarding.identityVerified,
      ninVerified: userData.onboarding.identityVerified,
      emailVerified: userData.onboarding.emailVerified,
      phoneVerified: userData.onboarding.phoneVerified,
      profileCompletion: completion,
      memberSince: new Date(userData.createdAt),
    }
  }, [userData])
  
  // Loading state
  if (isLoading) {
    return (
      <div className="max-w-5xl mx-auto space-y-8">
        <div className="text-center py-12">
          <p className="text-body-md text-fg-muted">Loading profile...</p>
        </div>
      </div>
    )
  }
  
  // Error state
  if (error) {
    return (
      <div className="max-w-5xl mx-auto space-y-8">
        <div className="text-center py-12">
          <p className="text-body-md text-error">Error loading profile. Please try again.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Header */}
      <section className="animate-fade-up">
        <h1 className="text-heading-xl text-fg">Profile Settings</h1>
        <p className="text-body-md text-fg-muted mt-1">
          Manage your personal information and verification status
        </p>
      </section>

      {/* Profile Header Card */}
      <section className="animate-fade-up" style={{ animationDelay: '50ms' }}>
        <div className="bg-surface rounded-2xl border border-border-light overflow-hidden">
          {/* Cover gradient */}
          <div className="h-32 bg-gradient-brand relative">
            <div
              className="absolute inset-0 opacity-20"
              style={{
                backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.4'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
              }}
            />
          </div>

          <div className="px-6 pb-6">
            <div className="flex flex-col sm:flex-row sm:items-end gap-4 -mt-12">
              {/* Avatar */}
              <div className="relative">
                <div className="w-24 h-24 rounded-2xl bg-surface border-4 border-surface shadow-lg flex items-center justify-center text-3xl font-semibold text-brand">
                  {profile.firstName[0]}{profile.lastName[0]}
                </div>
                <button
                  type="button"
                  className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-brand text-white flex items-center justify-center shadow-md hover:bg-brand-hover transition-colors"
                  aria-label="Change avatar"
                >
                  <CameraIcon className="w-4 h-4" />
                </button>
              </div>

              {/* Name and status */}
              <div className="flex-1 pt-4 sm:pt-0">
                <h2 className="text-heading-lg text-fg">
                  {profile.firstName} {profile.lastName}
                </h2>
                <p className="text-body-sm text-fg-muted">{profile.email}</p>
                <div className="flex items-center gap-3 mt-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-success-bg text-success text-label-xs font-medium">
                    <span className="w-1.5 h-1.5 rounded-full bg-success" />
                    Verified Student
                  </span>
                  <span className="text-label-xs text-fg-muted">
                    Member since {profile.memberSince.toLocaleDateString('en-NG', { month: 'long', year: 'numeric' })}
                  </span>
                </div>
              </div>

              {/* Profile completion */}
              <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-surface-tertiary">
                <ProgressRing
                  progress={profile.profileCompletion}
                  size="md"
                  color={profile.profileCompletion >= 80 ? 'success' : 'warning'}
                />
                <div>
                  <p className="text-label-sm text-fg font-medium">Profile Complete</p>
                  <p className="text-label-xs text-fg-muted">Add academic docs to reach 100%</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <section className="lg:col-span-2 space-y-6">
          {/* Tabs */}
          <div className="flex items-center gap-1 p-1 bg-surface-tertiary rounded-xl w-fit animate-fade-up" style={{ animationDelay: '100ms' }}>
            {(['personal', 'academic', 'security'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-2 rounded-lg text-label-sm font-medium transition-all ${
                  activeTab === tab
                    ? 'bg-surface text-fg shadow-sm'
                    : 'text-fg-muted hover:text-fg'
                }`}
              >
                {tab === 'personal' && 'Personal Info'}
                {tab === 'academic' && 'Academic'}
                {tab === 'security' && 'Security'}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div className="bg-surface rounded-xl border border-border-light p-6 animate-fade-up" style={{ animationDelay: '150ms' }}>
            {activeTab === 'personal' && (
              <PersonalInfoTab profile={profile} />
            )}
            {activeTab === 'academic' && (
              <AcademicTab profile={profile} />
            )}
            {activeTab === 'security' && (
              <SecurityTab profile={profile} />
            )}
          </div>
        </section>

        {/* Sidebar */}
        <aside className="space-y-6">
          {/* Trust Score */}
          <TrustScoreCard
            score={calculateTrustScore(userData)}
            factors={calculateTrustFactors(userData)}
            lastUpdated={userData ? new Date(userData.updatedAt) : new Date()}
            className="animate-fade-up"
            style={{ animationDelay: '100ms' } as React.CSSProperties}
          />

          {/* Quick Actions */}
          <div className="bg-surface rounded-xl border border-border-light p-5 space-y-3 animate-fade-up" style={{ animationDelay: '150ms' }}>
            <h3 className="text-label-md text-fg font-medium">Quick Actions</h3>
            <div className="space-y-2">
              <QuickActionButton
                icon={<DownloadIcon className="w-4 h-4" />}
                label="Download Profile PDF"
              />
              <QuickActionButton
                icon={<ShareIcon className="w-4 h-4" />}
                label="Share Verification Link"
              />
              <QuickActionButton
                icon={<RefreshIcon className="w-4 h-4" />}
                label="Request Re-verification"
              />
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}

// ============================================================================
// Tab Components
// ============================================================================

function PersonalInfoTab({ profile }: { profile: StudentProfile }) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-heading-sm text-fg">Personal Information</h3>
        <Button variant="secondary" size="sm">
          <EditIcon className="w-4 h-4 mr-1.5" />
          Edit
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <InfoField label="First Name" value={profile.firstName} />
        <InfoField label="Last Name" value={profile.lastName} />
        <InfoField
          label="Email Address"
          value={profile.email}
          verified={profile.emailVerified}
        />
        <InfoField
          label="Phone Number"
          value={profile.phone}
          verified={profile.phoneVerified}
        />
        <InfoField
          label="Date of Birth"
          value={profile.dateOfBirth.toLocaleDateString('en-NG', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          })}
        />
        <InfoField label="Nationality" value={profile.nationality} />
      </div>

      {/* Identity Verification */}
      <div className="pt-6 border-t border-border-light">
        <h4 className="text-label-md text-fg mb-4">Identity Verification</h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <VerificationBadge
            label="BVN Verification"
            verified={profile.bvnVerified}
            icon={<BankIcon className="w-5 h-5" />}
          />
          <VerificationBadge
            label="NIN Verification"
            verified={profile.ninVerified}
            icon={<IdCardIcon className="w-5 h-5" />}
          />
        </div>
      </div>
    </div>
  )
}

function AcademicTab({ profile }: { profile: StudentProfile }) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-heading-sm text-fg">Academic Information</h3>
        <Button variant="secondary" size="sm">
          <EditIcon className="w-4 h-4 mr-1.5" />
          Edit
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <InfoField label="University" value={profile.university || 'Not specified'} />
        <InfoField label="Course/Program" value={profile.course || 'Not specified'} />
        <InfoField label="Year of Study" value={profile.yearOfStudy?.toString() || 'Not specified'} />
        <InfoField label="Student ID" value={profile.studentId || 'Not specified'} />
      </div>

      {/* Academic Documents */}
      <div className="pt-6 border-t border-border-light">
        <h4 className="text-label-md text-fg mb-4">Academic Documents</h4>
        <div className="text-center py-8 rounded-xl border-2 border-dashed border-border-medium">
          <UploadIcon className="w-8 h-8 text-fg-muted mx-auto mb-2" />
          <p className="text-body-sm text-fg-muted mb-3">
            Upload academic transcripts, certificates, or admission letters
          </p>
          <Button variant="secondary" size="sm">
            Upload Document
          </Button>
        </div>
      </div>
    </div>
  )
}

function SecurityTab({ profile: _profile }: { profile: StudentProfile }) {
  return (
    <div className="space-y-6">
      <h3 className="text-heading-sm text-fg">Security Settings</h3>

      <div className="space-y-4">
        <div className="flex items-center justify-between p-4 rounded-xl bg-surface-tertiary">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-brand-primary-subtle flex items-center justify-center">
              <LockIcon className="w-5 h-5 text-brand" />
            </div>
            <div>
              <p className="text-body-sm text-fg font-medium">Password</p>
              <p className="text-label-xs text-fg-muted">Last changed 3 months ago</p>
            </div>
          </div>
          <Button variant="secondary" size="sm">Change</Button>
        </div>

        <div className="flex items-center justify-between p-4 rounded-xl bg-surface-tertiary">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-success-bg flex items-center justify-center">
              <ShieldIcon className="w-5 h-5 text-success" />
            </div>
            <div>
              <p className="text-body-sm text-fg font-medium">Two-Factor Authentication</p>
              <p className="text-label-xs text-success">Enabled via authenticator app</p>
            </div>
          </div>
          <Button variant="secondary" size="sm">Manage</Button>
        </div>

        <div className="flex items-center justify-between p-4 rounded-xl bg-surface-tertiary">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-surface-hover flex items-center justify-center">
              <DevicesIcon className="w-5 h-5 text-fg-muted" />
            </div>
            <div>
              <p className="text-body-sm text-fg font-medium">Active Sessions</p>
              <p className="text-label-xs text-fg-muted">2 devices currently active</p>
            </div>
          </div>
          <Button variant="secondary" size="sm">View</Button>
        </div>
      </div>

      <div className="pt-6 border-t border-border-light">
        <h4 className="text-label-md text-error mb-3">Danger Zone</h4>
        <Button variant="ghost" size="sm" className="text-error hover:bg-error-bg">
          Delete Account
        </Button>
      </div>
    </div>
  )
}

// ============================================================================
// Helper Components
// ============================================================================

function InfoField({
  label,
  value,
  verified,
}: {
  label: string
  value: string
  verified?: boolean
}) {
  return (
    <div>
      <p className="text-label-xs text-fg-muted mb-1">{label}</p>
      <div className="flex items-center gap-2">
        <p className="text-body-sm text-fg">{value}</p>
        {verified && (
          <span className="text-success" title="Verified">
            <CheckCircleIcon className="w-4 h-4" />
          </span>
        )}
      </div>
    </div>
  )
}

function VerificationBadge({
  label,
  verified,
  icon,
}: {
  label: string
  verified: boolean
  icon: React.ReactNode
}) {
  return (
    <div
      className={`flex items-center gap-3 p-4 rounded-xl border ${
        verified
          ? 'bg-success-bg border-success/20'
          : 'bg-surface-tertiary border-border-light'
      }`}
    >
      <div
        className={`w-10 h-10 rounded-full flex items-center justify-center ${
          verified ? 'bg-success/10 text-success' : 'bg-surface-hover text-fg-muted'
        }`}
      >
        {icon}
      </div>
      <div className="flex-1">
        <p className="text-body-sm text-fg font-medium">{label}</p>
        <p className={`text-label-xs ${verified ? 'text-success' : 'text-fg-muted'}`}>
          {verified ? 'Verified' : 'Not verified'}
        </p>
      </div>
      {verified && <CheckCircleIcon className="w-5 h-5 text-success" />}
    </div>
  )
}

function QuickActionButton({
  icon,
  label,
}: {
  icon: React.ReactNode
  label: string
}) {
  return (
    <button
      type="button"
      className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left hover:bg-surface-hover transition-colors group"
    >
      <span className="text-fg-muted group-hover:text-brand transition-colors">{icon}</span>
      <span className="text-body-sm text-fg group-hover:text-brand transition-colors">{label}</span>
    </button>
  )
}

// ============================================================================
// Icons
// ============================================================================

function CameraIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  )
}

function EditIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
    </svg>
  )
}

function DownloadIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
    </svg>
  )
}

function ShareIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
    </svg>
  )
}

function RefreshIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
    </svg>
  )
}

function CheckCircleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="currentColor" viewBox="0 0 20 20">
      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
    </svg>
  )
}

function UploadIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
    </svg>
  )
}

function LockIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
    </svg>
  )
}

function ShieldIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
    </svg>
  )
}

function DevicesIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
    </svg>
  )
}

function BankIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
    </svg>
  )
}

function IdCardIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.306 0 2.417.835 2.83 2M9 14a3.001 3.001 0 00-2.83 2M15 11h3m-3 4h2" />
    </svg>
  )
}
