/**
 * User Mapper
 *
 * Maps between User aggregate and Supabase profiles table.
 * Handles the complexity of nested profile, preferences, and role-specific data.
 */

import { User } from '@/domain/user'
import { Result } from '@/domain/shared/types'
import type {
  UserState,
  UserProfile,
  UserPreferences,
  OnboardingProgress,
  StudentData,
  SponsorData,
  UniversityData,
} from '@/domain/user/aggregates/user'
import type { UserRoleType } from '@/domain/user/value-objects/user-role'
import type { ProfileStatusType } from '@/domain/user/value-objects/profile-status'

/**
 * Persistence data type for user profiles
 * Note: This type matches the actual database schema for profiles table
 */
export interface UserPersistenceData {
  id: string
  email: string
  first_name: string | null
  last_name: string | null
  phone: string | null
  role: string
  status: string
  avatar: string | null
  date_of_birth: string | null
  nationality: string | null
  address: Record<string, unknown> | null
  language: string | null
  timezone: string | null
  onboarding: OnboardingJson | null
  preferences: PreferencesJson | null
  student_data: StudentDataJson | null
  sponsor_data: SponsorDataJson | null
  university_data: UniversityDataJson | null
  suspended_until: string | null
  suspension_reason: string | null
  deleted_at: string | null
  deletion_reason: string | null
  last_login_at: string | null
  created_at: string
  updated_at: string
  created_by: string | null
  updated_by: string | null
  version: number
}

/**
 * JSON structure for onboarding field
 */
interface OnboardingJson {
  completed?: boolean
  emailVerified?: boolean
  profileCompleted?: boolean
  phoneVerified?: boolean
  identityVerified?: boolean
  roleSpecificCompleted?: boolean
  completedAt?: string
}

/**
 * JSON structure for preferences field
 */
interface PreferencesJson {
  emailNotifications?: boolean
  smsNotifications?: boolean
  marketingEmails?: boolean
  twoFactorEnabled?: boolean
}

/**
 * JSON structure for student_data field
 */
interface StudentDataJson {
  universityTarget?: string
  programOfStudy?: string
  intendedEnrollmentYear?: number
  referralCode?: string
  referredBy?: string
}

/**
 * JSON structure for sponsor_data field
 */
interface SponsorDataJson {
  companyName?: string
  relationshipToStudent?: string
  kycStatus?: string
  kycVerifiedAt?: string
  organizationType?: string
}

/**
 * JSON structure for university_data field
 */
interface UniversityDataJson {
  institutionName?: string
  institutionId?: string
  department?: string
  apiAccessEnabled?: boolean
  verifiedAt?: string
}

/**
 * Default preferences for new users
 */
const DEFAULT_PREFERENCES: UserPreferences = {
  emailNotifications: true,
  smsNotifications: false,
  marketingEmails: true,
  twoFactorEnabled: false,
}

/**
 * Default onboarding progress
 */
const DEFAULT_ONBOARDING: OnboardingProgress = {
  emailVerified: false,
  profileCompleted: false,
  phoneVerified: false,
  identityVerified: false,
  roleSpecificCompleted: false,
}

/**
 * Mapper for User aggregate
 */
export class UserMapper {
  /**
   * Convert database row to domain aggregate state
   */
  static toState(row: UserPersistenceData): UserState {
    const onboardingJson = row.onboarding || {} as OnboardingJson
    const preferencesJson = row.preferences || {} as PreferencesJson
    const studentJson = row.student_data || {} as StudentDataJson
    const sponsorJson = row.sponsor_data || {} as SponsorDataJson
    const universityJson = row.university_data || {} as UniversityDataJson

    // Build profile from row fields
    const profile: UserProfile = {
      firstName: row.first_name ?? undefined,
      lastName: row.last_name ?? undefined,
      dateOfBirth: row.date_of_birth ? new Date(row.date_of_birth) : undefined,
      nationality: row.nationality ?? undefined,
      address: row.address as UserProfile['address'],
      avatar: row.avatar ?? undefined,
      timezone: row.timezone ?? undefined,
      language: row.language ?? undefined,
    }

    // Determine status from row
    const status: ProfileStatusType = (row.status as ProfileStatusType) || 'pending'

    // Build onboarding from JSON field
    const onboarding: OnboardingProgress = {
      emailVerified: onboardingJson.emailVerified ?? DEFAULT_ONBOARDING.emailVerified,
      profileCompleted: onboardingJson.profileCompleted ?? !!(row.first_name && row.last_name),
      phoneVerified: onboardingJson.phoneVerified ?? DEFAULT_ONBOARDING.phoneVerified,
      identityVerified: onboardingJson.identityVerified ?? DEFAULT_ONBOARDING.identityVerified,
      roleSpecificCompleted: onboardingJson.roleSpecificCompleted ?? DEFAULT_ONBOARDING.roleSpecificCompleted,
      completedAt: onboardingJson.completedAt ? new Date(onboardingJson.completedAt) : undefined,
    }

    // Build preferences from JSON field
    const preferences: UserPreferences = {
      emailNotifications: preferencesJson.emailNotifications ?? DEFAULT_PREFERENCES.emailNotifications,
      smsNotifications: preferencesJson.smsNotifications ?? DEFAULT_PREFERENCES.smsNotifications,
      marketingEmails: preferencesJson.marketingEmails ?? DEFAULT_PREFERENCES.marketingEmails,
      twoFactorEnabled: preferencesJson.twoFactorEnabled ?? DEFAULT_PREFERENCES.twoFactorEnabled,
    }

    // Build student data from JSON field
    let studentData: StudentData | undefined
    if (row.role === 'student' && row.student_data) {
      studentData = {
        universityTarget: studentJson.universityTarget,
        programOfStudy: studentJson.programOfStudy,
        intendedEnrollmentYear: studentJson.intendedEnrollmentYear,
        referralCode: studentJson.referralCode,
        referredBy: studentJson.referredBy,
      }
    }

    // Build sponsor data from JSON field
    let sponsorData: SponsorData | undefined
    if (row.role === 'sponsor' && row.sponsor_data) {
      sponsorData = {
        relationshipToStudent: sponsorJson.relationshipToStudent,
        kycStatus: (sponsorJson.kycStatus ?? 'pending') as SponsorData['kycStatus'],
        kycVerifiedAt: sponsorJson.kycVerifiedAt ? new Date(sponsorJson.kycVerifiedAt) : undefined,
        organizationName: sponsorJson.companyName,
        organizationType: sponsorJson.organizationType as SponsorData['organizationType'],
      }
    }

    // Build university data from JSON field
    let universityData: UniversityData | undefined
    if (row.role === 'university' && row.university_data) {
      universityData = {
        institutionName: universityJson.institutionName ?? '',
        institutionId: universityJson.institutionId,
        department: universityJson.department,
        apiAccessEnabled: universityJson.apiAccessEnabled ?? false,
        verifiedAt: universityJson.verifiedAt ? new Date(universityJson.verifiedAt) : undefined,
      }
    }

    return {
      id: row.id,
      version: row.version || 1,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
      email: row.email,
      phone: row.phone ?? undefined,
      role: row.role as UserRoleType,
      status,
      profile,
      preferences,
      onboarding,
      studentData,
      sponsorData,
      universityData,
      lastLoginAt: row.last_login_at ? new Date(row.last_login_at) : undefined,
      suspendedUntil: row.suspended_until ? new Date(row.suspended_until) : undefined,
      suspensionReason: row.suspension_reason ?? undefined,
      deletedAt: row.deleted_at ? new Date(row.deleted_at) : undefined,
      deletionReason: row.deletion_reason ?? undefined,
    }
  }

  /**
   * Convert database row to domain aggregate
   */
  static toDomain(row: UserPersistenceData): User | null {
    const state = this.toState(row)
    const result = User.fromState(state)

    if (!Result.isOk(result)) {
      console.error('Failed to reconstitute User:', result.error.message)
      return null
    }

    return result.value
  }

  /**
   * Convert domain aggregate to database row
   */
  static toPersistence(aggregate: User): UserPersistenceData {
    const state = aggregate.toState()

    return {
      id: state.id,
      email: state.email,
      first_name: state.profile.firstName ?? null,
      last_name: state.profile.lastName ?? null,
      phone: state.phone ?? null,
      role: state.role,
      status: state.status,
      avatar: state.profile.avatar ?? null,
      date_of_birth: state.profile.dateOfBirth?.toISOString() ?? null,
      nationality: state.profile.nationality ?? null,
      address: state.profile.address as Record<string, unknown> | null ?? null,
      language: state.profile.language ?? null,
      timezone: state.profile.timezone ?? null,
      onboarding: {
        completed: state.onboarding.completedAt !== undefined,
        emailVerified: state.onboarding.emailVerified,
        profileCompleted: state.onboarding.profileCompleted,
        phoneVerified: state.onboarding.phoneVerified,
        identityVerified: state.onboarding.identityVerified,
        roleSpecificCompleted: state.onboarding.roleSpecificCompleted,
        completedAt: state.onboarding.completedAt?.toISOString(),
      },
      preferences: {
        emailNotifications: state.preferences.emailNotifications,
        smsNotifications: state.preferences.smsNotifications,
        marketingEmails: state.preferences.marketingEmails,
        twoFactorEnabled: state.preferences.twoFactorEnabled,
      },
      student_data: state.studentData ? {
        universityTarget: state.studentData.universityTarget,
        programOfStudy: state.studentData.programOfStudy,
        intendedEnrollmentYear: state.studentData.intendedEnrollmentYear,
        referralCode: state.studentData.referralCode,
        referredBy: state.studentData.referredBy,
      } : null,
      sponsor_data: state.sponsorData ? {
        companyName: state.sponsorData.organizationName,
        relationshipToStudent: state.sponsorData.relationshipToStudent,
        kycStatus: state.sponsorData.kycStatus,
        kycVerifiedAt: state.sponsorData.kycVerifiedAt?.toISOString(),
        organizationType: state.sponsorData.organizationType,
      } : null,
      university_data: state.universityData ? {
        institutionName: state.universityData.institutionName,
        institutionId: state.universityData.institutionId,
        department: state.universityData.department,
        apiAccessEnabled: state.universityData.apiAccessEnabled,
        verifiedAt: state.universityData.verifiedAt?.toISOString(),
      } : null,
      suspended_until: state.suspendedUntil?.toISOString() ?? null,
      suspension_reason: state.suspensionReason ?? null,
      deleted_at: state.deletedAt?.toISOString() ?? null,
      deletion_reason: state.deletionReason ?? null,
      last_login_at: state.lastLoginAt?.toISOString() ?? null,
      created_at: state.createdAt.toISOString(),
      updated_at: state.updatedAt.toISOString(),
      created_by: null,
      updated_by: null,
      version: state.version,
    }
  }

  /**
   * Convert for insert (omit auto-generated fields)
   */
  static toInsert(aggregate: User): Omit<UserPersistenceData, 'created_at' | 'updated_at'> {
    const full = this.toPersistence(aggregate)
    const { created_at: _created, updated_at: _updated, ...insertData } = full
    return insertData
  }

  /**
   * Convert for update (only updatable fields)
   */
  static toUpdate(aggregate: User): Partial<UserPersistenceData> {
    const full = this.toPersistence(aggregate)
    return {
      first_name: full.first_name,
      last_name: full.last_name,
      phone: full.phone,
      role: full.role,
      status: full.status,
      avatar: full.avatar,
      date_of_birth: full.date_of_birth,
      nationality: full.nationality,
      address: full.address,
      language: full.language,
      timezone: full.timezone,
      onboarding: full.onboarding,
      preferences: full.preferences,
      student_data: full.student_data,
      sponsor_data: full.sponsor_data,
      university_data: full.university_data,
      suspended_until: full.suspended_until,
      suspension_reason: full.suspension_reason,
      deleted_at: full.deleted_at,
      deletion_reason: full.deletion_reason,
      last_login_at: full.last_login_at,
      updated_at: new Date().toISOString(),
      version: full.version,
    }
  }
}
