/**
 * ThemePreference Value Object
 *
 * User theme preference: light, dark, or system (follows OS setting).
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

export const THEME_OPTIONS = ['light', 'dark', 'system'] as const
export type ThemeOption = (typeof THEME_OPTIONS)[number]

/**
 * Theme preference metadata
 */
interface ThemeMetadata {
  readonly label: string
  readonly description: string
  readonly icon: string
}

const THEME_METADATA: Record<ThemeOption, ThemeMetadata> = {
  light: {
    label: 'Light',
    description: 'Always use light theme',
    icon: 'sun',
  },
  dark: {
    label: 'Dark',
    description: 'Always use dark theme',
    icon: 'moon',
  },
  system: {
    label: 'System',
    description: 'Follow system preference',
    icon: 'monitor',
  },
}

export class ThemePreference {
  private readonly _value: ThemeOption

  private constructor(value: ThemeOption) {
    this._value = value
  }

  get value(): ThemeOption {
    return this._value
  }

  get metadata(): ThemeMetadata {
    return THEME_METADATA[this._value]
  }

  get label(): string {
    return this.metadata.label
  }

  get description(): string {
    return this.metadata.description
  }

  get icon(): string {
    return this.metadata.icon
  }

  /**
   * Create from string value
   */
  static create(value: string): Result<ThemePreference, ValidationError> {
    if (!value || typeof value !== 'string') {
      return Result.fail(new ValidationError('Theme preference is required', 'theme'))
    }

    const normalized = value.toLowerCase().trim() as ThemeOption

    if (!THEME_OPTIONS.includes(normalized)) {
      return Result.fail(
        new ValidationError(
          `Invalid theme: ${value}. Valid options: ${THEME_OPTIONS.join(', ')}`,
          'theme'
        )
      )
    }

    return Result.ok(new ThemePreference(normalized))
  }

  /**
   * Factory for light theme
   */
  static light(): ThemePreference {
    return new ThemePreference('light')
  }

  /**
   * Factory for dark theme
   */
  static dark(): ThemePreference {
    return new ThemePreference('dark')
  }

  /**
   * Factory for system theme
   */
  static system(): ThemePreference {
    return new ThemePreference('system')
  }

  /**
   * Default theme preference
   */
  static default(): ThemePreference {
    return ThemePreference.system()
  }

  /**
   * Theme predicates
   */
  isLight(): boolean {
    return this._value === 'light'
  }

  isDark(): boolean {
    return this._value === 'dark'
  }

  isSystem(): boolean {
    return this._value === 'system'
  }

  /**
   * Resolve the actual theme based on system preference
   * @param systemPrefersDark Whether the system prefers dark mode
   */
  resolveTheme(systemPrefersDark: boolean): 'light' | 'dark' {
    if (this._value === 'system') {
      return systemPrefersDark ? 'dark' : 'light'
    }
    return this._value
  }

  equals(other: ThemePreference): boolean {
    return this._value === other._value
  }

  toString(): string {
    return this._value
  }

  toJSON(): string {
    return this._value
  }
}
