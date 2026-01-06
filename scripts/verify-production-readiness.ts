/**
 * Production Readiness Verification Script
 *
 * Automatically checks codebase for production readiness items.
 * Generates a JSON report and status summary.
 */

import { readFileSync, existsSync, readdirSync, statSync } from 'fs'
import { join, resolve } from 'path'

interface CheckResult {
  category: string
  item: string
  status: 'completed' | 'partial' | 'missing'
  evidence: string[]
  notes?: string
}

interface VerificationReport {
  timestamp: string
  summary: {
    total: number
    completed: number
    partial: number
    missing: number
  }
  checks: CheckResult[]
}

const report: VerificationReport = {
  timestamp: new Date().toISOString(),
  summary: {
    total: 0,
    completed: 0,
    partial: 0,
    missing: 0,
  },
  checks: [],
}

const rootDir = resolve(__dirname, '..')
const srcDir = join(rootDir, 'src')
const migrationsDir = join(rootDir, 'supabase', 'migrations')

/**
 * Check if file exists
 */
function fileExists(path: string): boolean {
  return existsSync(join(rootDir, path))
}

/**
 * Check if directory exists
 */
function dirExists(path: string): boolean {
  return existsSync(join(rootDir, path)) && statSync(join(rootDir, path)).isDirectory()
}

/**
 * Read file content
 */
function readFile(path: string): string {
  try {
    return readFileSync(join(rootDir, path), 'utf-8')
  } catch {
    return ''
  }
}

/**
 * Check if file contains pattern
 */
function fileContains(path: string, pattern: RegExp | string): boolean {
  const content = readFile(path)
  if (typeof pattern === 'string') {
    return content.includes(pattern)
  }
  return pattern.test(content)
}

/**
 * List files in directory
 */
function listFiles(dir: string, pattern?: RegExp): string[] {
  try {
    const files = readdirSync(join(rootDir, dir))
    if (pattern) {
      return files.filter((f) => pattern.test(f))
    }
    return files
  } catch {
    return []
  }
}

/**
 * Add check result
 */
function addCheck(
  category: string,
  item: string,
  status: 'completed' | 'partial' | 'missing',
  evidence: string[],
  notes?: string
): void {
  report.checks.push({ category, item, status, evidence, notes })
  report.summary.total++
  if (status === 'completed') report.summary.completed++
  else if (status === 'partial') report.summary.partial++
  else report.summary.missing++
}

// ============================================================================
// 1. Environment Variables & Configuration
// ============================================================================

function checkEnvironmentVariables(): void {
  const category = 'Environment Variables & Configuration'

  // Required Supabase variables
  const envValidationFile = 'src/lib/env/validation.ts'
  if (fileExists(envValidationFile)) {
    const content = readFile(envValidationFile)
    const hasSupabase = content.includes('NEXT_PUBLIC_SUPABASE_URL') && content.includes('NEXT_PUBLIC_SUPABASE_ANON_KEY')
    const hasServiceRole = content.includes('SUPABASE_SERVICE_ROLE_KEY')
    
    addCheck(
      category,
      'Supabase environment variables (required)',
      hasSupabase ? 'completed' : 'missing',
      hasSupabase ? [envValidationFile] : [],
      hasServiceRole ? 'Service role key validation exists' : 'Service role key validation missing'
    )
  } else {
    addCheck(category, 'Supabase environment variables (required)', 'missing', [], 'Validation file not found')
  }

  // PayStack configuration
  const hasPaystack = fileContains(envValidationFile, 'PAYSTACK_SECRET_KEY')
  addCheck(
    category,
    'PayStack environment variables',
    hasPaystack ? 'completed' : 'partial',
    hasPaystack ? [envValidationFile] : [],
    'Optional - payment features unavailable if not configured'
  )

  // Dojah configuration
  const hasDojah = fileContains(envValidationFile, 'DOJAH_APP_ID')
  addCheck(
    category,
    'Dojah environment variables',
    hasDojah ? 'completed' : 'partial',
    hasDojah ? [envValidationFile] : [],
    'Optional - identity verification unavailable if not configured'
  )

  // Mono configuration
  const hasMono = fileContains(envValidationFile, 'MONO_SECRET_KEY')
  addCheck(
    category,
    'Mono environment variables',
    hasMono ? 'completed' : 'partial',
    hasMono ? [envValidationFile] : [],
    'Optional - banking features unavailable if not configured'
  )

  // Resend configuration
  const hasResend = fileContains(envValidationFile, 'RESEND_API_KEY')
  addCheck(
    category,
    'Resend email environment variables',
    hasResend ? 'completed' : 'partial',
    hasResend ? [envValidationFile] : [],
    'Optional - email features unavailable if not configured'
  )

  // Inngest configuration
  const hasInngest = fileContains(envValidationFile, 'INNGEST_EVENT_KEY')
  addCheck(
    category,
    'Inngest environment variables',
    hasInngest ? 'completed' : 'partial',
    hasInngest ? [envValidationFile] : [],
    'Optional - background jobs unavailable if not configured'
  )

  // Event store configuration
  const hasEventStore = fileContains(envValidationFile, 'USE_EVENT_STORE')
  addCheck(
    category,
    'Event store configuration',
    hasEventStore ? 'completed' : 'partial',
    hasEventStore ? [envValidationFile] : [],
    'Optional - event storage disabled if not configured'
  )

  // CRON secret
  const hasCronSecret = fileContains(envValidationFile, 'CRON_SECRET')
  addCheck(
    category,
    'CRON_SECRET for outbox processing',
    hasCronSecret ? 'completed' : 'partial',
    hasCronSecret ? [envValidationFile] : [],
    'Recommended for production - protects cron endpoints'
  )
}

// ============================================================================
// 2. Database Setup
// ============================================================================

function checkDatabaseSetup(): void {
  const category = 'Database Setup'

  // Check migrations directory exists
  if (!dirExists('supabase/migrations')) {
    addCheck(category, 'Database migrations directory', 'missing', [])
    return
  }

  // List all migrations
  const migrations = listFiles('supabase/migrations', /\.sql$/)
  const criticalMigrations = [
    'create_doculet_v2_schema',
    'create_core_tables',
    'enable_rls_all_tables',
    'create_rls_policies',
    'create_outbox_table',
    'create_dead_letter_queue_table',
  ]

  const foundCritical = criticalMigrations.filter((name) =>
    migrations.some((m) => m.includes(name))
  )

  addCheck(
    category,
    'Database migrations exist',
    migrations.length > 0 ? 'completed' : 'missing',
    migrations.length > 0 ? [`${migrations.length} migration files found`] : [],
    `Critical migrations found: ${foundCritical.length}/${criticalMigrations.length}`
  )

  // Check for RLS
  const hasRLS = migrations.some((m) => m.includes('enable_rls') || m.includes('rls_policies'))
  addCheck(
    category,
    'Row Level Security (RLS) configured',
    hasRLS ? 'completed' : 'missing',
    hasRLS ? migrations.filter((m) => m.includes('rls')).map((m) => `supabase/migrations/${m}`) : []
  )

  // Check for outbox pattern
  const hasOutbox = migrations.some((m) => m.includes('outbox'))
  const hasDLQ = migrations.some((m) => m.includes('dead_letter_queue') || m.includes('dlq'))
  addCheck(
    category,
    'Outbox pattern migrations',
    hasOutbox && hasDLQ ? 'completed' : hasOutbox || hasDLQ ? 'partial' : 'missing',
    hasOutbox || hasDLQ
      ? migrations.filter((m) => m.includes('outbox') || m.includes('dead_letter_queue')).map((m) => `supabase/migrations/${m}`)
      : []
  )
}

// ============================================================================
// 3. Code Implementation
// ============================================================================

function checkCodeImplementation(): void {
  const category = 'Code Implementation'

  // Health check endpoint
  const healthCheckPath = 'src/app/api/v2/admin/platform/health/route.ts'
  const hasHealthCheck = fileExists(healthCheckPath)
  addCheck(
    category,
    'Health check endpoint',
    hasHealthCheck ? 'completed' : 'missing',
    hasHealthCheck ? [healthCheckPath] : []
  )

  // Rate limiting
  const rateLimitPath = 'src/lib/rate-limit/index.ts'
  const hasRateLimit = fileExists(rateLimitPath)
  addCheck(
    category,
    'Rate limiting implementation',
    hasRateLimit ? 'completed' : 'missing',
    hasRateLimit ? [rateLimitPath] : []
  )

  // Security headers
  const securityHeadersPath = 'src/lib/security/headers.ts'
  const hasSecurityHeaders = fileExists(securityHeadersPath)
  const hasCSP = hasSecurityHeaders && fileContains(securityHeadersPath, 'Content-Security-Policy')
  const hasHSTS = hasSecurityHeaders && fileContains(securityHeadersPath, 'Strict-Transport-Security')
  addCheck(
    category,
    'Security headers implementation',
    hasSecurityHeaders ? (hasCSP && hasHSTS ? 'completed' : 'partial') : 'missing',
    hasSecurityHeaders ? [securityHeadersPath] : [],
    hasSecurityHeaders ? `CSP: ${hasCSP ? 'Yes' : 'No'}, HSTS: ${hasHSTS ? 'Yes' : 'No'}` : undefined
  )

  // Webhook verification
  const paystackWebhookPath = 'src/app/api/webhooks/paystack/route.ts'
  const hasPaystackWebhook = fileExists(paystackWebhookPath)
  const hasWebhookVerification =
    hasPaystackWebhook && fileContains(paystackWebhookPath, 'verifyWebhook')
  addCheck(
    category,
    'Webhook signature verification',
    hasWebhookVerification ? 'completed' : hasPaystackWebhook ? 'partial' : 'missing',
    hasWebhookVerification ? [paystackWebhookPath] : hasPaystackWebhook ? [paystackWebhookPath] : [],
    hasPaystackWebhook && !hasWebhookVerification ? 'Webhook exists but verification not found' : undefined
  )

  // Error handling
  const errorHandlingPath = 'src/app/api/v2/_shared/response.ts'
  const hasErrorHandling = fileExists(errorHandlingPath)
  const hasHandleError = hasErrorHandling && fileContains(errorHandlingPath, 'handleError')
  addCheck(
    category,
    'Error handling implementation',
    hasHandleError ? 'completed' : 'missing',
    hasHandleError ? [errorHandlingPath] : []
  )

  // Logging
  const loggingPath = 'src/infrastructure/logging/console-logger.ts'
  const hasLogging = fileExists(loggingPath)
  addCheck(
    category,
    'Logging implementation',
    hasLogging ? 'completed' : 'missing',
    hasLogging ? [loggingPath] : []
  )

  // Middleware
  const middlewarePath = 'src/middleware.ts'
  const hasMiddleware = fileExists(middlewarePath)
  const usesRateLimit = hasMiddleware && (fileContains(middlewarePath, 'rate-limit') || fileContains(middlewarePath, 'getRateLimiter'))
  const usesSecurityHeaders = hasMiddleware && fileContains(middlewarePath, 'getSecurityHeaders')
  addCheck(
    category,
    'Middleware with rate limiting and security headers',
    hasMiddleware && usesRateLimit && usesSecurityHeaders ? 'completed' : hasMiddleware ? 'partial' : 'missing',
    hasMiddleware ? [middlewarePath] : [],
    hasMiddleware
      ? `Rate limiting: ${usesRateLimit ? 'Yes' : 'No'}, Security headers: ${usesSecurityHeaders ? 'Yes' : 'No'}`
      : undefined
  )
}

// ============================================================================
// 4. Test Coverage
// ============================================================================

function checkTestCoverage(): void {
  const category = 'Test Coverage'

  // Test configuration
  const vitestConfigPath = 'vitest.config.ts'
  const hasVitestConfig = fileExists(vitestConfigPath)
  addCheck(
    category,
    'Test configuration (Vitest)',
    hasVitestConfig ? 'completed' : 'missing',
    hasVitestConfig ? [vitestConfigPath] : []
  )

  // Test utilities
  const testUtilsPath = 'src/test/test-utils.tsx'
  const hasTestUtils = fileExists(testUtilsPath)
  addCheck(
    category,
    'Test utilities',
    hasTestUtils ? 'completed' : 'missing',
    hasTestUtils ? [testUtilsPath] : []
  )

  // Mock utilities
  const mockUtilsPath = 'src/test/mocks/di-mocks.ts'
  const hasMockUtils = fileExists(mockUtilsPath)
  addCheck(
    category,
    'Mock utilities for testing',
    hasMockUtils ? 'completed' : 'missing',
    hasMockUtils ? [mockUtilsPath] : []
  )

  // Check for test files in key areas
  const testDirs = [
    'src/domain',
    'src/application',
    'src/infrastructure',
    'src/app/api/v2',
  ]
  
  let totalTestFiles = 0
  testDirs.forEach((dir) => {
    if (dirExists(dir)) {
      const testFiles = listFiles(dir, /\.(test|spec)\.(ts|tsx)$/)
      totalTestFiles += testFiles.length
    }
  })

  addCheck(
    category,
    'Test files exist',
    totalTestFiles > 0 ? 'completed' : 'partial',
    totalTestFiles > 0 ? [`${totalTestFiles} test files found`] : [],
    'Test files found across domain, application, infrastructure, and API layers'
  )
}

// ============================================================================
// 5. Infrastructure
// ============================================================================

function checkInfrastructure(): void {
  const category = 'Infrastructure'

  // Sentry integration
  const packageJsonPath = 'package.json'
  const hasPackageJson = fileExists(packageJsonPath)
  const hasSentry = hasPackageJson && fileContains(packageJsonPath, '@sentry/nextjs')
  addCheck(
    category,
    'Sentry error tracking',
    hasSentry ? 'completed' : 'partial',
    hasSentry ? [packageJsonPath] : [],
    'Sentry package installed - configuration may be needed'
  )

  // Inngest setup
  const hasInngestPackage = hasPackageJson && fileContains(packageJsonPath, 'inngest')
  const inngestFunctions = listFiles('src/infrastructure/inngest/functions', /\.ts$/)
  const hasInngestFunctions = inngestFunctions.length > 0
  addCheck(
    category,
    'Inngest background jobs',
    hasInngestPackage && hasInngestFunctions ? 'completed' : hasInngestPackage ? 'partial' : 'missing',
    hasInngestPackage ? ['package.json', ...inngestFunctions.map((f) => `src/infrastructure/inngest/functions/${f}`)] : [],
    hasInngestPackage && !hasInngestFunctions ? 'Package installed but no functions found' : undefined
  )

  // Event store
  const eventStorePath = 'src/infrastructure/events'
  const hasEventStore = dirExists(eventStorePath)
  const hasOutboxProcessor = fileExists('src/infrastructure/events/outbox/outbox-processor.ts')
  addCheck(
    category,
    'Event store and outbox pattern',
    hasEventStore && hasOutboxProcessor ? 'completed' : hasEventStore ? 'partial' : 'missing',
    hasOutboxProcessor ? ['src/infrastructure/events/outbox/outbox-processor.ts'] : []
  )

  // Event dispatcher
  const hasEventDispatcher = fileExists('src/infrastructure/events/event-dispatcher.ts')
  addCheck(
    category,
    'Event dispatcher implementation',
    hasEventDispatcher ? 'completed' : 'missing',
    hasEventDispatcher ? ['src/infrastructure/events/event-dispatcher.ts'] : []
  )
}

// ============================================================================
// Main Execution
// ============================================================================

function main(): void {
  console.log('🔍 Verifying Production Readiness...\n')

  checkEnvironmentVariables()
  checkDatabaseSetup()
  checkCodeImplementation()
  checkTestCoverage()
  checkInfrastructure()

  // Generate JSON report
  const reportPath = join(rootDir, 'production-readiness-report.json')
  require('fs').writeFileSync(reportPath, JSON.stringify(report, null, 2))

  // Print summary
  console.log('📊 Summary:')
  console.log(`   Total Checks: ${report.summary.total}`)
  console.log(`   ✅ Completed: ${report.summary.completed}`)
  console.log(`   ⚠️  Partial: ${report.summary.partial}`)
  console.log(`   ❌ Missing: ${report.summary.missing}`)
  console.log(`\n📄 Full report saved to: ${reportPath}\n`)

  // Print detailed results
  console.log('📋 Detailed Results:\n')
  const categories = [...new Set(report.checks.map((c) => c.category))]
  
  categories.forEach((category) => {
    console.log(`\n### ${category}`)
    const categoryChecks = report.checks.filter((c) => c.category === category)
    categoryChecks.forEach((check) => {
      const icon = check.status === 'completed' ? '✅' : check.status === 'partial' ? '⚠️' : '❌'
      console.log(`  ${icon} ${check.item}`)
      if (check.evidence.length > 0) {
        console.log(`     Evidence: ${check.evidence.join(', ')}`)
      }
      if (check.notes) {
        console.log(`     Note: ${check.notes}`)
      }
    })
  })

  // Exit with appropriate code
  process.exit(report.summary.missing > 0 ? 1 : 0)
}

if (require.main === module) {
  main()
}

export { report, main }

