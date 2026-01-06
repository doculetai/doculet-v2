/**
 * Environment Variables Checker
 *
 * Checks which environment variables are set and which are missing.
 * Useful for verifying production readiness.
 */

import { readFileSync, existsSync } from 'fs'
import { join, resolve } from 'path'
import { config } from 'dotenv'

const rootDir = resolve(__dirname, '..')

// Load .env.local if it exists
const envLocalPath = join(rootDir, '.env.local')
if (existsSync(envLocalPath)) {
  config({ path: envLocalPath })
}

interface EnvVarStatus {
  name: string
  required: boolean
  set: boolean
  value?: string
  masked: boolean
}

function maskValue(value: string): string {
  if (value.length <= 8) return '***'
  return `${value.substring(0, 4)}...${value.substring(value.length - 4)}`
}

function checkEnvVar(name: string, required: boolean = false): EnvVarStatus {
  const value = process.env[name]
  const isSet = Boolean(value)
  
  return {
    name,
    required,
    set: isSet,
    value: isSet ? (name.includes('KEY') || name.includes('SECRET') ? maskValue(value!) : value!) : undefined,
    masked: name.includes('KEY') || name.includes('SECRET'),
  }
}

function main(): void {
  console.log('🔍 Checking Environment Variables...\n')

  const requiredVars: EnvVarStatus[] = [
    checkEnvVar('NEXT_PUBLIC_SUPABASE_URL', true),
    checkEnvVar('NEXT_PUBLIC_SUPABASE_ANON_KEY', true),
    checkEnvVar('SUPABASE_SERVICE_ROLE_KEY', true),
    checkEnvVar('NODE_ENV', true),
    checkEnvVar('NEXT_PUBLIC_APP_URL', true),
  ]

  const optionalVars: EnvVarStatus[] = [
    // PayStack
    checkEnvVar('PAYSTACK_SECRET_KEY'),
    checkEnvVar('NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY'),
    checkEnvVar('PAYSTACK_WEBHOOK_SECRET'),
    
    // Mono
    checkEnvVar('MONO_SECRET_KEY'),
    checkEnvVar('NEXT_PUBLIC_MONO_PUBLIC_KEY'),
    
    // Dojah
    checkEnvVar('DOJAH_APP_ID'),
    checkEnvVar('DOJAH_SECRET_KEY'),
    checkEnvVar('DOJAH_API_KEY'),
    checkEnvVar('DOJAH_ENV'),
    checkEnvVar('DOJAH_BASE_URL'),
    
    // Resend
    checkEnvVar('RESEND_API_KEY'),
    checkEnvVar('FROM_EMAIL'),
    checkEnvVar('FROM_NAME'),
    checkEnvVar('REPLY_TO_EMAIL'),
    
    // Inngest
    checkEnvVar('INNGEST_EVENT_KEY'),
    checkEnvVar('INNGEST_SIGNING_KEY'),
    checkEnvVar('USE_INNGEST'),
    
    // Event Infrastructure
    checkEnvVar('USE_EVENT_STORE'),
    checkEnvVar('CRON_SECRET'),
  ]

  // Check required variables
  console.log('📋 Required Variables:')
  console.log('─'.repeat(60))
  let requiredMissing = 0
  requiredVars.forEach((env) => {
    const status = env.set ? '✅' : '❌'
    const value = env.set ? (env.masked ? env.value : `"${env.value}"`) : 'NOT SET'
    console.log(`${status} ${env.name.padEnd(35)} ${value}`)
    if (!env.set) requiredMissing++
  })

  console.log('\n📋 Optional Variables:')
  console.log('─'.repeat(60))
  optionalVars.forEach((env) => {
    const status = env.set ? '✅' : '⚠️ '
    const value = env.set ? (env.masked ? env.value : `"${env.value}"`) : 'NOT SET'
    console.log(`${status} ${env.name.padEnd(35)} ${value}`)
  })

  // Summary
  console.log('\n📊 Summary:')
  console.log('─'.repeat(60))
  const totalRequired = requiredVars.length
  const totalOptional = optionalVars.length
  const setRequired = requiredVars.filter((v) => v.set).length
  const setOptional = optionalVars.filter((v) => v.set).length

  console.log(`Required: ${setRequired}/${totalRequired} set`)
  console.log(`Optional: ${setOptional}/${totalOptional} set`)

  if (requiredMissing > 0) {
    console.log(`\n❌ ${requiredMissing} required variable(s) missing!`)
    console.log('   Set these before deploying to production.')
    process.exit(1)
  } else {
    console.log('\n✅ All required variables are set!')
  }

  // Check for test keys in production
  if (process.env.NODE_ENV === 'production') {
    console.log('\n🔒 Production Key Check:')
    console.log('─'.repeat(60))
    
    const testKeys = [
      { name: 'PAYSTACK_SECRET_KEY', pattern: /^sk_test_/ },
      { name: 'NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY', pattern: /^pk_test_/ },
      { name: 'MONO_SECRET_KEY', pattern: /^test_sk_/ },
      { name: 'NEXT_PUBLIC_MONO_PUBLIC_KEY', pattern: /^test_pk_/ },
      { name: 'DOJAH_ENV', pattern: /^sandbox$/i },
      { name: 'DOJAH_BASE_URL', pattern: /sandbox/i },
    ]

    let foundTestKeys = false
    testKeys.forEach(({ name, pattern }) => {
      const value = process.env[name]
      if (value && pattern.test(value)) {
        console.log(`⚠️  ${name} appears to be a TEST key: ${maskValue(value)}`)
        foundTestKeys = true
      }
    })

    if (foundTestKeys) {
      console.log('\n⚠️  Warning: Test keys detected in production environment!')
      console.log('   Replace with production keys before going live.')
    } else {
      console.log('✅ No test keys detected')
    }
  }
}

if (require.main === module) {
  main()
}

export { checkEnvVar }

