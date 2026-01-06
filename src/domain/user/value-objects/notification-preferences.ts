/**
 * NotificationPreferences Value Object
 *
 * Per-channel (email, sms, push, in_app), per-event notification settings.
 * Users can configure which notifications they receive on each channel.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

/**
 * Notification channels
 */
export const NOTIFICATION_CHANNELS = ['email', 'sms', 'push', 'in_app'] as const
export type NotificationChannelType = (typeof NOTIFICATION_CHANNELS)[number]

/**
 * Notification event categories
 */
export const NOTIFICATION_EVENT_CATEGORIES = [
  'security',
  'documents',
  'verification',
  'sponsorship',
  'system',
  'marketing',
] as const
export type NotificationEventCategory = (typeof NOTIFICATION_EVENT_CATEGORIES)[number]

/**
 * Specific notification events
 */
export const NOTIFICATION_EVENTS = {
  // Security events
  login_alert: 'security',
  password_changed: 'security',
  two_factor_enabled: 'security',
  suspicious_activity: 'security',

  // Document events
  document_uploaded: 'documents',
  document_verified: 'documents',
  document_rejected: 'documents',
  document_expiring: 'documents',
  document_shared: 'documents',

  // Verification events
  verification_started: 'verification',
  verification_completed: 'verification',
  verification_failed: 'verification',
  certificate_issued: 'verification',
  certificate_accessed: 'verification',

  // Sponsorship events
  sponsor_invited: 'sponsorship',
  sponsor_accepted: 'sponsorship',
  attestation_requested: 'sponsorship',
  attestation_completed: 'sponsorship',
  attestation_revoked: 'sponsorship',

  // System events
  account_created: 'system',
  onboarding_reminder: 'system',
  profile_incomplete: 'system',
  maintenance_scheduled: 'system',

  // Marketing events
  feature_announcement: 'marketing',
  promotional_offer: 'marketing',
  newsletter: 'marketing',
} as const

export type NotificationEventType = keyof typeof NOTIFICATION_EVENTS

/**
 * Channel preference settings
 */
export interface ChannelPreference {
  readonly enabled: boolean
  readonly quietHoursStart?: string // HH:mm format
  readonly quietHoursEnd?: string // HH:mm format
}

/**
 * Event-specific preference
 */
export interface EventPreference {
  readonly event: NotificationEventType
  readonly channels: {
    readonly [K in NotificationChannelType]?: boolean
  }
}

/**
 * Category-level preference
 */
export interface CategoryPreference {
  readonly category: NotificationEventCategory
  readonly enabled: boolean
  readonly channels: {
    readonly [K in NotificationChannelType]?: boolean
  }
}

/**
 * Full notification preferences state
 */
export interface NotificationPreferencesState {
  readonly globalEnabled: boolean
  readonly channelPreferences: {
    readonly [K in NotificationChannelType]: ChannelPreference
  }
  readonly categoryPreferences: {
    readonly [K in NotificationEventCategory]: CategoryPreference
  }
  readonly eventOverrides: EventPreference[]
  readonly digestEnabled: boolean
  readonly digestFrequency: 'daily' | 'weekly' | 'never'
  readonly digestTime?: string // HH:mm format
}

/**
 * Default channel preferences
 */
function createDefaultChannelPreferences(): {
  [K in NotificationChannelType]: ChannelPreference
} {
  return {
    email: { enabled: true },
    sms: { enabled: false },
    push: { enabled: true },
    in_app: { enabled: true },
  }
}

/**
 * Default category preferences
 */
function createDefaultCategoryPreferences(): {
  [K in NotificationEventCategory]: CategoryPreference
} {
  return {
    security: {
      category: 'security',
      enabled: true,
      channels: { email: true, sms: true, push: true, in_app: true },
    },
    documents: {
      category: 'documents',
      enabled: true,
      channels: { email: true, push: true, in_app: true },
    },
    verification: {
      category: 'verification',
      enabled: true,
      channels: { email: true, push: true, in_app: true },
    },
    sponsorship: {
      category: 'sponsorship',
      enabled: true,
      channels: { email: true, push: true, in_app: true },
    },
    system: {
      category: 'system',
      enabled: true,
      channels: { email: true, in_app: true },
    },
    marketing: {
      category: 'marketing',
      enabled: false,
      channels: { email: true },
    },
  }
}

export class NotificationPreferences {
  private readonly _globalEnabled: boolean
  private readonly _channelPreferences: {
    readonly [K in NotificationChannelType]: ChannelPreference
  }
  private readonly _categoryPreferences: {
    readonly [K in NotificationEventCategory]: CategoryPreference
  }
  private readonly _eventOverrides: ReadonlyMap<NotificationEventType, EventPreference>
  private readonly _digestEnabled: boolean
  private readonly _digestFrequency: 'daily' | 'weekly' | 'never'
  private readonly _digestTime?: string

  private constructor(
    globalEnabled: boolean,
    channelPreferences: { [K in NotificationChannelType]: ChannelPreference },
    categoryPreferences: {
      [K in NotificationEventCategory]: CategoryPreference
    },
    eventOverrides: Map<NotificationEventType, EventPreference>,
    digestEnabled: boolean,
    digestFrequency: 'daily' | 'weekly' | 'never',
    digestTime?: string
  ) {
    this._globalEnabled = globalEnabled
    this._channelPreferences = channelPreferences
    this._categoryPreferences = categoryPreferences
    this._eventOverrides = eventOverrides
    this._digestEnabled = digestEnabled
    this._digestFrequency = digestFrequency
    this._digestTime = digestTime
  }

  get globalEnabled(): boolean {
    return this._globalEnabled
  }

  get channelPreferences(): {
    readonly [K in NotificationChannelType]: ChannelPreference
  } {
    return this._channelPreferences
  }

  get categoryPreferences(): {
    readonly [K in NotificationEventCategory]: CategoryPreference
  } {
    return this._categoryPreferences
  }

  get eventOverrides(): EventPreference[] {
    return Array.from(this._eventOverrides.values())
  }

  get digestEnabled(): boolean {
    return this._digestEnabled
  }

  get digestFrequency(): 'daily' | 'weekly' | 'never' {
    return this._digestFrequency
  }

  get digestTime(): string | undefined {
    return this._digestTime
  }

  /**
   * Create default notification preferences
   */
  static createDefault(): NotificationPreferences {
    return new NotificationPreferences(
      true,
      createDefaultChannelPreferences(),
      createDefaultCategoryPreferences(),
      new Map(),
      true,
      'daily',
      '09:00'
    )
  }

  /**
   * Reconstitute from persistence
   */
  static fromState(
    state: NotificationPreferencesState
  ): Result<NotificationPreferences, ValidationError> {
    const overridesMap = new Map<NotificationEventType, EventPreference>()
    for (const override of state.eventOverrides) {
      overridesMap.set(override.event, override)
    }

    return Result.ok(
      new NotificationPreferences(
        state.globalEnabled,
        state.channelPreferences,
        state.categoryPreferences,
        overridesMap,
        state.digestEnabled,
        state.digestFrequency,
        state.digestTime
      )
    )
  }

  /**
   * Check if a notification should be sent on a channel for an event
   */
  shouldNotify(
    event: NotificationEventType,
    channel: NotificationChannelType
  ): boolean {
    // Check global toggle
    if (!this._globalEnabled) return false

    // Check channel is enabled
    const channelPref = this._channelPreferences[channel]
    if (!channelPref.enabled) return false

    // Check for event-specific override
    const override = this._eventOverrides.get(event)
    if (override) {
      return override.channels[channel] ?? false
    }

    // Fall back to category preference
    const category = NOTIFICATION_EVENTS[event]
    const categoryPref = this._categoryPreferences[category]
    if (!categoryPref.enabled) return false

    return categoryPref.channels[channel] ?? false
  }

  /**
   * Check if within quiet hours
   */
  isQuietHours(channel: NotificationChannelType, time: Date = new Date()): boolean {
    const channelPref = this._channelPreferences[channel]
    if (!channelPref.quietHoursStart || !channelPref.quietHoursEnd) {
      return false
    }

    const currentTime = `${time.getHours().toString().padStart(2, '0')}:${time.getMinutes().toString().padStart(2, '0')}`
    const start = channelPref.quietHoursStart
    const end = channelPref.quietHoursEnd

    // Handle overnight quiet hours (e.g., 22:00 to 07:00)
    if (start > end) {
      return currentTime >= start || currentTime < end
    }

    return currentTime >= start && currentTime < end
  }

  /**
   * Update global enabled state
   */
  setGlobalEnabled(
    enabled: boolean
  ): Result<NotificationPreferences, ValidationError> {
    return Result.ok(
      new NotificationPreferences(
        enabled,
        this._channelPreferences,
        this._categoryPreferences,
        new Map(this._eventOverrides),
        this._digestEnabled,
        this._digestFrequency,
        this._digestTime
      )
    )
  }

  /**
   * Update channel preference
   */
  setChannelPreference(
    channel: NotificationChannelType,
    preference: Partial<ChannelPreference>
  ): Result<NotificationPreferences, ValidationError> {
    if (!NOTIFICATION_CHANNELS.includes(channel)) {
      return Result.fail(
        new ValidationError(`Invalid channel: ${channel}`, 'channel')
      )
    }

    const newChannelPrefs = {
      ...this._channelPreferences,
      [channel]: {
        ...this._channelPreferences[channel],
        ...preference,
      },
    }

    return Result.ok(
      new NotificationPreferences(
        this._globalEnabled,
        newChannelPrefs,
        this._categoryPreferences,
        new Map(this._eventOverrides),
        this._digestEnabled,
        this._digestFrequency,
        this._digestTime
      )
    )
  }

  /**
   * Update category preference
   */
  setCategoryPreference(
    category: NotificationEventCategory,
    preference: Partial<Omit<CategoryPreference, 'category'>>
  ): Result<NotificationPreferences, ValidationError> {
    if (!NOTIFICATION_EVENT_CATEGORIES.includes(category)) {
      return Result.fail(
        new ValidationError(`Invalid category: ${category}`, 'category')
      )
    }

    const existing = this._categoryPreferences[category]
    const newCategoryPrefs = {
      ...this._categoryPreferences,
      [category]: {
        ...existing,
        ...preference,
        category,
      },
    }

    return Result.ok(
      new NotificationPreferences(
        this._globalEnabled,
        this._channelPreferences,
        newCategoryPrefs,
        new Map(this._eventOverrides),
        this._digestEnabled,
        this._digestFrequency,
        this._digestTime
      )
    )
  }

  /**
   * Set event-specific override
   */
  setEventOverride(
    event: NotificationEventType,
    channels: { [K in NotificationChannelType]?: boolean }
  ): Result<NotificationPreferences, ValidationError> {
    if (!(event in NOTIFICATION_EVENTS)) {
      return Result.fail(
        new ValidationError(`Invalid event: ${event}`, 'event')
      )
    }

    const newOverrides = new Map(this._eventOverrides)
    newOverrides.set(event, { event, channels })

    return Result.ok(
      new NotificationPreferences(
        this._globalEnabled,
        this._channelPreferences,
        this._categoryPreferences,
        newOverrides,
        this._digestEnabled,
        this._digestFrequency,
        this._digestTime
      )
    )
  }

  /**
   * Remove event-specific override
   */
  removeEventOverride(
    event: NotificationEventType
  ): Result<NotificationPreferences, ValidationError> {
    const newOverrides = new Map(this._eventOverrides)
    newOverrides.delete(event)

    return Result.ok(
      new NotificationPreferences(
        this._globalEnabled,
        this._channelPreferences,
        this._categoryPreferences,
        newOverrides,
        this._digestEnabled,
        this._digestFrequency,
        this._digestTime
      )
    )
  }

  /**
   * Update digest settings
   */
  setDigestSettings(settings: {
    enabled?: boolean
    frequency?: 'daily' | 'weekly' | 'never'
    time?: string
  }): Result<NotificationPreferences, ValidationError> {
    // Validate time format if provided
    if (settings.time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(settings.time)) {
      return Result.fail(
        new ValidationError('Invalid time format. Use HH:mm', 'digestTime')
      )
    }

    return Result.ok(
      new NotificationPreferences(
        this._globalEnabled,
        this._channelPreferences,
        this._categoryPreferences,
        new Map(this._eventOverrides),
        settings.enabled ?? this._digestEnabled,
        settings.frequency ?? this._digestFrequency,
        settings.time ?? this._digestTime
      )
    )
  }

  equals(other: NotificationPreferences): boolean {
    return (
      this._globalEnabled === other._globalEnabled &&
      this._digestEnabled === other._digestEnabled &&
      this._digestFrequency === other._digestFrequency &&
      JSON.stringify(this._channelPreferences) ===
        JSON.stringify(other._channelPreferences) &&
      JSON.stringify(this._categoryPreferences) ===
        JSON.stringify(other._categoryPreferences)
    )
  }

  toState(): NotificationPreferencesState {
    return {
      globalEnabled: this._globalEnabled,
      channelPreferences: this._channelPreferences,
      categoryPreferences: this._categoryPreferences,
      eventOverrides: this.eventOverrides,
      digestEnabled: this._digestEnabled,
      digestFrequency: this._digestFrequency,
      digestTime: this._digestTime,
    }
  }

  toJSON(): NotificationPreferencesState {
    return this.toState()
  }
}
