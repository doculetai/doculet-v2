'use client'

/**
 * Feature Accordion
 *
 * Reusable accordion component for expandable sections.
 * Used in solutions page and other marketing pages.
 */

import { useState, ReactNode } from 'react'
import { ArrowRight, LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface AccordionItem {
  id: string
  title: string
  subtitle?: string
  icon?: LucideIcon
  content: ReactNode
  defaultOpen?: boolean
}

export interface FeatureAccordionProps {
  items: AccordionItem[]
  /** Allow multiple items open at once */
  allowMultiple?: boolean
  /** Callback when an item is toggled */
  onToggle?: (id: string, isOpen: boolean) => void
  /** Scroll to item when opened */
  scrollOnOpen?: boolean
  scrollOffset?: number
}

export function FeatureAccordion({
  items,
  allowMultiple = false,
  onToggle,
  scrollOnOpen = false,
  scrollOffset = 80,
}: FeatureAccordionProps) {
  const [openItems, setOpenItems] = useState<Set<string>>(
    new Set(items.filter((item) => item.defaultOpen).map((item) => item.id))
  )

  const toggleItem = (id: string) => {
    setOpenItems((prev) => {
      const newSet = allowMultiple ? new Set(prev) : new Set<string>()
      
      if (prev.has(id)) {
        newSet.delete(id)
        onToggle?.(id, false)
      } else {
        newSet.add(id)
        onToggle?.(id, true)
        
        if (scrollOnOpen) {
          setTimeout(() => {
            const element = document.getElementById(id)
            if (element) {
              const elementPosition = element.getBoundingClientRect().top
              const offsetPosition = elementPosition + window.pageYOffset - scrollOffset
              window.scrollTo({
                top: offsetPosition,
                behavior: 'smooth',
              })
            }
          }, 100)
        }
      }
      
      return newSet
    })
  }

  return (
    <div className="space-y-4">
      {items.map((item) => {
        const isOpen = openItems.has(item.id)
        const Icon = item.icon

        return (
          <div
            key={item.id}
            id={item.id}
            className={cn(
              'bg-white rounded-[12px] border transition-all duration-500',
              isOpen
                ? 'border-[var(--brand-primary)] shadow-marketing-card-hover'
                : 'border-[var(--marketing-border)] hover:border-[var(--marketing-border-hover)]'
            )}
            style={{ scrollMarginTop: `${scrollOffset}px` }}
          >
            {/* Accordion Header */}
            <button
              onClick={() => toggleItem(item.id)}
              className="w-full flex items-center gap-4 p-6 text-left transition-colors hover:bg-[var(--marketing-bg-light)]"
              aria-expanded={isOpen}
              aria-controls={`${item.id}-content`}
            >
              {Icon && (
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0"
                  style={{ backgroundColor: 'var(--brand-primary)' }}
                >
                  <Icon className="w-6 h-6 text-white" />
                </div>
              )}

              <div className="flex-1 min-w-0">
                <h3
                  className="text-xl font-semibold mb-1"
                  style={{ color: 'var(--marketing-text-primary)' }}
                >
                  {item.title}
                </h3>
                {item.subtitle && (
                  <p className="text-sm" style={{ color: 'var(--marketing-text-muted)' }}>
                    {item.subtitle}
                  </p>
                )}
              </div>

              <ArrowRight
                className={cn(
                  'w-5 h-5 flex-shrink-0 transition-transform duration-200',
                  isOpen && 'rotate-90'
                )}
                style={{ color: 'var(--marketing-text-muted)' }}
              />
            </button>

            {/* Accordion Content */}
            <div
              id={`${item.id}-content`}
              className={cn(
                'overflow-hidden transition-all duration-500',
                isOpen ? 'max-h-[10000px] opacity-100' : 'max-h-0 opacity-0'
              )}
            >
              <div className="px-6 pb-6">{item.content}</div>
            </div>
          </div>
        )
      })}
    </div>
  )
}

