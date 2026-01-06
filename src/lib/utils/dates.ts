/**
 * Date Utilities
 *
 * Shared utilities for formatting and manipulating dates.
 * Provides consistent date formatting across the application.
 */

import { formatDistanceToNow, format, parseISO, isValid } from 'date-fns'

/**
 * Format a date as relative time (e.g., "2 hours ago")
 *
 * @param date - Date string, Date object, or timestamp
 * @param options - Additional formatDistanceToNow options
 * @returns Formatted relative time string
 *
 * @example
 * formatRelativeTime('2024-01-01T00:00:00Z') // "2 hours ago"
 * formatRelativeTime(new Date()) // "just now"
 */
export function formatRelativeTime(
  date: string | Date | number,
  options?: { addSuffix?: boolean; includeSeconds?: boolean }
): string {
  try {
    const dateObj = typeof date === 'string' ? parseISO(date) : new Date(date)
    if (!isValid(dateObj)) {
      return 'Invalid date'
    }
    return formatDistanceToNow(dateObj, {
      addSuffix: true,
      ...options,
    })
  } catch {
    return 'Invalid date'
  }
}

/**
 * Format a date for display (e.g., "Jan 1, 2024")
 *
 * @param date - Date string, Date object, or timestamp
 * @param formatStr - Date format string (default: 'MMM d, yyyy')
 * @returns Formatted date string
 *
 * @example
 * formatDate('2024-01-01T00:00:00Z') // "Jan 1, 2024"
 * formatDate(new Date(), 'yyyy-MM-dd') // "2024-01-01"
 */
export function formatDate(
  date: string | Date | number | undefined | null,
  formatStr: string = 'MMM d, yyyy'
): string {
  if (!date) return 'N/A'
  try {
    const dateObj = typeof date === 'string' ? parseISO(date) : new Date(date)
    if (!isValid(dateObj)) {
      return 'Invalid date'
    }
    return format(dateObj, formatStr)
  } catch {
    return 'Invalid date'
  }
}

/**
 * Format a date and time for display (e.g., "Jan 1, 2024 at 3:45 PM")
 *
 * @param date - Date string, Date object, or timestamp
 * @returns Formatted date and time string
 *
 * @example
 * formatDateTime('2024-01-01T15:45:00Z') // "Jan 1, 2024 at 3:45 PM"
 */
export function formatDateTime(date: string | Date | number | undefined | null): string {
  if (!date) return 'N/A'
  try {
    const dateObj = typeof date === 'string' ? parseISO(date) : new Date(date)
    if (!isValid(dateObj)) {
      return 'Invalid date'
    }
    return format(dateObj, 'MMM d, yyyy \'at\' h:mm a')
  } catch {
    return 'Invalid date'
  }
}

/**
 * Format a date for API/ISO format (e.g., "2024-01-01T00:00:00Z")
 *
 * @param date - Date object or timestamp
 * @returns ISO date string
 *
 * @example
 * formatISO(new Date()) // "2024-01-01T00:00:00.000Z"
 */
export function formatISO(date: Date | number): string {
  const dateObj = typeof date === 'number' ? new Date(date) : date
  return dateObj.toISOString()
}

/**
 * Check if a date is in the past
 *
 * @param date - Date string, Date object, or timestamp
 * @returns True if date is in the past
 */
export function isPast(date: string | Date | number): boolean {
  try {
    const dateObj = typeof date === 'string' ? parseISO(date) : new Date(date)
    return isValid(dateObj) && dateObj < new Date()
  } catch {
    return false
  }
}

/**
 * Check if a date is in the future
 *
 * @param date - Date string, Date object, or timestamp
 * @returns True if date is in the future
 */
export function isFuture(date: string | Date | number): boolean {
  try {
    const dateObj = typeof date === 'string' ? parseISO(date) : new Date(date)
    return isValid(dateObj) && dateObj > new Date()
  } catch {
    return false
  }
}

