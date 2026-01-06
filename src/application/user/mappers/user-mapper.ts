/**
 * User Mapper
 *
 * Maps User aggregate to UserDTO and UserSummaryDTO.
 */

import { BaseMapper } from '@/application/shared/mappers'
import type { User } from '@/domain/user/aggregates/user'
import type {
  UserDTO,
  UserProfileDTO,
  AddressDTO,
  UserPreferencesDTO,
  OnboardingStatusDTO,
  StudentDataDTO,
  SponsorDataDTO,
  UniversityDataDTO,
} from '../dto'

/**
 * Maps User aggregate to full UserDTO
 */
export class UserMapper extends BaseMapper<User, UserDTO> {
  toDto(user: User): UserDTO {
    return {
      id: user.id.value,
      email: user.email.value,
      phone: user.phone?.value ?? null,
      role: user.role.value,
      status: user.status.value,
      profile: this.mapProfile(user),
      preferences: this.mapPreferences(user),
      onboarding: this.mapOnboarding(user),
      studentData: user.studentData ? this.mapStudentData(user.studentData) : undefined,
      sponsorData: user.sponsorData ? this.mapSponsorData(user.sponsorData) : undefined,
      universityData: user.universityData ? this.mapUniversityData(user.universityData) : undefined,
      fullName: user.fullName,
      isActive: user.isActive,
      isSuspended: user.isSuspended,
      has2FA: user.has2FA,
      lastLoginAt: this.toIsoString(user.lastLoginAt),
      createdAt: this.toIsoStringRequired(user.createdAt),
      updatedAt: this.toIsoStringRequired(user.updatedAt),
    }
  }

  private mapProfile(user: User): UserProfileDTO {
    const profile = user.profile
    return {
      firstName: profile.firstName ?? null,
      lastName: profile.lastName ?? null,
      dateOfBirth: this.toIsoString(profile.dateOfBirth),
      nationality: profile.nationality ?? null,
      address: this.mapOptional(profile.address, (addr) => this.mapAddress(addr)),
      avatar: profile.avatar ?? null,
      timezone: profile.timezone ?? null,
      language: profile.language ?? null,
    }
  }

  private mapAddress(address: NonNullable<User['profile']['address']>): AddressDTO {
    return {
      street: address.street ?? null,
      city: address.city ?? null,
      state: address.state ?? null,
      postalCode: address.postalCode ?? null,
      country: address.country ?? null,
    }
  }

  private mapPreferences(user: User): UserPreferencesDTO {
    const prefs = user.preferences
    return {
      emailNotifications: prefs.emailNotifications,
      smsNotifications: prefs.smsNotifications,
      marketingEmails: prefs.marketingEmails,
      twoFactorEnabled: prefs.twoFactorEnabled,
      twoFactorMethod: prefs.twoFactorMethod ?? null,
    }
  }

  private mapOnboarding(user: User): OnboardingStatusDTO {
    const onboarding = user.onboarding
    const completedSteps = this.getCompletedSteps(onboarding)
    const allSteps = ['email_verified', 'profile_completed', 'phone_verified', 'identity_verified', 'role_specific_completed']
    const totalSteps = allSteps.length
    const currentStep = completedSteps.length
    const progress = Math.round((currentStep / totalSteps) * 100)

    return {
      completed: onboarding.completedAt !== null && onboarding.completedAt !== undefined,
      currentStep,
      totalSteps,
      completedSteps,
      nextStep: this.getNextStep(onboarding),
      progress,
      emailVerified: onboarding.emailVerified,
      profileCompleted: onboarding.profileCompleted,
      phoneVerified: onboarding.phoneVerified,
      identityVerified: onboarding.identityVerified,
      roleSpecificCompleted: onboarding.roleSpecificCompleted,
      completedAt: this.toIsoString(onboarding.completedAt),
    }
  }

  private getCompletedSteps(onboarding: User['onboarding']): string[] {
    const steps: string[] = []
    if (onboarding.emailVerified) steps.push('email_verified')
    if (onboarding.profileCompleted) steps.push('profile_completed')
    if (onboarding.phoneVerified) steps.push('phone_verified')
    if (onboarding.identityVerified) steps.push('identity_verified')
    if (onboarding.roleSpecificCompleted) steps.push('role_specific_completed')
    return steps
  }

  private getNextStep(onboarding: User['onboarding']): string | null {
    if (onboarding.completedAt) return null
    if (!onboarding.emailVerified) return 'email_verified'
    if (!onboarding.profileCompleted) return 'profile_completed'
    if (!onboarding.phoneVerified) return 'phone_verified'
    if (!onboarding.identityVerified) return 'identity_verified'
    if (!onboarding.roleSpecificCompleted) return 'role_specific_completed'
    return null
  }

  private mapStudentData(data: NonNullable<User['studentData']>): StudentDataDTO {
    return {
      universityTarget: data.universityTarget ?? null,
      programOfStudy: data.programOfStudy ?? null,
      intendedEnrollmentYear: data.intendedEnrollmentYear ?? null,
      referralCode: data.referralCode ?? null,
      referredBy: data.referredBy ?? null,
    }
  }

  private mapSponsorData(data: NonNullable<User['sponsorData']>): SponsorDataDTO {
    return {
      relationshipToStudent: data.relationshipToStudent ?? null,
      kycStatus: data.kycStatus,
      kycVerifiedAt: this.toIsoString(data.kycVerifiedAt),
      organizationName: data.organizationName ?? null,
      organizationType: data.organizationType ?? null,
    }
  }

  private mapUniversityData(data: NonNullable<User['universityData']>): UniversityDataDTO {
    return {
      institutionName: data.institutionName,
      institutionId: data.institutionId ?? null,
      department: data.department ?? null,
      apiAccessEnabled: data.apiAccessEnabled,
      verifiedAt: this.toIsoString(data.verifiedAt),
    }
  }
}

/**
 * Singleton instance for convenience
 */
export const userMapper = new UserMapper()
