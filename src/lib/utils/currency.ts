/**
 * Currency Utilities
 *
 * Shared utilities for formatting and parsing currency values.
 * Handles conversion between kobo (smallest unit) and naira (display unit).
 */

/**
 * Format a kobo amount as currency string
 *
 * @param kobo - Amount in kobo (smallest unit, e.g., 10000 = ₦100.00)
 * @param currency - Currency code (default: 'NGN')
 * @param options - Additional Intl.NumberFormat options
 * @returns Formatted currency string (e.g., "₦100")
 *
 * @example
 * formatCurrency(10000) // "₦100"
 * formatCurrency(5000, 'USD') // "$50.00"
 */
export function formatCurrency(
  kobo: number,
  currency: string = 'NGN',
  options?: Intl.NumberFormatOptions
): string {
  const defaultOptions: Intl.NumberFormatOptions = {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: currency === 'NGN' ? 0 : 2,
    ...options,
  }

  // For NGN, convert kobo to naira (divide by 100)
  // For other currencies, assume amount is already in main unit
  const amount = currency === 'NGN' ? kobo / 100 : kobo

  return new Intl.NumberFormat('en-NG', defaultOptions).format(amount)
}

/**
 * Parse a formatted currency string back to kobo
 *
 * @param formatted - Formatted currency string (e.g., "₦100" or "100.00")
 * @returns Amount in kobo
 *
 * @example
 * parseCurrency("₦100") // 10000
 * parseCurrency("100.50") // 10050
 */
export function parseCurrency(formatted: string): number {
  // Remove currency symbols and spaces
  const cleaned = formatted.replace(/[₦$€£,\s]/g, '')
  const amount = parseFloat(cleaned) || 0
  // Convert to kobo (multiply by 100)
  return Math.round(amount * 100)
}

/**
 * Format a kobo amount as a simple number string (no currency symbol)
 *
 * @param kobo - Amount in kobo
 * @returns Formatted number string (e.g., "100")
 *
 * @example
 * formatAmount(10000) // "100"
 */
export function formatAmount(kobo: number): string {
  return (kobo / 100).toFixed(0)
}

