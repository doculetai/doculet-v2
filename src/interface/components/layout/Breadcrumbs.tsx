'use client'

/**
 * Breadcrumbs Component
 *
 * Navigation breadcrumbs for hierarchical page structure.
 * Supports custom separators and truncation for long paths.
 */

import { Fragment, type ReactNode } from 'react'
import Link from 'next/link'

// ============================================================================
// Types
// ============================================================================

export interface BreadcrumbItem {
  label: string
  href?: string
  icon?: ReactNode
}

export interface BreadcrumbsProps {
  items: BreadcrumbItem[]
  separator?: ReactNode
  maxItems?: number
  className?: string
}

// ============================================================================
// Icons
// ============================================================================

function ChevronRightIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={2}
      stroke="currentColor"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
    </svg>
  )
}

function HomeIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25"
      />
    </svg>
  )
}

// ============================================================================
// Breadcrumbs Component
// ============================================================================

export function Breadcrumbs({
  items,
  separator,
  maxItems = 4,
  className = '',
}: BreadcrumbsProps) {
  const defaultSeparator = <ChevronRightIcon className="w-3.5 h-3.5" />

  // Truncate if too many items
  let displayItems = items
  let showEllipsis = false

  if (items.length > maxItems) {
    const firstItem = items[0]
    const lastItems = items.slice(-2)
    displayItems = firstItem ? [firstItem, ...lastItems] : lastItems
    showEllipsis = true
  }

  return (
    <nav aria-label="Breadcrumb" className={className}>
      <ol className="flex items-center gap-1.5 text-body-sm">
        {displayItems.map((item, index) => {
          const isFirst = index === 0
          const isLast = index === displayItems.length - 1
          const showEllipsisAfterFirst = showEllipsis && isFirst

          return (
            <Fragment key={item.href ?? item.label}>
              <li className="flex items-center gap-1.5">
                {item.href && !isLast ? (
                  <Link
                    href={item.href}
                    className="
                      flex items-center gap-1.5
                      text-fg-muted hover:text-fg
                      transition-colors duration-150
                    "
                  >
                    {isFirst && !item.icon && <HomeIcon className="w-4 h-4" />}
                    {item.icon}
                    <span className="max-w-[120px] truncate">{item.label}</span>
                  </Link>
                ) : (
                  <span
                    className={`
                      flex items-center gap-1.5
                      ${isLast ? 'text-fg font-medium' : 'text-fg-muted'}
                    `}
                    aria-current={isLast ? 'page' : undefined}
                  >
                    {isFirst && !item.icon && <HomeIcon className="w-4 h-4" />}
                    {item.icon}
                    <span className="max-w-[200px] truncate">{item.label}</span>
                  </span>
                )}
              </li>

              {/* Separator */}
              {!isLast && (
                <li className="text-fg-placeholder" aria-hidden="true">
                  {separator ?? defaultSeparator}
                </li>
              )}

              {/* Ellipsis for truncated items */}
              {showEllipsisAfterFirst && (
                <>
                  <li className="text-fg-placeholder px-1" aria-hidden="true">
                    ...
                  </li>
                  <li className="text-fg-placeholder" aria-hidden="true">
                    {separator ?? defaultSeparator}
                  </li>
                </>
              )}
            </Fragment>
          )
        })}
      </ol>
    </nav>
  )
}

export default Breadcrumbs
