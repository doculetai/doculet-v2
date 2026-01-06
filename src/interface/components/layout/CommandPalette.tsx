'use client'

/**
 * CommandPalette Component
 *
 * Global search and command interface (Cmd+K).
 * Provides quick access to documents, actions, and navigation.
 */

import { useState, useEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useRouter } from 'next/navigation'

// ============================================================================
// Types
// ============================================================================

export interface CommandItem {
  id: string
  label: string
  description?: string
  icon?: ReactNode
  category: string
  keywords?: string[]
  action: () => void
}

export interface CommandPaletteProps {
  isOpen: boolean
  onClose: () => void
  commands?: CommandItem[]
  placeholder?: string
}

// ============================================================================
// Default Commands
// ============================================================================

const defaultCommands: CommandItem[] = [
  {
    id: 'nav-dashboard',
    label: 'Go to Dashboard',
    description: 'Return to main dashboard',
    category: 'Navigation',
    icon: <HomeIcon className="w-4 h-4" />,
    action: () => (window.location.href = '/dashboard'),
  },
  {
    id: 'nav-documents',
    label: 'Go to Documents',
    description: 'View all your documents',
    category: 'Navigation',
    icon: <DocumentIcon className="w-4 h-4" />,
    action: () => (window.location.href = '/documents'),
  },
  {
    id: 'nav-wallet',
    label: 'Go to Wallet',
    description: 'Check balance and transactions',
    category: 'Navigation',
    icon: <WalletIcon className="w-4 h-4" />,
    action: () => (window.location.href = '/wallet'),
  },
  {
    id: 'action-upload',
    label: 'Upload Document',
    description: 'Upload a new document for verification',
    category: 'Actions',
    icon: <UploadIcon className="w-4 h-4" />,
    action: () => (window.location.href = '/documents/upload'),
  },
  {
    id: 'action-verify',
    label: 'Start Verification',
    description: 'Begin document verification process',
    category: 'Actions',
    icon: <VerifyIcon className="w-4 h-4" />,
    action: () => (window.location.href = '/verifications/new'),
  },
  {
    id: 'nav-settings',
    label: 'Settings',
    description: 'Manage your account settings',
    category: 'Navigation',
    icon: <SettingsIcon className="w-4 h-4" />,
    action: () => (window.location.href = '/settings'),
  },
]

// ============================================================================
// CommandPalette Component
// ============================================================================

export function CommandPalette({
  isOpen,
  onClose,
  commands = defaultCommands,
  placeholder = 'Search or type a command...',
}: CommandPaletteProps) {
  const router = useRouter()
  const [query, setQueryState] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  
  // Create commands with router navigation
  const commandsWithRouter = commands.map(cmd => ({
    ...cmd,
    action: cmd.id.startsWith('nav-') || cmd.id.startsWith('action-')
      ? () => {
          // Extract path from the original action
          const path = cmd.id === 'nav-dashboard' ? '/dashboard'
            : cmd.id === 'nav-documents' ? '/documents'
            : cmd.id === 'nav-wallet' ? '/wallet'
            : cmd.id === 'action-upload' ? '/documents/upload'
            : cmd.id === 'action-verify' ? '/verifications/new'
            : cmd.id === 'nav-settings' ? '/settings'
            : '/dashboard'
          router.push(path)
          onClose()
        }
      : cmd.action
  }))

  // Wrapper to reset selection when query changes
  const setQuery = (newQuery: string) => {
    setQueryState(newQuery)
    setSelectedIndex(0)
  }

  // Filter commands based on query
  const filteredCommands = query
    ? commandsWithRouter.filter((cmd) => {
        const searchText = `${cmd.label} ${cmd.description ?? ''} ${cmd.keywords?.join(' ') ?? ''}`.toLowerCase()
        return searchText.includes(query.toLowerCase())
      })
    : commandsWithRouter

  // Group by category
  const groupedCommands = filteredCommands.reduce<Record<string, CommandItem[]>>(
    (acc, cmd) => {
      const category = cmd.category
      if (!acc[category]) {
        acc[category] = []
      }
      const categoryItems = acc[category]
      if (categoryItems) categoryItems.push(cmd)
      return acc
    },
    {}
  )

  const allItems = Object.values(groupedCommands).flat()

  // Focus input when opened and reset state
  const prevIsOpenRef = useRef(isOpen)
  useEffect(() => {
    // Only trigger state changes when isOpen transitions from false to true
    if (isOpen && !prevIsOpenRef.current) {
      inputRef.current?.focus()
      // Reset state synchronously before mount completes
      /* eslint-disable react-hooks/set-state-in-effect -- State reset on modal open is intentional */
      setQueryState('')
      setSelectedIndex(0)
      /* eslint-enable react-hooks/set-state-in-effect */
    }
    prevIsOpenRef.current = isOpen
  }, [isOpen])

  // Keyboard navigation
  const handleKeyDown = (event: React.KeyboardEvent) => {
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault()
        setSelectedIndex((prev) => (prev + 1) % allItems.length)
        break
      case 'ArrowUp':
        event.preventDefault()
        setSelectedIndex((prev) => (prev - 1 + allItems.length) % allItems.length)
        break
      case 'Enter':
        event.preventDefault()
        if (allItems[selectedIndex]) {
          allItems[selectedIndex].action()
          onClose()
        }
        break
      case 'Escape':
        event.preventDefault()
        onClose()
        break
    }
  }

  // Scroll selected item into view
  useEffect(() => {
    if (listRef.current) {
      const selectedElement = listRef.current.querySelector('[data-selected="true"]')
      selectedElement?.scrollIntoView({ block: 'nearest' })
    }
  }, [selectedIndex])

  if (!isOpen) return null

  return createPortal(
    <div
      className="fixed inset-0 z-[var(--z-modal)] flex items-start justify-center pt-[15vh]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="command-palette-title"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm animate-fade-in"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Palette */}
      <div
        className="
          relative w-full max-w-xl mx-4
          bg-surface-elevated rounded-xl
          border border-border-light
          shadow-modal
          overflow-hidden
          animate-scale-in
        "
      >
        {/* Search input */}
        <div className="flex items-center gap-3 px-4 border-b border-border-light">
          <SearchIcon className="w-5 h-5 text-fg-muted flex-shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            className="
              flex-1 py-4
              bg-transparent text-body-lg text-fg
              placeholder:text-fg-placeholder
              focus:outline-none
            "
            id="command-palette-title"
          />
          <kbd className="px-2 py-1 text-label-xs text-fg-muted bg-surface-tertiary rounded border border-border-light">
            ESC
          </kbd>
        </div>

        {/* Results */}
        <div
          ref={listRef}
          className="max-h-[400px] overflow-y-auto py-2"
          role="listbox"
          aria-label="Commands"
        >
          {Object.entries(groupedCommands).length === 0 ? (
            <div className="px-4 py-8 text-center">
              <p className="text-body-md text-fg-muted">No results found</p>
              <p className="text-body-sm text-fg-placeholder mt-1">
                Try a different search term
              </p>
            </div>
          ) : (
            Object.entries(groupedCommands).map(([category, items]) => (
              <div key={category} className="mb-2">
                {/* Category header */}
                <div className="px-4 py-2">
                  <span className="text-label-xs text-fg-muted uppercase tracking-wider">
                    {category}
                  </span>
                </div>

                {/* Items */}
                {items.map((item) => {
                  const itemIndex = allItems.indexOf(item)
                  const isSelected = itemIndex === selectedIndex

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        item.action()
                        onClose()
                      }}
                      onMouseEnter={() => setSelectedIndex(itemIndex)}
                      data-selected={isSelected}
                      className={`
                        w-full flex items-center gap-3 px-4 py-2.5
                        text-left transition-colors duration-75
                        ${isSelected ? 'bg-brand-primary-subtle' : 'hover:bg-surface-hover'}
                      `}
                      role="option"
                      aria-selected={isSelected}
                    >
                      {/* Icon */}
                      {item.icon && (
                        <span
                          className={`
                            flex-shrink-0
                            ${isSelected ? 'text-brand' : 'text-fg-muted'}
                          `}
                        >
                          {item.icon}
                        </span>
                      )}

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <p
                          className={`
                            text-label-md truncate
                            ${isSelected ? 'text-brand' : 'text-fg'}
                          `}
                        >
                          {item.label}
                        </p>
                        {item.description && (
                          <p className="text-body-sm text-fg-muted truncate">
                            {item.description}
                          </p>
                        )}
                      </div>

                      {/* Enter hint for selected */}
                      {isSelected && (
                        <kbd className="px-1.5 py-0.5 text-label-xs text-brand bg-surface rounded border border-brand-primary-subtle">
                          Enter
                        </kbd>
                      )}
                    </button>
                  )
                })}
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-4 py-3 border-t border-border-light bg-surface-tertiary/50">
          <div className="flex items-center gap-4 text-body-xs text-fg-muted">
            <span className="flex items-center gap-1">
              <kbd className="px-1 py-0.5 bg-surface rounded border border-border-light">↑</kbd>
              <kbd className="px-1 py-0.5 bg-surface rounded border border-border-light">↓</kbd>
              <span>Navigate</span>
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1 py-0.5 bg-surface rounded border border-border-light">Enter</kbd>
              <span>Select</span>
            </span>
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}

// ============================================================================
// Icons
// ============================================================================

function SearchIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
    </svg>
  )
}

function HomeIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
    </svg>
  )
}

function DocumentIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
    </svg>
  )
}

function WalletIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a2.25 2.25 0 00-2.25-2.25H15a3 3 0 11-6 0H5.25A2.25 2.25 0 003 12m18 0v6a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 18v-6m18 0V9M3 12V9m18 0a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 9m18 0V6a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 6v3" />
    </svg>
  )
}

function UploadIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
    </svg>
  )
}

function VerifyIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
    </svg>
  )
}

function SettingsIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.24-.438.613-.431.992a6.759 6.759 0 010 .255c-.007.378.138.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 010-.255c.007-.378-.138-.75-.43-.99l-1.004-.828a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.281z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  )
}

export default CommandPalette
