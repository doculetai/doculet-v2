/**
 * User DTOs
 *
 * Read models for user API responses.
 */

import type { UserRoleType } from '@/domain/user/value-objects/user-role'
import type { ProfileStatusType } from '@/domain/user/value-objects/profile-status'

/**
 * Full user details (for user's own profile or admin view)
 */
export interface UserDTO {
  id: string
  email: string
  phone: string | null
  role: UserRoleType
  status: ProfileStatusType
  profile: UserProfileDTO
  preferences: UserPreferencesDTO
  onboarding: OnboardingStatusDTO

  // Role-specific data
  studentData?: StudentDataDTO
  sponsorData?: SponsorDataDTO
  universityData?: UniversityDataDTO

  // Metadata
  fullName: string
  isActive: boolean
  isSuspended: boolean
  has2FA: boolean
  lastLoginAt: string | null
  createdAt: string
  updatedAt: string
}

/**
 * Summary for list views (admin)
 */
export interface UserSummaryDTO {
  id: string
  email: string
  fullName: string
  role: UserRoleType
  status: ProfileStatusType
  isOnboardingComplete: boolean
  has2FA: boolean
  lastLoginAt: string | null
  createdAt: string
}

/**
 * User profile information
 */
export interface UserProfileDTO {
  firstName: string | null
  lastName: string | null
  dateOfBirth: string | null
  nationality: string | null
  address: AddressDTO | null
  avatar: string | null
  timezone: string | null
  language: string | null
}

/**
 * Address structure
 */
export interface AddressDTO {
  street: string | null
  city: string | null
  state: string | null
  postalCode: string | null
  country: string | null
}

/**
 * User preferences/settings
 */
export interface UserPreferencesDTO {
  emailNotifications: boolean
  smsNotifications: boolean
  marketingEmails: boolean
  twoFactorEnabled: boolean
  twoFactorMethod: 'totp' | 'sms' | 'email' | null
}

/**
 * Onboarding status
 */
export interface OnboardingStatusDTO {
  completed: boolean
  currentStep: number
  totalSteps: number
  completedSteps: string[]
  nextStep: string | null
  progress: number // 0-100 percentage

  // Individual step statuses
  emailVerified: boolean
  profileCompleted: boolean
  phoneVerified: boolean
  identityVerified: boolean
  roleSpecificCompleted: boolean
  completedAt: string | null
}

/**
 * Student-specific data
 */
export interface StudentDataDTO {
  universityTarget: string | null
  programOfStudy: string | null
  intendedEnrollmentYear: number | null
  referralCode: string | null
  referredBy: string | null
}

/**
 * Sponsor-specific data
 */
export interface SponsorDataDTO {
  relationshipToStudent: string | null
  kycStatus: 'pending' | 'submitted' | 'verified' | 'rejected'
  kycVerifiedAt: string | null
  organizationName: string | null
  organizationType: 'individual' | 'company' | 'trust' | null
}

/**
 * University-specific data
 */
export interface UniversityDataDTO {
  institutionName: string
  institutionId: string | null
  department: string | null
  apiAccessEnabled: boolean
  verifiedAt: string | null
}

/**
 * User statistics (admin view)
 */
export interface UserStatisticsDTO {
  total: number
  byRole: {
    student: number
    sponsor: number
    university: number
    admin: number
  }
  byStatus: {
    pending: number
    onboarding: number
    active: number
    suspended: number
    deactivated: number
    deleted: number
  }
  activeToday: number
  newThisWeek: number
  onboardingCompletionRate: number // percentage
  twoFactorAdoptionRate: number // percentage
}
