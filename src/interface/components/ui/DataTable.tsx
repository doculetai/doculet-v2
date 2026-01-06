'use client'

/**
 * DataTable Component
 *
 * A refined data table with sorting, selection, and row actions.
 * Designed for server-side data management with callbacks for
 * sort and selection changes.
 *
 * @example
 * <DataTable
 *   data={users}
 *   columns={[
 *     { id: 'name', header: 'Name', accessorKey: 'name', sortable: true },
 *     { id: 'email', header: 'Email', accessorKey: 'email' },
 *   ]}
 *   getRowId={(row) => row.id}
 *   onSort={(columnId, direction) => handleSort(columnId, direction)}
 * />
 */

import {
  useState,
  useCallback,
  useMemo,
  useRef,
  useEffect,
  type ReactNode,
} from 'react'
import {
  ChevronDown,
  ChevronUp,
  ChevronsUpDown,
  MoreHorizontal,
} from 'lucide-react'

import { cn } from '@/lib/utils'

// =============================================================================
// Types
// =============================================================================

export type SortDirection = 'asc' | 'desc' | null

export interface ColumnDef<T> {
  /** Unique column identifier */
  id: string
  /** Column header content */
  header: string | ReactNode
  /** Key to access data from row object */
  accessorKey?: keyof T
  /** Custom accessor function for complex data */
  accessorFn?: (row: T) => ReactNode
  /** Custom cell renderer */
  cell?: (props: { row: T; value: unknown }) => ReactNode
  /** Enable sorting for this column */
  sortable?: boolean
  /** Column width (CSS value) */
  width?: string | number
  /** Minimum column width */
  minWidth?: string | number
  /** Text alignment */
  align?: 'left' | 'center' | 'right'
  /** Additional class name */
  className?: string
}

export interface RowAction<T> {
  /** Unique action identifier */
  id: string
  /** Action label */
  label: string
  /** Optional icon */
  icon?: ReactNode
  /** Click handler */
  onClick: (row: T) => void
  /** Visual variant */
  variant?: 'default' | 'danger'
  /** Disable for specific rows */
  disabled?: (row: T) => boolean
  /** Hide for specific rows */
  hidden?: (row: T) => boolean
}

export interface DataTableProps<T> {
  /** Data array to display */
  data: T[]
  /** Column definitions */
  columns: ColumnDef<T>[]
  /** Function to get unique row ID */
  getRowId: (row: T) => string
  /** Row actions menu items */
  rowActions?: RowAction<T>[]
  /** Callback when sort changes (server-side) */
  onSort?: (columnId: string, direction: SortDirection) => void
  /** Callback when selection changes */
  onSelectionChange?: (selectedIds: string[]) => void
  /** Callback when row is clicked */
  onRowClick?: (row: T) => void
  /** Show loading state */
  isLoading?: boolean
  /** Empty state message */
  emptyMessage?: string
  /** Empty state icon */
  emptyIcon?: ReactNode
  /** Enable row selection */
  selectable?: boolean
  /** Use striped rows */
  striped?: boolean
  /** Enable row hover effect */
  hoverable?: boolean
  /** Compact row height */
  compact?: boolean
  /** Sticky header on scroll */
  stickyHeader?: boolean
  /** Additional class name */
  className?: string
}

// =============================================================================
// Sub-components
// =============================================================================

/**
 * Checkbox for row selection
 */
function Checkbox({
  checked,
  indeterminate,
  onChange,
  disabled,
  className,
  label,
}: {
  checked: boolean
  indeterminate?: boolean
  onChange: () => void
  disabled?: boolean
  className?: string
  label?: string
}) {
  const ref = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (ref.current) {
      ref.current.indeterminate = indeterminate ?? false
    }
  }, [indeterminate])

  return (
    <input
      ref={ref}
      type="checkbox"
      checked={checked}
      onChange={onChange}
      disabled={disabled}
      aria-label={label}
      className={cn(
        'w-4 h-4 rounded border-border-medium',
        'text-brand accent-brand',
        'focus:ring-2 focus:ring-brand/20 focus:ring-offset-0',
        'transition-colors duration-150 cursor-pointer',
        disabled && 'opacity-50 cursor-not-allowed',
        className
      )}
    />
  )
}

/**
 * Sort indicator icon
 */
function SortIcon({ direction }: { direction: SortDirection }) {
  if (direction === 'asc') {
    return <ChevronUp className="w-4 h-4 text-brand" />
  }
  if (direction === 'desc') {
    return <ChevronDown className="w-4 h-4 text-brand" />
  }
  return <ChevronsUpDown className="w-4 h-4 text-fg-muted" />
}

/**
 * Row actions dropdown menu
 */
function ActionMenu<T>({
  row,
  actions,
}: {
  row: T
  actions: RowAction<T>[]
}) {
  const [isOpen, setIsOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  // Close on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const visibleActions = actions.filter((action) => !action.hidden?.(row))
  if (visibleActions.length === 0) return null

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          setIsOpen(!isOpen)
        }}
        className={cn(
          'p-1.5 rounded-md',
          'text-fg-muted hover:text-fg hover:bg-surface-hover',
          'focus:outline-none focus:ring-2 focus:ring-brand/20',
          'transition-colors duration-150',
          isOpen && 'bg-surface-hover text-fg'
        )}
        aria-label="Row actions"
        aria-expanded={isOpen}
        aria-haspopup="menu"
      >
        <MoreHorizontal className="w-4 h-4" />
      </button>

      {isOpen && (
        <div
          role="menu"
          className={cn(
            'absolute right-0 top-full mt-1 z-dropdown',
            'min-w-[160px] py-1',
            'bg-surface rounded-lg',
            'shadow-dropdown border border-border-light',
            'animate-fade-in'
          )}
        >
          {visibleActions.map((action) => (
            <button
              key={action.id}
              type="button"
              role="menuitem"
              onClick={(e) => {
                e.stopPropagation()
                action.onClick(row)
                setIsOpen(false)
              }}
              disabled={action.disabled?.(row)}
              className={cn(
                'w-full px-3 py-2 text-left text-body-sm',
                'flex items-center gap-2',
                'transition-colors duration-150',
                action.variant === 'danger'
                  ? 'text-error hover:bg-error-bg'
                  : 'text-fg hover:bg-surface-hover',
                action.disabled?.(row) && 'opacity-50 cursor-not-allowed'
              )}
            >
              {action.icon && (
                <span className="w-4 h-4 flex-shrink-0">{action.icon}</span>
              )}
              {action.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// =============================================================================
// Main DataTable Component
// =============================================================================

export function DataTable<T>({
  data,
  columns,
  getRowId,
  rowActions,
  onSort,
  onSelectionChange,
  onRowClick,
  isLoading = false,
  emptyMessage = 'No data available',
  emptyIcon,
  selectable = false,
  striped = false,
  hoverable = true,
  compact = false,
  stickyHeader = false,
  className,
}: DataTableProps<T>) {
  // Local state for sort (controlled externally via onSort callback)
  const [sortColumn, setSortColumn] = useState<string | null>(null)
  const [sortDirection, setSortDirection] = useState<SortDirection>(null)
  const [selectedRows, setSelectedRows] = useState<Set<string>>(new Set<string>())

  // Derived state
  const isAllSelected = selectedRows.size === data.length && data.length > 0
  const isSomeSelected = selectedRows.size > 0 && !isAllSelected
  const hasRowActions = rowActions && rowActions.length > 0

  // Handle sort click
  const handleSort = useCallback(
    (columnId: string) => {
      let newDirection: SortDirection = 'asc'
      if (sortColumn === columnId) {
        if (sortDirection === 'asc') newDirection = 'desc'
        else if (sortDirection === 'desc') newDirection = null
      }
      setSortColumn(newDirection ? columnId : null)
      setSortDirection(newDirection)
      onSort?.(columnId, newDirection)
    },
    [sortColumn, sortDirection, onSort]
  )

  // Handle row selection
  const toggleRow = useCallback(
    (id: string) => {
      setSelectedRows((prev) => {
        const next = new Set(prev)
        if (next.has(id)) next.delete(id)
        else next.add(id)
        onSelectionChange?.(Array.from(next))
        return next
      })
    },
    [onSelectionChange]
  )

  // Handle select all
  const toggleAll = useCallback(() => {
    setSelectedRows((prev) => {
      const next = prev.size === data.length ? new Set<string>() : new Set(data.map(getRowId))
      onSelectionChange?.(Array.from(next))
      return next
    })
  }, [data, getRowId, onSelectionChange])

  // Get cell value
  const getCellValue = useCallback(
    (row: T, column: ColumnDef<T>): unknown => {
      if (column.accessorFn) return column.accessorFn(row)
      if (column.accessorKey) return row[column.accessorKey]
      return null
    },
    []
  )

  // Calculate total columns for colspan
  const totalColumns = useMemo(
    () => columns.length + (selectable ? 1 : 0) + (hasRowActions ? 1 : 0),
    [columns.length, selectable, hasRowActions]
  )

  return (
    <div className={cn('w-full', className)}>
      <div className="overflow-x-auto rounded-lg border border-border-light">
        <table className="w-full">
          {/* Header */}
          <thead
            className={cn(
              'bg-surface-cream border-b border-border-light',
              stickyHeader && 'sticky top-0 z-sticky'
            )}
          >
            <tr>
              {/* Selection checkbox column */}
              {selectable && (
                <th className="w-10 px-4 py-3">
                  <Checkbox
                    checked={isAllSelected}
                    indeterminate={isSomeSelected}
                    onChange={toggleAll}
                    label="Select all rows"
                  />
                </th>
              )}

              {/* Data columns */}
              {columns.map((column) => (
                <th
                  key={column.id}
                  className={cn(
                    'px-4 text-label-sm font-semibold text-fg',
                    compact ? 'py-2' : 'py-3',
                    column.align === 'center' && 'text-center',
                    column.align === 'right' && 'text-right',
                    column.sortable && 'cursor-pointer select-none hover:bg-surface-hover',
                    column.className
                  )}
                  style={{
                    width: column.width,
                    minWidth: column.minWidth,
                  }}
                  onClick={() => column.sortable && handleSort(column.id)}
                  aria-sort={
                    sortColumn === column.id
                      ? sortDirection === 'asc'
                        ? 'ascending'
                        : sortDirection === 'desc'
                        ? 'descending'
                        : undefined
                      : undefined
                  }
                >
                  <div
                    className={cn(
                      'flex items-center gap-1',
                      column.align === 'center' && 'justify-center',
                      column.align === 'right' && 'justify-end'
                    )}
                  >
                    {column.header}
                    {column.sortable && (
                      <SortIcon
                        direction={sortColumn === column.id ? sortDirection : null}
                      />
                    )}
                  </div>
                </th>
              ))}

              {/* Actions column */}
              {hasRowActions && <th className="w-10 px-2" aria-label="Actions" />}
            </tr>
          </thead>

          {/* Body */}
          <tbody className="bg-surface divide-y divide-border-light">
            {isLoading ? (
              // Loading skeleton rows
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={`skeleton-${i}`}>
                  {selectable && <td className="px-4 py-3" />}
                  {columns.map((column) => (
                    <td key={column.id} className={cn('px-4', compact ? 'py-2' : 'py-3')}>
                      <div className="h-4 bg-surface-tertiary rounded animate-skeleton" />
                    </td>
                  ))}
                  {hasRowActions && <td className="px-2 py-3" />}
                </tr>
              ))
            ) : data.length === 0 ? (
              // Empty state
              <tr>
                <td colSpan={totalColumns} className="px-4 py-12 text-center">
                  <div className="flex flex-col items-center gap-2 text-fg-muted">
                    {emptyIcon && (
                      <div className="w-12 h-12 text-fg-disabled">{emptyIcon}</div>
                    )}
                    <p className="text-body-md">{emptyMessage}</p>
                  </div>
                </td>
              </tr>
            ) : (
              // Data rows
              data.map((row, rowIndex) => {
                const rowId = getRowId(row)
                const isSelected = selectedRows.has(rowId)

                return (
                  <tr
                    key={rowId}
                    onClick={() => onRowClick?.(row)}
                    className={cn(
                      'group transition-colors duration-150',
                      onRowClick && 'cursor-pointer',
                      isSelected && 'bg-brand/5',
                      !isSelected && striped && rowIndex % 2 === 1 && 'bg-surface-cream/50',
                      !isSelected && hoverable && 'hover:bg-surface-hover'
                    )}
                  >
                    {/* Selection checkbox */}
                    {selectable && (
                      <td className="px-4">
                        <Checkbox
                          checked={isSelected}
                          onChange={() => toggleRow(rowId)}
                          label={`Select row ${rowIndex + 1}`}
                        />
                      </td>
                    )}

                    {/* Data cells */}
                    {columns.map((column) => {
                      const value = getCellValue(row, column)

                      return (
                        <td
                          key={column.id}
                          className={cn(
                            'px-4 text-body-sm',
                            compact ? 'py-2' : 'py-3',
                            column.align === 'center' && 'text-center',
                            column.align === 'right' && 'text-right',
                            column.className
                          )}
                        >
                          {column.cell ? (
                            column.cell({ row, value })
                          ) : (
                            <span className="truncate">{String(value ?? '')}</span>
                          )}
                        </td>
                      )
                    })}

                    {/* Row actions */}
                    {hasRowActions && (
                      <td className="px-2">
                        <ActionMenu row={row} actions={rowActions} />
                      </td>
                    )}
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

DataTable.displayName = 'DataTable'

export default DataTable
