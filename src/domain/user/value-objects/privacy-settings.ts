/**
 * PrivacySettings Value Object
 *
 * Controls visibility and data retention preferences for user accounts.
 * Manages who can see user information and how long data is retained.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

/**
 * Profile visibility levels
 */
export const VISIBILITY_LEVELS = [
  'public',
  'connections_only',
  'private',
] as const
export type VisibilityLevel = (typeof VISIBILITY_LEVELS)[number]

/**
 * Data retention periods (in days)
 */
export const DATA_RETENTION_PERIODS = {
  minimum: 30,
  default: 365,
  extended: 730, // 2 years
  indefinite: -1, // Never auto-delete
} as const

export type DataRetentionPeriod = keyof typeof DATA_RETENTION_PERIODS

/**
 * Profile field visibility settings
 */
export interface ProfileFieldVisibility {
  readonly email: VisibilityLevel
  readonly phone: VisibilityLevel
  readonly fullName: VisibilityLevel
  readonly profilePhoto: VisibilityLevel
  readonly location: VisibilityLevel
  readonly verificationStatus: VisibilityLevel
}

/**
 * Activity visibility settings
 */
export interface ActivityVisibility {
  readonly loginHistory: boolean
  readonly documentActivity: boolean
  readonly verificationActivity: boolean
  readonly lastSeen: boolean
}

/**
 * Data sharing settings
 */
export interface DataSharingSettings {
  readonly allowAnalytics: boolean
  readonly allowPersonalization: boolean
  readonly allowThirdPartyIntegrations: boolean
  readonly allowDataExport: boolean
}

/**
 * Data retention settings
 */
export interface DataRetentionSettings {
  readonly documentRetention: DataRetentionPeriod
  readonly activityLogRetention: DataRetentionPeriod
  readonly messageRetention: DataRetentionPeriod
  readonly deleteAccountDataOnDeactivation: boolean
}

/**
 * Privacy settings state
 */
export interface PrivacySettingsState {
  readonly profileVisibility: VisibilityLevel
  readonly fieldVisibility: ProfileFieldVisibility
  readonly activityVisibility: ActivityVisibility
  readonly dataSharing: DataSharingSettings
  readonly dataRetention: DataRetentionSettings
  readonly showInSearchResults: boolean
  readonly allowDirectMessages: boolean
  readonly blockList: readonly string[]
}

/**
 * Default field visibility settings
 */
function createDefaultFieldVisibility(): ProfileFieldVisibility {
  return {
    email: 'private',
    phone: 'private',
    fullName: 'connections_only',
    profilePhoto: 'connections_only',
    location: 'private',
    verificationStatus: 'connections_only',
  }
}

/**
 * Default activity visibility settings
 */
function createDefaultActivityVisibility(): ActivityVisibility {
  return {
    loginHistory: false,
    documentActivity: false,
    verificationActivity: false,
    lastSeen: false,
  }
}

/**
 * Default data sharing settings
 */
function createDefaultDataSharing(): DataSharingSettings {
  return {
    allowAnalytics: true,
    allowPersonalization: true,
    allowThirdPartyIntegrations: false,
    allowDataExport: true,
  }
}

/**
 * Default data retention settings
 */
function createDefaultDataRetention(): DataRetentionSettings {
  return {
    documentRetention: 'default',
    activityLogRetention: 'default',
    messageRetention: 'default',
    deleteAccountDataOnDeactivation: false,
  }
}

export class PrivacySettings {
  private readonly _profileVisibility: VisibilityLevel
  private readonly _fieldVisibility: ProfileFieldVisibility
  private readonly _activityVisibility: ActivityVisibility
  private readonly _dataSharing: DataSharingSettings
  private readonly _dataRetention: DataRetentionSettings
  private readonly _showInSearchResults: boolean
  private readonly _allowDirectMessages: boolean
  private readonly _blockList: readonly string[]

  private constructor(
    profileVisibility: VisibilityLevel,
    fieldVisibility: ProfileFieldVisibility,
    activityVisibility: ActivityVisibility,
    dataSharing: DataSharingSettings,
    dataRetention: DataRetentionSettings,
    showInSearchResults: boolean,
    allowDirectMessages: boolean,
    blockList: readonly string[]
  ) {
    this._profileVisibility = profileVisibility
    this._fieldVisibility = fieldVisibility
    this._activityVisibility = activityVisibility
    this._dataSharing = dataSharing
    this._dataRetention = dataRetention
    this._showInSearchResults = showInSearchResults
    this._allowDirectMessages = allowDirectMessages
    this._blockList = blockList
  }

  get profileVisibility(): VisibilityLevel {
    return this._profileVisibility
  }

  get fieldVisibility(): ProfileFieldVisibility {
    return { ...this._fieldVisibility }
  }

  get activityVisibility(): ActivityVisibility {
    return { ...this._activityVisibility }
  }

  get dataSharing(): DataSharingSettings {
    return { ...this._dataSharing }
  }

  get dataRetention(): DataRetentionSettings {
    return { ...this._dataRetention }
  }

  get showInSearchResults(): boolean {
    return this._showInSearchResults
  }

  get allowDirectMessages(): boolean {
    return this._allowDirectMessages
  }

  get blockList(): readonly string[] {
    return this._blockList
  }

  /**
   * Create default privacy settings
   */
  static createDefault(): PrivacySettings {
    return new PrivacySettings(
      'connections_only',
      createDefaultFieldVisibility(),
      createDefaultActivityVisibility(),
      createDefaultDataSharing(),
      createDefaultDataRetention(),
      true,
      true,
      []
    )
  }

  /**
   * Reconstitute from persistence
   */
  static fromState(
    state: PrivacySettingsState
  ): Result<PrivacySettings, ValidationError> {
    if (!VISIBILITY_LEVELS.includes(state.profileVisibility)) {
      return Result.fail(
        new ValidationError(
          `Invalid profile visibility: ${state.profileVisibility}`,
          'profileVisibility'
        )
      )
    }

    return Result.ok(
      new PrivacySettings(
        state.profileVisibility,
        state.fieldVisibility,
        state.activityVisibility,
        state.dataSharing,
        state.dataRetention,
        state.showInSearchResults,
        state.allowDirectMessages,
        state.blockList
      )
    )
  }

  /**
   * Check if a user can view a field
   */
  canViewField(
    field: keyof ProfileFieldVisibility,
    viewerRelation: 'self' | 'connection' | 'public'
  ): boolean {
    const visibility = this._fieldVisibility[field]

    switch (visibility) {
      case 'public':
        return true
      case 'connections_only':
        return viewerRelation === 'self' || viewerRelation === 'connection'
      case 'private':
        return viewerRelation === 'self'
      default:
        return false
    }
  }

  /**
   * Check if a user is blocked
   */
  isBlocked(userId: string): boolean {
    return this._blockList.includes(userId)
  }

  /**
   * Get retention days for a data type
   */
  getRetentionDays(
    type: keyof Omit<DataRetentionSettings, 'deleteAccountDataOnDeactivation'>
  ): number {
    const period = this._dataRetention[type]
    return DATA_RETENTION_PERIODS[period]
  }

  /**
   * Update profile visibility
   */
  setProfileVisibility(
    visibility: VisibilityLevel
  ): Result<PrivacySettings, ValidationError> {
    if (!VISIBILITY_LEVELS.includes(visibility)) {
      return Result.fail(
        new ValidationError(`Invalid visibility level: ${visibility}`, 'visibility')
      )
    }

    return Result.ok(
      new PrivacySettings(
        visibility,
        this._fieldVisibility,
        this._activityVisibility,
        this._dataSharing,
        this._dataRetention,
        this._showInSearchResults,
        this._allowDirectMessages,
        this._blockList
      )
    )
  }

  /**
   * Update field visibility
   */
  setFieldVisibility(
    field: keyof ProfileFieldVisibility,
    visibility: VisibilityLevel
  ): Result<PrivacySettings, ValidationError> {
    if (!VISIBILITY_LEVELS.includes(visibility)) {
      return Result.fail(
        new ValidationError(`Invalid visibility level: ${visibility}`, 'visibility')
      )
    }

    const newFieldVisibility: ProfileFieldVisibility = {
      ...this._fieldVisibility,
      [field]: visibility,
    }

    return Result.ok(
      new PrivacySettings(
        this._profileVisibility,
        newFieldVisibility,
        this._activityVisibility,
        this._dataSharing,
        this._dataRetention,
        this._showInSearchResults,
        this._allowDirectMessages,
        this._blockList
      )
    )
  }

  /**
   * Update activity visibility
   */
  setActivityVisibility(
    updates: Partial<ActivityVisibility>
  ): Result<PrivacySettings, ValidationError> {
    const newActivityVisibility: ActivityVisibility = {
      ...this._activityVisibility,
      ...updates,
    }

    return Result.ok(
      new PrivacySettings(
        this._profileVisibility,
        this._fieldVisibility,
        newActivityVisibility,
        this._dataSharing,
        this._dataRetention,
        this._showInSearchResults,
        this._allowDirectMessages,
        this._blockList
      )
    )
  }

  /**
   * Update data sharing settings
   */
  setDataSharing(
    updates: Partial<DataSharingSettings>
  ): Result<PrivacySettings, ValidationError> {
    const newDataSharing: DataSharingSettings = {
      ...this._dataSharing,
      ...updates,
    }

    return Result.ok(
      new PrivacySettings(
        this._profileVisibility,
        this._fieldVisibility,
        this._activityVisibility,
        newDataSharing,
        this._dataRetention,
        this._showInSearchResults,
        this._allowDirectMessages,
        this._blockList
      )
    )
  }

  /**
   * Update data retention settings
   */
  setDataRetention(
    updates: Partial<DataRetentionSettings>
  ): Result<PrivacySettings, ValidationError> {
    const newDataRetention: DataRetentionSettings = {
      ...this._dataRetention,
      ...updates,
    }

    return Result.ok(
      new PrivacySettings(
        this._profileVisibility,
        this._fieldVisibility,
        this._activityVisibility,
        this._dataSharing,
        newDataRetention,
        this._showInSearchResults,
        this._allowDirectMessages,
        this._blockList
      )
    )
  }

  /**
   * Update search visibility
   */
  setShowInSearchResults(
    show: boolean
  ): Result<PrivacySettings, ValidationError> {
    return Result.ok(
      new PrivacySettings(
        this._profileVisibility,
        this._fieldVisibility,
        this._activityVisibility,
        this._dataSharing,
        this._dataRetention,
        show,
        this._allowDirectMessages,
        this._blockList
      )
    )
  }

  /**
   * Update direct message setting
   */
  setAllowDirectMessages(
    allow: boolean
  ): Result<PrivacySettings, ValidationError> {
    return Result.ok(
      new PrivacySettings(
        this._profileVisibility,
        this._fieldVisibility,
        this._activityVisibility,
        this._dataSharing,
        this._dataRetention,
        this._showInSearchResults,
        allow,
        this._blockList
      )
    )
  }

  /**
   * Add user to block list
   */
  blockUser(userId: string): Result<PrivacySettings, ValidationError> {
    if (!userId || typeof userId !== 'string') {
      return Result.fail(new ValidationError('Invalid user ID', 'userId'))
    }

    if (this._blockList.includes(userId)) {
      return Result.fail(new ValidationError('User is already blocked', 'userId'))
    }

    return Result.ok(
      new PrivacySettings(
        this._profileVisibility,
        this._fieldVisibility,
        this._activityVisibility,
        this._dataSharing,
        this._dataRetention,
        this._showInSearchResults,
        this._allowDirectMessages,
        [...this._blockList, userId]
      )
    )
  }

  /**
   * Remove user from block list
   */
  unblockUser(userId: string): Result<PrivacySettings, ValidationError> {
    if (!this._blockList.includes(userId)) {
      return Result.fail(new ValidationError('User is not blocked', 'userId'))
    }

    return Result.ok(
      new PrivacySettings(
        this._profileVisibility,
        this._fieldVisibility,
        this._activityVisibility,
        this._dataSharing,
        this._dataRetention,
        this._showInSearchResults,
        this._allowDirectMessages,
        this._blockList.filter((id) => id !== userId)
      )
    )
  }

  equals(other: PrivacySettings): boolean {
    return (
      this._profileVisibility === other._profileVisibility &&
      this._showInSearchResults === other._showInSearchResults &&
      this._allowDirectMessages === other._allowDirectMessages &&
      JSON.stringify(this._fieldVisibility) ===
        JSON.stringify(other._fieldVisibility) &&
      JSON.stringify(this._dataSharing) ===
        JSON.stringify(other._dataSharing) &&
      JSON.stringify(this._blockList) === JSON.stringify(other._blockList)
    )
  }

  toState(): PrivacySettingsState {
    return {
      profileVisibility: this._profileVisibility,
      fieldVisibility: this._fieldVisibility,
      activityVisibility: this._activityVisibility,
      dataSharing: this._dataSharing,
      dataRetention: this._dataRetention,
      showInSearchResults: this._showInSearchResults,
      allowDirectMessages: this._allowDirectMessages,
      blockList: this._blockList,
    }
  }

  toJSON(): PrivacySettingsState {
    return this.toState()
  }
}
