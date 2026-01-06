/**
 * User Query Mappers
 *
 * Convert domain entities to DTOs for query responses.
 */

import type { User, StudentData, SponsorData, UniversityData } from '@/domain/user/aggregates/user'
import type {
  UserDTO,
  UserSummaryDTO,
  UserProfileDTO,
  UserPreferencesDTO,
  OnboardingStatusDTO,
  StudentDataDTO,
  SponsorDataDTO,
  UniversityDataDTO,
} from '../dto'

/**
 * Define onboarding steps per role
 */
const ONBOARDING_STEPS = {
  common: ['email_verification', 'profile_completion'],
  student: ['university_target', 'program_selection'],
  sponsor: ['kyc_verification', 'relationship_setup'],
  university: ['institution_setup'],
  admin: [],
}

/**
 * Map User aggregate to full DTO
 */
export function mapUserToDTO(user: User): UserDTO {
  return {
    id: user.id.value,
    email: user.email.value,
    phone: user.phone?.value ?? null,
    role: user.role.value,
    status: user.status.value,
    profile: mapProfileToDTO(user),
    preferences: mapPreferencesToDTO(user),
    onboarding: mapOnboardingToDTO(user),
    studentData: user.studentData ? mapStudentDataToDTO(user.studentData) : undefined,
    sponsorData: user.sponsorData ? mapSponsorDataToDTO(user.sponsorData) : undefined,
    universityData: user.universityData ? mapUniversityDataToDTO(user.universityData) : undefined,
    fullName: user.fullName,
    isActive: user.isActive,
    isSuspended: user.isSuspended,
    has2FA: user.has2FA,
    lastLoginAt: user.lastLoginAt?.toISOString() ?? null,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  }
}

/**
 * Map User to summary DTO
 */
export function mapUserToSummary(user: User): UserSummaryDTO {
  return {
    id: user.id.value,
    email: user.email.value,
    fullName: user.fullName,
    role: user.role.value,
    status: user.status.value,
    isOnboardingComplete: user.isOnboardingComplete,
    has2FA: user.has2FA,
    lastLoginAt: user.lastLoginAt?.toISOString() ?? null,
    createdAt: user.createdAt.toISOString(),
  }
}

/**
 * Map profile to DTO
 */
export function mapProfileToDTO(user: User): UserProfileDTO {
  const profile = user.profile
  return {
    firstName: profile.firstName ?? null,
    lastName: profile.lastName ?? null,
    dateOfBirth: profile.dateOfBirth?.toISOString() ?? null,
    nationality: profile.nationality ?? null,
    address: profile.address
      ? {
          street: profile.address.street ?? null,
          city: profile.address.city ?? null,
          state: profile.address.state ?? null,
          postalCode: profile.address.postalCode ?? null,
          country: profile.address.country ?? null,
        }
      : null,
    avatar: profile.avatar ?? null,
    timezone: profile.timezone ?? null,
    language: profile.language ?? null,
  }
}

/**
 * Map preferences to DTO
 */
export function mapPreferencesToDTO(user: User): UserPreferencesDTO {
  const prefs = user.preferences
  return {
    emailNotifications: prefs.emailNotifications,
    smsNotifications: prefs.smsNotifications,
    marketingEmails: prefs.marketingEmails,
    twoFactorEnabled: prefs.twoFactorEnabled,
    twoFactorMethod: prefs.twoFactorMethod ?? null,
  }
}

/**
 * Map onboarding progress to DTO
 */
export function mapOnboardingToDTO(user: User): OnboardingStatusDTO {
  const onboarding = user.onboarding
  const role = user.role.value

  // Calculate steps for this role
  const roleSteps = ONBOARDING_STEPS[role as keyof typeof ONBOARDING_STEPS] ?? []
  const allSteps = [...ONBOARDING_STEPS.common, ...roleSteps]
  const totalSteps = allSteps.length

  // Determine completed steps
  const completedSteps: string[] = []
  if (onboarding.emailVerified) completedSteps.push('email_verification')
  if (onboarding.profileCompleted) completedSteps.push('profile_completion')
  if (onboarding.phoneVerified) completedSteps.push('phone_verification')
  if (onboarding.identityVerified) completedSteps.push('identity_verification')
  if (onboarding.roleSpecificCompleted) {
    roleSteps.forEach((step) => completedSteps.push(step))
  }

  const currentStep = completedSteps.length
  const progress = totalSteps > 0 ? Math.round((currentStep / totalSteps) * 100) : 0

  // Determine next step
  let nextStep: string | null = null
  if (!onboarding.emailVerified) {
    nextStep = 'email_verification'
  } else if (!onboarding.profileCompleted) {
    nextStep = 'profile_completion'
  } else if (!onboarding.roleSpecificCompleted && roleSteps.length > 0) {
    nextStep = roleSteps[0] ?? null
  }

  return {
    completed: user.isOnboardingComplete,
    currentStep,
    totalSteps,
    completedSteps,
    nextStep,
    progress,
    emailVerified: onboarding.emailVerified,
    profileCompleted: onboarding.profileCompleted,
    phoneVerified: onboarding.phoneVerified,
    identityVerified: onboarding.identityVerified,
    roleSpecificCompleted: onboarding.roleSpecificCompleted,
    completedAt: onboarding.completedAt?.toISOString() ?? null,
  }
}

/**
 * Map student data to DTO
 */
function mapStudentDataToDTO(data: StudentData): StudentDataDTO {
  return {
    universityTarget: data.universityTarget ?? null,
    programOfStudy: data.programOfStudy ?? null,
    intendedEnrollmentYear: data.intendedEnrollmentYear ?? null,
    referralCode: data.referralCode ?? null,
    referredBy: data.referredBy ?? null,
  }
}

/**
 * Map sponsor data to DTO
 */
function mapSponsorDataToDTO(data: SponsorData): SponsorDataDTO {
  return {
    relationshipToStudent: data.relationshipToStudent ?? null,
    kycStatus: data.kycStatus,
    kycVerifiedAt: data.kycVerifiedAt?.toISOString() ?? null,
    organizationName: data.organizationName ?? null,
    organizationType: data.organizationType ?? null,
  }
}

/**
 * Map university data to DTO
 */
function mapUniversityDataToDTO(data: UniversityData): UniversityDataDTO {
  return {
    institutionName: data.institutionName,
    institutionId: data.institutionId ?? null,
    department: data.department ?? null,
    apiAccessEnabled: data.apiAccessEnabled,
    verifiedAt: data.verifiedAt?.toISOString() ?? null,
  }
}
