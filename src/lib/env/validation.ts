/**
 * Environment Variables Validation
 *
 * Validates required environment variables at application startup.
 * Throws descriptive errors if required variables are missing.
 */

/**
 * Get required environment variable or throw error
 */
function getRequiredEnv(key: string): string {
  const value = process.env[key]
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`)
  }
  return value
}

/**
 * Get optional environment variable
 */
function getOptionalEnv(key: string, defaultValue?: string): string | undefined {
  return process.env[key] || defaultValue
}

/**
 * PayStack configuration
 */
export const paystackConfig = {
  secretKey: getOptionalEnv('PAYSTACK_SECRET_KEY'),
  publicKey: getOptionalEnv('NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY') || getOptionalEnv('PAYSTACK_PUBLIC_KEY'),
  webhookSecret: getOptionalEnv('PAYSTACK_WEBHOOK_SECRET'),
  isConfigured: () => Boolean(
    process.env.PAYSTACK_SECRET_KEY &&
    (process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY || process.env.PAYSTACK_PUBLIC_KEY)
  ),
}

/**
 * Mono configuration
 */
export const monoConfig = {
  secretKey: getOptionalEnv('MONO_SECRET_KEY'),
  publicKey: getOptionalEnv('MONO_PUBLIC_KEY'),
  baseUrl: getOptionalEnv('MONO_BASE_URL', 'https://api.withmono.com'),
  isConfigured: () => Boolean(process.env.MONO_SECRET_KEY && process.env.MONO_PUBLIC_KEY),
}

/**
 * Dojah configuration
 */
export const dojahConfig = {
  appId: getOptionalEnv('DOJAH_APP_ID'),
  secretKey: getOptionalEnv('DOJAH_SECRET_KEY'),
  publicKey: getOptionalEnv('DOJAH_PUBLIC_KEY'),
  baseUrl: getOptionalEnv('DOJAH_BASE_URL', 'https://api.dojah.io'),
  isConfigured: () => Boolean(process.env.DOJAH_APP_ID && process.env.DOJAH_SECRET_KEY),
}

/**
 * Supabase configuration (required)
 */
export const supabaseConfig = {
  url: getRequiredEnv('NEXT_PUBLIC_SUPABASE_URL'),
  anonKey: getRequiredEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY'),
  serviceRoleKey: getOptionalEnv('SUPABASE_SERVICE_ROLE_KEY'),
}

/**
 * Application configuration
 */
export const appConfig = {
  nodeEnv: getOptionalEnv('NODE_ENV', 'development'),
  appUrl: getOptionalEnv('NEXT_PUBLIC_APP_URL', 'http://localhost:3000'),
}

/**
 * Resend email configuration
 */
export const resendConfig = {
  apiKey: getOptionalEnv('RESEND_API_KEY'),
  fromEmail: getOptionalEnv('FROM_EMAIL'),
  fromName: getOptionalEnv('FROM_NAME'),
  replyToEmail: getOptionalEnv('REPLY_TO_EMAIL'),
  isConfigured: () => Boolean(process.env.RESEND_API_KEY && process.env.FROM_EMAIL),
}

/**
 * Inngest configuration
 */
export const inngestConfig = {
  eventKey: getOptionalEnv('INNGEST_EVENT_KEY'),
  signingKey: getOptionalEnv('INNGEST_SIGNING_KEY'),
  isConfigured: () => Boolean(process.env.INNGEST_EVENT_KEY && process.env.INNGEST_SIGNING_KEY),
}

/**
 * Event infrastructure configuration
 */
export const eventConfig = {
  useEventStore: getOptionalEnv('USE_EVENT_STORE', 'true') === 'true',
  useInngest: getOptionalEnv('USE_INNGEST', 'true') !== 'false',
  cronSecret: getOptionalEnv('CRON_SECRET'),
  isConfigured: () => Boolean(
    process.env.USE_EVENT_STORE !== undefined || 
    process.env.USE_INNGEST !== undefined
  ),
}

/**
 * Validate all required environment variables
 * Call this at application startup
 */
export function validateEnvironment(): void {
  const errors: string[] = []

  // Supabase is always required
  try {
    getRequiredEnv('NEXT_PUBLIC_SUPABASE_URL')
    getRequiredEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY')
  } catch (error) {
    errors.push(error instanceof Error ? error.message : 'Supabase configuration missing')
  }

  // Optional integrations - warn if not configured
  if (!paystackConfig.isConfigured()) {
    console.warn('[Env] PayStack is not configured. Payment features will be unavailable.')
  }

  if (!monoConfig.isConfigured()) {
    console.warn('[Env] Mono is not configured. Banking features will be unavailable.')
  }

  if (!dojahConfig.isConfigured()) {
    console.warn('[Env] Dojah is not configured. Identity verification features will be unavailable.')
  }

  if (!resendConfig.isConfigured()) {
    console.warn('[Env] Resend is not configured. Email features will be unavailable.')
  }

  if (!inngestConfig.isConfigured() && eventConfig.useInngest) {
    console.warn('[Env] Inngest is enabled but not fully configured. Background jobs may not work.')
  }

  // Event infrastructure - warn if not configured
  if (!eventConfig.isConfigured()) {
    console.warn('[Env] Event infrastructure not explicitly configured. Using defaults.')
  }

  if (eventConfig.cronSecret) {
    console.warn('[Env] CRON_SECRET is set. Outbox processing cron job is protected.')
  } else {
    console.warn('[Env] CRON_SECRET is not set. Outbox processing cron job is unprotected (development only).')
  }

  if (errors.length > 0) {
    throw new Error(`Environment validation failed:\n${errors.join('\n')}`)
  }
}

