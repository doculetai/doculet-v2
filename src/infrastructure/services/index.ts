/**
 * External Service Adapters
 *
 * Anti-corruption layer adapters for third-party services.
 * Each adapter follows a consistent pattern:
 * - types.ts: API types and configuration
 * - *-client.ts: Low-level HTTP client
 * - *-adapter.ts: Domain adapter implementing domain interface
 *
 * The adapters protect the domain from external API changes
 * by translating external responses to domain types.
 */

// Identity verification (Dojah)
export * from './dojah'

// Bank verification (Mono)
export * from './mono'

// Payment processing (Paystack)
export * from './paystack'

// Email service (Resend)
export * from './email'

// SMS service (Termii)
export * from './termii'

// OCR service (Tesseract)
export * from './ocr'

// AI service (Claude, OpenAI)
export * from './ai'

// Banking analysis services
export * from './banking'
