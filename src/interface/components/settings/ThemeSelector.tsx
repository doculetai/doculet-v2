'use client'

/**
 * Theme Selector Component
 *
 * Select between light, dark, and system themes.
 */

import { useState, useEffect } from 'react'

import { SettingsSection } from './SettingsSection'

// ============================================================================
// Types
// ============================================================================

export type Theme = 'light' | 'dark' | 'system'

export interface ThemeSelectorProps {
  /** Currently selected theme */
  initialTheme?: Theme
  /** Callback when theme changes */
  onThemeChange?: (theme: Theme) => void
  /** Additional CSS classes */
  className?: string
}

// ============================================================================
// Icons
// ============================================================================

function SunIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.773-4.227l-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z" />
    </svg>
  )
}

function MoonIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z" />
    </svg>
  )
}

function ComputerIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 17.25v1.007a3 3 0 01-.879 2.122L7.5 21h9l-.621-.621A3 3 0 0115 18.257V17.25m6-12V15a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 15V5.25m18 0A2.25 2.25 0 0018.75 3H5.25A2.25 2.25 0 003 5.25m18 0V12a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 12V5.25" />
    </svg>
  )
}

// ============================================================================
// Theme Option Component
// ============================================================================

function ThemeOption({
  label,
  description,
  icon,
  selected,
  onSelect,
}: {
  theme: Theme
  label: string
  description: string
  icon: React.ReactNode
  selected: boolean
  onSelect: () => void
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`
        flex-1 p-4 rounded-xl text-left transition-all
        ${selected
          ? 'bg-brand text-white ring-2 ring-brand ring-offset-2 ring-offset-surface'
          : 'bg-surface-tertiary text-fg hover:bg-surface-hover'
        }
      `}
      aria-pressed={selected}
    >
      <div className={`w-10 h-10 rounded-lg flex items-center justify-center mb-3 ${
        selected ? 'bg-white/20' : 'bg-surface'
      }`}>
        {icon}
      </div>
      <p className={`text-label-sm font-medium ${selected ? 'text-white' : 'text-fg'}`}>
        {label}
      </p>
      <p className={`text-label-xs mt-0.5 ${selected ? 'text-white/70' : 'text-fg-muted'}`}>
        {description}
      </p>
    </button>
  )
}

// ============================================================================
// Theme Preview Component
// ============================================================================

function ThemePreview({ theme }: { theme: Theme }) {
  const isDark = theme === 'dark' || (theme === 'system' && typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches)

  return (
    <div className={`
      w-full max-w-md mx-auto rounded-xl border overflow-hidden
      ${isDark ? 'bg-zinc-900 border-zinc-700' : 'bg-white border-zinc-200'}
    `}>
      {/* Preview Header */}
      <div className={`
        h-8 px-3 flex items-center gap-1.5 border-b
        ${isDark ? 'bg-zinc-800 border-zinc-700' : 'bg-zinc-50 border-zinc-200'}
      `}>
        <div className="w-2.5 h-2.5 rounded-full bg-red-500" />
        <div className="w-2.5 h-2.5 rounded-full bg-yellow-500" />
        <div className="w-2.5 h-2.5 rounded-full bg-green-500" />
      </div>

      {/* Preview Content */}
      <div className="p-4 space-y-3">
        <div className={`h-3 rounded w-3/4 ${isDark ? 'bg-zinc-700' : 'bg-zinc-200'}`} />
        <div className={`h-3 rounded w-1/2 ${isDark ? 'bg-zinc-700' : 'bg-zinc-200'}`} />
        <div className="flex gap-2 pt-2">
          <div className="h-8 px-4 rounded-md bg-brand flex items-center">
            <div className="h-2 w-12 rounded bg-white/50" />
          </div>
          <div className={`h-8 px-4 rounded-md border ${isDark ? 'border-zinc-700' : 'border-zinc-300'}`} />
        </div>
      </div>
    </div>
  )
}

// ============================================================================
// Theme Selector Component
// ============================================================================

export function ThemeSelector({
  initialTheme = 'system',
  onThemeChange,
  className,
}: ThemeSelectorProps) {
  const [theme, setTheme] = useState<Theme>(initialTheme)

  // Apply theme to document
  useEffect(() => {
    const root = document.documentElement

    if (theme === 'dark') {
      root.classList.add('dark')
      root.classList.remove('light')
    } else if (theme === 'light') {
      root.classList.add('light')
      root.classList.remove('dark')
    } else {
      root.classList.remove('light', 'dark')
    }
  }, [theme])

  const handleThemeChange = (newTheme: Theme) => {
    setTheme(newTheme)
    onThemeChange?.(newTheme)
  }

  return (
    <SettingsSection
      title="Appearance"
      description="Customize how Doculet looks on your device."
      className={className}
    >
      <div className="space-y-6">
        {/* Theme Options */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <ThemeOption
            theme="light"
            label="Light"
            description="Always use light mode"
            icon={<SunIcon className={`w-5 h-5 ${theme === 'light' ? 'text-white' : 'text-fg-muted'}`} />}
            selected={theme === 'light'}
            onSelect={() => handleThemeChange('light')}
          />
          <ThemeOption
            theme="dark"
            label="Dark"
            description="Always use dark mode"
            icon={<MoonIcon className={`w-5 h-5 ${theme === 'dark' ? 'text-white' : 'text-fg-muted'}`} />}
            selected={theme === 'dark'}
            onSelect={() => handleThemeChange('dark')}
          />
          <ThemeOption
            theme="system"
            label="System"
            description="Match your device settings"
            icon={<ComputerIcon className={`w-5 h-5 ${theme === 'system' ? 'text-white' : 'text-fg-muted'}`} />}
            selected={theme === 'system'}
            onSelect={() => handleThemeChange('system')}
          />
        </div>

        {/* Preview */}
        <div>
          <p className="text-label-sm text-fg-muted mb-3">Preview</p>
          <ThemePreview theme={theme} />
        </div>
      </div>
    </SettingsSection>
  )
}

ThemeSelector.displayName = 'ThemeSelector'

export default ThemeSelector
