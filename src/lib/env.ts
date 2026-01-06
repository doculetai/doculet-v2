/**
 * Environment Variable Validation System
 *
 * This module provides type-safe, validated access to environment variables
 * following Clean Architecture principles. Environment configuration is treated
 * as an infrastructure concern and is validated at application startup.
 *
 * ## Architecture Notes
 *
 * - Server variables (`env`) are NEVER exposed to client bundles
 * - Public variables (`publicEnv`) are safe for client-side use
 * - Validation happens at import time (fail-fast approach)
 * - Type interfaces are exported for dependency injection in the domain layer
 *
 * ## Usage
 *
 * ```typescript
 * // Server-side only (API routes, server actions, server components)
 * import { env } from '@/lib/env'
 * const apiKey = env.PAYSTACK_SECRET_KEY
 *
 * // Client-safe (can be used anywhere)
 * import { publicEnv } from '@/lib/env'
 * const supabaseUrl = publicEnv.NEXT_PUBLIC_SUPABASE_URL
 *
 * // For dependency injection (domain layer)
 * import type { ServerEnvironment, PublicEnvironment } from '@/lib/env'
 * ```
 *
 * @module lib/env
 */

import { z } from 'zod'

// =============================================================================
// Custom Validators
// =============================================================================

/**
 * Non-empty string validator that trims whitespace
 */
const nonEmptyString = z.string().trim().min(1, 'Value cannot be empty')

/**
 * URL validator that ensures valid URL format
 */
const urlString = z.string().trim().url('Invalid URL format')

/**
 * Optional string that returns undefined if empty
 */
const optionalString = z
  .string()
  .optional()
  .transform((val) => (val && val.trim() ? val.trim() : undefined))

/**
 * Email validator
 */
const emailString = z.string().trim().email('Invalid email format')

// =============================================================================
// Server Environment Schema
// =============================================================================

/**
 * Schema for server-only environment variables.
 * These are NEVER exposed to the client bundle.
 */
const serverEnvSchema = z.object({
  // ---------------------------------------------------------------------------
  // Node Environment
  // ---------------------------------------------------------------------------
  /**
   * Current runtime environment
   * @default 'development'
   */
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),

  // ---------------------------------------------------------------------------
  // Supabase (Server-only)
  // ---------------------------------------------------------------------------
  /**
   * Supabase service role key for admin operations.
   * Bypasses Row Level Security - handle with extreme care!
   */
  SUPABASE_SERVICE_ROLE_KEY: nonEmptyString,

  // ---------------------------------------------------------------------------
  // Database URLs (if using direct connections)
  // ---------------------------------------------------------------------------
  /**
   * Direct PostgreSQL connection URL for migrations/admin tasks
   * Optional - not all deployments need direct DB access
   */
  DATABASE_URL: optionalString,

  /**
   * Connection pooling URL (e.g., for serverless environments)
   */
  DATABASE_POOLING_URL: optionalString,

  // ---------------------------------------------------------------------------
  // Identity Verification - Dojah
  // ---------------------------------------------------------------------------
  /**
   * Dojah API key for identity verification requests
   */
  DOJAH_API_KEY: optionalString,

  /**
   * Dojah application ID
   */
  DOJAH_APP_ID: optionalString,

  /**
   * Dojah secret key for webhook verification
   */
  DOJAH_SECRET_KEY: optionalString,

  /**
   * Dojah API base URL (defaults to sandbox for safety)
   * @default 'https://sandbox.dojah.io'
   */
  DOJAH_BASE_URL: z
    .string()
    .url()
    .optional()
    .default('https://sandbox.dojah.io'),

  /**
   * Dojah environment mode
   * @default 'sandbox'
   */
  DOJAH_ENV: z.enum(['sandbox', 'production']).optional().default('sandbox'),

  // ---------------------------------------------------------------------------
  // Banking Integration - Mono
  // ---------------------------------------------------------------------------
  /**
   * Mono secret key for server-side banking operations
   */
  MONO_SECRET_KEY: optionalString,

  // ---------------------------------------------------------------------------
  // Payment Processing - Paystack
  // ---------------------------------------------------------------------------
  /**
   * Paystack secret key for payment processing
   */
  PAYSTACK_SECRET_KEY: optionalString,

  /**
   * Paystack webhook secret for verifying webhook signatures
   */
  PAYSTACK_WEBHOOK_SECRET: optionalString,

  /**
   * Paystack API base URL
   * @default 'https://api.paystack.co'
   */
  PAYSTACK_BASE_URL: z
    .string()
    .url()
    .optional()
    .default('https://api.paystack.co'),

  // ---------------------------------------------------------------------------
  // Email Service - Resend
  // ---------------------------------------------------------------------------
  /**
   * Resend API key for sending transactional emails
   */
  RESEND_API_KEY: optionalString,

  /**
   * Default sender email address
   */
  FROM_EMAIL: emailString.optional(),

  /**
   * Default sender display name
   */
  FROM_NAME: optionalString,

  /**
   * Reply-to email address
   */
  REPLY_TO_EMAIL: emailString.optional(),

  // ---------------------------------------------------------------------------
  // SMS/OTP Service - Termii
  // ---------------------------------------------------------------------------
  /**
   * Termii API key for SMS/OTP services
   */
  TERMII_API_KEY: optionalString,

  /**
   * Termii sender ID (registered with carriers)
   */
  TERMII_SENDER_ID: optionalString,

  // ---------------------------------------------------------------------------
  // AI Services - Anthropic Claude
  // ---------------------------------------------------------------------------
  /**
   * Anthropic API key for Claude AI services
   */
  ANTHROPIC_API_KEY: optionalString,

  // ---------------------------------------------------------------------------
  // AI Services - OpenAI
  // ---------------------------------------------------------------------------
  /**
   * OpenAI API key for GPT models
   */
  OPENAI_API_KEY: optionalString,

  // ---------------------------------------------------------------------------
  // Background Jobs - Inngest
  // ---------------------------------------------------------------------------
  /**
   * Inngest event key for sending events
   */
  INNGEST_EVENT_KEY: optionalString,

  /**
   * Inngest signing key for webhook verification
   */
  INNGEST_SIGNING_KEY: optionalString,

  // ---------------------------------------------------------------------------
  // Caching - Vercel KV
  // ---------------------------------------------------------------------------
  /**
   * Vercel KV REST API URL
   */
  KV_REST_API_URL: optionalString,

  /**
   * Vercel KV REST API token
   */
  KV_REST_API_TOKEN: optionalString,

  // ---------------------------------------------------------------------------
  // Feature Flags & Configuration
  // ---------------------------------------------------------------------------
  /**
   * Enable event store for domain events
   */
  USE_EVENT_STORE: z
    .string()
    .optional()
    .default('false')
    .transform((val) => val === 'true'),

  /**
   * Enable Inngest for background job processing
   */
  USE_INNGEST: z
    .string()
    .optional()
    .default('false')
    .transform((val) => val === 'true'),
})

// =============================================================================
// Public Environment Schema
// =============================================================================

/**
 * Schema for public environment variables.
 * These are safe to expose to the client bundle (prefixed with NEXT_PUBLIC_).
 */
const publicEnvSchema = z.object({
  // ---------------------------------------------------------------------------
  // Supabase (Public)
  // ---------------------------------------------------------------------------
  /**
   * Supabase project URL
   */
  NEXT_PUBLIC_SUPABASE_URL: urlString,

  /**
   * Supabase anonymous key for client-side operations
   * Subject to Row Level Security policies
   */
  NEXT_PUBLIC_SUPABASE_ANON_KEY: nonEmptyString,

  // ---------------------------------------------------------------------------
  // Application Configuration
  // ---------------------------------------------------------------------------
  /**
   * Public application URL (for generating links, callbacks, etc.)
   * Defaults to localhost for development
   */
  NEXT_PUBLIC_APP_URL: urlString.optional().default('http://localhost:3000'),

  /**
   * Application name for UI display
   */
  NEXT_PUBLIC_APP_NAME: z.string().optional().default('Doculet'),

  // ---------------------------------------------------------------------------
  // Payment Processing - Paystack (Public Key Only)
  // ---------------------------------------------------------------------------
  /**
   * Paystack public key for client-side payment initialization
   */
  NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY: optionalString,

  // ---------------------------------------------------------------------------
  // Banking Integration - Mono (Public Key Only)
  // ---------------------------------------------------------------------------
  /**
   * Mono public key for client-side widget
   */
  NEXT_PUBLIC_MONO_PUBLIC_KEY: optionalString,

  // ---------------------------------------------------------------------------
  // Identity Verification - Dojah (Public App ID Only)
  // ---------------------------------------------------------------------------
  /**
   * Dojah app ID for client-side widget initialization
   */
  NEXT_PUBLIC_DOJAH_APP_ID: optionalString,
})

// =============================================================================
// Type Exports for Dependency Injection
// =============================================================================

/**
 * Type representing all server environment variables.
 * Use this interface when injecting environment configuration
 * into infrastructure services.
 *
 * @example
 * ```typescript
 * class PaymentService {
 *   constructor(private env: Pick<ServerEnvironment, 'PAYSTACK_SECRET_KEY'>) {}
 * }
 * ```
 */
export type ServerEnvironment = z.infer<typeof serverEnvSchema>

/**
 * Type representing all public environment variables.
 * These can be safely used in both server and client code.
 *
 * @example
 * ```typescript
 * function createSupabaseClient(env: Pick<PublicEnvironment, 'NEXT_PUBLIC_SUPABASE_URL' | 'NEXT_PUBLIC_SUPABASE_ANON_KEY'>) {
 *   return createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
 * }
 * ```
 */
export type PublicEnvironment = z.infer<typeof publicEnvSchema>

/**
 * Combined environment type for full environment access.
 * Prefer using specific picks for better dependency injection.
 */
export type Environment = ServerEnvironment & PublicEnvironment

// =============================================================================
// Environment Validation
// =============================================================================

/**
 * Format Zod validation errors into a readable message
 */
function formatValidationErrors(error: z.ZodError): string {
  const issues = error.issues.map((issue) => {
    const path = issue.path.join('.')
    return `  - ${path}: ${issue.message}`
  })

  return [
    '',
    '╔════════════════════════════════════════════════════════════════════╗',
    '║           ENVIRONMENT VARIABLE VALIDATION FAILED                   ║',
    '╚════════════════════════════════════════════════════════════════════╝',
    '',
    'The following environment variables are missing or invalid:',
    '',
    ...issues,
    '',
    'Please check your .env.local file or environment configuration.',
    'See the README for required environment variables.',
    '',
  ].join('\n')
}

/**
 * Validates and parses server environment variables.
 * Throws a descriptive error if validation fails.
 */
function validateServerEnv(): ServerEnvironment {
  const result = serverEnvSchema.safeParse(process.env)

  if (!result.success) {
    console.error(formatValidationErrors(result.error))
    throw new Error(
      `Server environment validation failed: ${result.error.issues.length} issue(s) found`
    )
  }

  return result.data
}

/**
 * Validates and parses public environment variables.
 * Throws a descriptive error if validation fails.
 */
function validatePublicEnv(): PublicEnvironment {
  const result = publicEnvSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    NEXT_PUBLIC_APP_NAME: process.env.NEXT_PUBLIC_APP_NAME,
    NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY:
      process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY,
    NEXT_PUBLIC_MONO_PUBLIC_KEY: process.env.NEXT_PUBLIC_MONO_PUBLIC_KEY,
    NEXT_PUBLIC_DOJAH_APP_ID: process.env.NEXT_PUBLIC_DOJAH_APP_ID,
  })

  if (!result.success) {
    console.error(formatValidationErrors(result.error))
    throw new Error(
      `Public environment validation failed: ${result.error.issues.length} issue(s) found`
    )
  }

  return result.data
}

// =============================================================================
// Validated Environment Exports
// =============================================================================

/**
 * Server-only environment variables.
 *
 * **WARNING**: Never import this in client components or expose these values
 * to the browser. These contain sensitive API keys and secrets.
 *
 * @example
 * ```typescript
 * // In API route or server action
 * import { env } from '@/lib/env'
 *
 * const paystack = new PaystackClient({
 *   secretKey: env.PAYSTACK_SECRET_KEY
 * })
 * ```
 */
export const env: ServerEnvironment = validateServerEnv()

/**
 * Public environment variables safe for client-side use.
 *
 * These variables are prefixed with NEXT_PUBLIC_ and are
 * embedded in the client bundle by Next.js.
 *
 * @example
 * ```typescript
 * // In client component
 * 'use client'
 * import { publicEnv } from '@/lib/env'
 *
 * const supabase = createClient(
 *   publicEnv.NEXT_PUBLIC_SUPABASE_URL,
 *   publicEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY
 * )
 * ```
 */
export const publicEnv: PublicEnvironment = validatePublicEnv()

// =============================================================================
// Utility Functions
// =============================================================================

/**
 * Check if the application is running in production mode
 */
export function isProduction(): boolean {
  return env.NODE_ENV === 'production'
}

/**
 * Check if the application is running in development mode
 */
export function isDevelopment(): boolean {
  return env.NODE_ENV === 'development'
}

/**
 * Check if the application is running in test mode
 */
export function isTest(): boolean {
  return env.NODE_ENV === 'test'
}

// =============================================================================
// Service Configuration Helpers
// =============================================================================

/**
 * Configuration for Supabase services.
 * Use this when initializing Supabase clients.
 */
export interface SupabaseConfig {
  url: string
  anonKey: string
  serviceRoleKey?: string
}

/**
 * Get Supabase configuration for client-side use
 */
export function getSupabaseClientConfig(): Omit<
  SupabaseConfig,
  'serviceRoleKey'
> {
  return {
    url: publicEnv.NEXT_PUBLIC_SUPABASE_URL,
    anonKey: publicEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  }
}

/**
 * Get Supabase configuration for server-side admin operations
 */
export function getSupabaseAdminConfig(): SupabaseConfig {
  return {
    url: publicEnv.NEXT_PUBLIC_SUPABASE_URL,
    anonKey: publicEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    serviceRoleKey: env.SUPABASE_SERVICE_ROLE_KEY,
  }
}

/**
 * Configuration for payment services
 */
export interface PaymentConfig {
  secretKey: string
  publicKey?: string
  webhookSecret?: string
  baseUrl: string
}

/**
 * Get Paystack configuration
 * Returns null if Paystack is not configured
 */
export function getPaystackConfig(): PaymentConfig | null {
  if (!env.PAYSTACK_SECRET_KEY) {
    return null
  }

  return {
    secretKey: env.PAYSTACK_SECRET_KEY,
    publicKey: publicEnv.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY,
    webhookSecret: env.PAYSTACK_WEBHOOK_SECRET,
    baseUrl: env.PAYSTACK_BASE_URL,
  }
}

/**
 * Configuration for email services
 */
export interface EmailConfig {
  apiKey: string
  fromEmail: string
  fromName: string
  replyToEmail?: string
}

/**
 * Get email (Resend) configuration
 * Returns null if email is not configured
 */
export function getEmailConfig(): EmailConfig | null {
  if (!env.RESEND_API_KEY || !env.FROM_EMAIL) {
    return null
  }

  return {
    apiKey: env.RESEND_API_KEY,
    fromEmail: env.FROM_EMAIL,
    fromName: env.FROM_NAME ?? 'Doculet',
    replyToEmail: env.REPLY_TO_EMAIL,
  }
}

/**
 * Configuration for SMS services
 */
export interface SmsConfig {
  apiKey: string
  senderId: string
}

/**
 * Get SMS (Termii) configuration
 * Returns null if SMS is not configured
 */
export function getSmsConfig(): SmsConfig | null {
  if (!env.TERMII_API_KEY || !env.TERMII_SENDER_ID) {
    return null
  }

  return {
    apiKey: env.TERMII_API_KEY,
    senderId: env.TERMII_SENDER_ID,
  }
}

/**
 * Configuration for identity verification services
 */
export interface IdentityVerificationConfig {
  apiKey: string
  appId: string
  secretKey: string
  baseUrl: string
  environment: 'sandbox' | 'production'
}

/**
 * Get Dojah (identity verification) configuration
 * Returns null if Dojah is not configured
 */
export function getDojahConfig(): IdentityVerificationConfig | null {
  if (!env.DOJAH_API_KEY || !env.DOJAH_APP_ID || !env.DOJAH_SECRET_KEY) {
    return null
  }

  return {
    apiKey: env.DOJAH_API_KEY,
    appId: env.DOJAH_APP_ID,
    secretKey: env.DOJAH_SECRET_KEY,
    baseUrl: env.DOJAH_BASE_URL,
    environment: env.DOJAH_ENV,
  }
}

/**
 * Configuration for banking services
 */
export interface BankingConfig {
  secretKey: string
  publicKey?: string
}

/**
 * Get Mono (banking) configuration
 * Returns null if Mono is not configured
 */
export function getMonoConfig(): BankingConfig | null {
  if (!env.MONO_SECRET_KEY) {
    return null
  }

  return {
    secretKey: env.MONO_SECRET_KEY,
    publicKey: publicEnv.NEXT_PUBLIC_MONO_PUBLIC_KEY,
  }
}

/**
 * Configuration for AI services
 */
export interface AIConfig {
  anthropicApiKey?: string
  openaiApiKey?: string
}

/**
 * Get AI services configuration
 * Returns object with available API keys
 */
export function getAIConfig(): AIConfig {
  return {
    anthropicApiKey: env.ANTHROPIC_API_KEY,
    openaiApiKey: env.OPENAI_API_KEY,
  }
}

/**
 * Configuration for caching services
 */
export interface CacheConfig {
  url: string
  token: string
}

/**
 * Get Vercel KV (caching) configuration
 * Returns null if KV is not configured
 */
export function getKVConfig(): CacheConfig | null {
  if (!env.KV_REST_API_URL || !env.KV_REST_API_TOKEN) {
    return null
  }

  return {
    url: env.KV_REST_API_URL,
    token: env.KV_REST_API_TOKEN,
  }
}

/**
 * Configuration for background job processing
 */
export interface BackgroundJobConfig {
  eventKey: string
  signingKey: string
}

/**
 * Get Inngest (background jobs) configuration
 * Returns null if Inngest is not configured
 */
export function getInngestConfig(): BackgroundJobConfig | null {
  if (!env.INNGEST_EVENT_KEY || !env.INNGEST_SIGNING_KEY) {
    return null
  }

  return {
    eventKey: env.INNGEST_EVENT_KEY,
    signingKey: env.INNGEST_SIGNING_KEY,
  }
}

// =============================================================================
// Feature Flag Helpers
// =============================================================================

/**
 * Check if event store is enabled
 */
export function isEventStoreEnabled(): boolean {
  return env.USE_EVENT_STORE
}

/**
 * Check if Inngest background jobs are enabled
 */
export function isInngestEnabled(): boolean {
  return env.USE_INNGEST
}

/**
 * Check if a specific service is configured and ready to use
 */
export function isServiceConfigured(
  service:
    | 'paystack'
    | 'resend'
    | 'termii'
    | 'dojah'
    | 'mono'
    | 'anthropic'
    | 'openai'
    | 'kv'
    | 'inngest'
): boolean {
  switch (service) {
    case 'paystack':
      return Boolean(env.PAYSTACK_SECRET_KEY)
    case 'resend':
      return Boolean(env.RESEND_API_KEY && env.FROM_EMAIL)
    case 'termii':
      return Boolean(env.TERMII_API_KEY && env.TERMII_SENDER_ID)
    case 'dojah':
      return Boolean(
        env.DOJAH_API_KEY && env.DOJAH_APP_ID && env.DOJAH_SECRET_KEY
      )
    case 'mono':
      return Boolean(env.MONO_SECRET_KEY)
    case 'anthropic':
      return Boolean(env.ANTHROPIC_API_KEY)
    case 'openai':
      return Boolean(env.OPENAI_API_KEY)
    case 'kv':
      return Boolean(env.KV_REST_API_URL && env.KV_REST_API_TOKEN)
    case 'inngest':
      return Boolean(env.INNGEST_EVENT_KEY && env.INNGEST_SIGNING_KEY)
    default:
      return false
  }
}
