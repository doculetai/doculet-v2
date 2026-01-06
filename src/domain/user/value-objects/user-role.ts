/**
 * UserRole Value Object
 *
 * Represents user roles in the system with associated permissions.
 * Roles: student, sponsor, university, admin
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

export const USER_ROLES = ['student', 'sponsor', 'university', 'admin'] as const
export type UserRoleType = (typeof USER_ROLES)[number]

/**
 * Role permissions and metadata
 */
interface RoleMetadata {
  readonly label: string
  readonly description: string
  readonly dashboardPath: string
  readonly permissions: readonly string[]
}

const ROLE_METADATA: Record<UserRoleType, RoleMetadata> = {
  student: {
    label: 'Student',
    description: 'Nigerian student seeking financial verification for US universities',
    dashboardPath: '/student',
    permissions: [
      'documents:upload',
      'documents:view:own',
      'documents:delete:own',
      'verification:request',
      'verification:view:own',
      'certificates:view:own',
      'certificates:share',
      'sponsors:invite',
      'sponsors:view:own',
      'profile:edit:own',
    ],
  },
  sponsor: {
    label: 'Sponsor',
    description: 'Financial sponsor providing attestation for students',
    dashboardPath: '/sponsor',
    permissions: [
      'attestations:create',
      'attestations:view:own',
      'attestations:revoke:own',
      'students:view:sponsored',
      'documents:view:sponsored',
      'kyc:submit',
      'profile:edit:own',
    ],
  },
  university: {
    label: 'University',
    description: 'US university admissions verifying student finances',
    dashboardPath: '/university',
    permissions: [
      'verification:view:shared',
      'verification:request:batch',
      'students:view:applicants',
      'certificates:verify',
      'api:access',
      'team:manage',
      'profile:edit:own',
    ],
  },
  admin: {
    label: 'Administrator',
    description: 'Platform administrator with full access',
    dashboardPath: '/admin',
    permissions: [
      'documents:view:all',
      'documents:delete:all',
      'verification:view:all',
      'verification:override',
      'users:view:all',
      'users:edit:all',
      'users:suspend',
      'users:delete',
      'fraud:review',
      'fraud:action',
      'settings:manage',
      'analytics:view',
      'audit:view',
    ],
  },
}

export class UserRole {
  private readonly _value: UserRoleType

  private constructor(value: UserRoleType) {
    this._value = value
  }

  get value(): UserRoleType {
    return this._value
  }

  get metadata(): RoleMetadata {
    return ROLE_METADATA[this._value]
  }

  get label(): string {
    return this.metadata.label
  }

  get description(): string {
    return this.metadata.description
  }

  get dashboardPath(): string {
    return this.metadata.dashboardPath
  }

  get permissions(): readonly string[] {
    return this.metadata.permissions
  }

  /**
   * Create from string value
   */
  static create(value: string): Result<UserRole, ValidationError> {
    if (!value || typeof value !== 'string') {
      return Result.fail(new ValidationError('Role is required', 'role'))
    }

    const normalized = value.toLowerCase().trim() as UserRoleType

    if (!USER_ROLES.includes(normalized)) {
      return Result.fail(
        new ValidationError(
          `Invalid role: ${value}. Valid roles: ${USER_ROLES.join(', ')}`,
          'role'
        )
      )
    }

    return Result.ok(new UserRole(normalized))
  }

  /**
   * Factory methods for common roles
   */
  static student(): UserRole {
    return new UserRole('student')
  }

  static sponsor(): UserRole {
    return new UserRole('sponsor')
  }

  static university(): UserRole {
    return new UserRole('university')
  }

  static admin(): UserRole {
    return new UserRole('admin')
  }

  /**
   * Check if this role has a specific permission
   */
  hasPermission(permission: string): boolean {
    // Admin has all permissions
    if (this._value === 'admin') return true

    return this.permissions.includes(permission)
  }

  /**
   * Check if this role can access another role's resources
   */
  canAccessRoleResources(targetRole: UserRole): boolean {
    // Admin can access everything
    if (this._value === 'admin') return true

    // Same role can access own resources
    if (this._value === targetRole._value) return true

    // University can view student resources (shared documents)
    if (this._value === 'university' && targetRole._value === 'student') {
      return true
    }

    // Sponsor can view sponsored student resources
    if (this._value === 'sponsor' && targetRole._value === 'student') {
      return true
    }

    return false
  }

  /**
   * Role predicates
   */
  isStudent(): boolean {
    return this._value === 'student'
  }

  isSponsor(): boolean {
    return this._value === 'sponsor'
  }

  isUniversity(): boolean {
    return this._value === 'university'
  }

  isAdmin(): boolean {
    return this._value === 'admin'
  }

  /**
   * Check if role has elevated privileges
   */
  isElevated(): boolean {
    return this._value === 'admin' || this._value === 'university'
  }

  equals(other: UserRole): boolean {
    return this._value === other._value
  }

  toString(): string {
    return this._value
  }

  toJSON(): string {
    return this._value
  }
}
