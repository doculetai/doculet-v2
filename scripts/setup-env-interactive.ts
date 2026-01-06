/**
 * Interactive Environment Variables Setup
 *
 * Guides user through setting up environment variables step by step.
 */

import { writeFileSync, existsSync, readFileSync } from 'fs'
import { join, resolve } from 'path'
import { createInterface } from 'readline'

const rootDir = resolve(__dirname, '..')
const envLocalPath = join(rootDir, '.env.local')
const templatePath = join(rootDir, '.env.local.template')

interface EnvVar {
  name: string
  description: string
  required: boolean
  defaultValue?: string
  validate?: (value: string) => boolean | string
}

const envVars: EnvVar[] = [
  {
    name: 'NEXT_PUBLIC_SUPABASE_URL',
    description: 'Supabase project URL (e.g., https://your-project.supabase.co)',
    required: true,
    validate: (v) => v.startsWith('https://') || 'Must start with https://',
  },
  {
    name: 'NEXT_PUBLIC_SUPABASE_ANON_KEY',
    description: 'Supabase anonymous key',
    required: true,
  },
  {
    name: 'SUPABASE_SERVICE_ROLE_KEY',
    description: 'Supabase service role key (for admin operations)',
    required: true,
  },
  {
    name: 'NODE_ENV',
    description: 'Environment (development, production, or test)',
    required: true,
    defaultValue: 'development',
    validate: (v) => ['development', 'production', 'test'].includes(v) || 'Must be development, production, or test',
  },
  {
    name: 'NEXT_PUBLIC_APP_URL',
    description: 'Application URL (e.g., http://localhost:3000 for dev)',
    required: true,
    defaultValue: 'http://localhost:3000',
  },
  {
    name: 'USE_EVENT_STORE',
    description: 'Enable event store (true/false)',
    required: false,
    defaultValue: 'true',
  },
  {
    name: 'USE_INNGEST',
    description: 'Enable Inngest background jobs (true/false)',
    required: false,
    defaultValue: 'true',
  },
  {
    name: 'CRON_SECRET',
    description: 'Secret key for cron job authentication (generate a random string)',
    required: false,
  },
]

function question(rl: ReturnType<typeof createInterface>, query: string): Promise<string> {
  return new Promise((resolve) => {
    rl.question(query, resolve)
  })
}

function generateRandomSecret(): string {
  return require('crypto').randomBytes(32).toString('hex')
}

async function main(): Promise<void> {
  console.log('🚀 Environment Variables Setup\n')
  console.log('This script will help you set up your environment variables.\n')

  // Check if .env.local already exists
  if (existsSync(envLocalPath)) {
    const rl = createInterface({
      input: process.stdin,
      output: process.stdout,
    })

    const answer = await question(rl, '.env.local already exists. Overwrite? (y/N): ')
    rl.close()

    if (answer.toLowerCase() !== 'y' && answer.toLowerCase() !== 'yes') {
      console.log('Cancelled. Existing .env.local preserved.')
      return
    }
  }

  const rl = createInterface({
    input: process.stdin,
    output: process.stdout,
  })

  const env: Record<string, string> = {}

  console.log('📋 Required Variables:\n')

  // Collect required variables
  for (const envVar of envVars.filter((v) => v.required)) {
    let value = ''
    let valid = false

    while (!valid) {
      const prompt = envVar.defaultValue
        ? `${envVar.name} [${envVar.defaultValue}]: `
        : `${envVar.name}: `
      value = (await question(rl, prompt)).trim() || envVar.defaultValue || ''

      if (!value) {
        console.log(`❌ ${envVar.name} is required!`)
        continue
      }

      if (envVar.validate) {
        const validation = envVar.validate(value)
        if (validation !== true) {
          console.log(`❌ ${validation}`)
          continue
        }
      }

      valid = true
      env[envVar.name] = value
      console.log(`✅ ${envVar.name} set\n`)
    }
  }

  console.log('\n📋 Optional Variables:\n')
  console.log('Press Enter to skip optional variables.\n')

  // Collect optional variables
  for (const envVar of envVars.filter((v) => !v.required)) {
    const prompt = envVar.defaultValue
      ? `${envVar.name} [${envVar.defaultValue}]: `
      : `${envVar.name} (optional): `
    const value = (await question(rl, prompt)).trim()

    if (value) {
      if (envVar.validate) {
        const validation = envVar.validate(value)
        if (validation !== true) {
          console.log(`⚠️  ${validation} - Skipping`)
          continue
        }
      }
      env[envVar.name] = value
      console.log(`✅ ${envVar.name} set\n`)
    } else if (envVar.defaultValue) {
      env[envVar.name] = envVar.defaultValue
      console.log(`✅ ${envVar.name} set to default: ${envVar.defaultValue}\n`)
    } else if (envVar.name === 'CRON_SECRET') {
      // Auto-generate CRON_SECRET if not provided
      const secret = generateRandomSecret()
      env[envVar.name] = secret
      console.log(`✅ ${envVar.name} auto-generated\n`)
    } else {
      console.log(`⏭️  ${envVar.name} skipped\n`)
    }
  }

  rl.close()

  // Generate .env.local file
  let content = '# Environment Variables\n'
  content += '# Generated by setup-env-interactive.ts\n'
  content += '# DO NOT commit this file to version control\n\n'

  content += '# ============================================================================\n'
  content += '# REQUIRED\n'
  content += '# ============================================================================\n\n'

  for (const envVar of envVars.filter((v) => v.required)) {
    content += `# ${envVar.description}\n`
    content += `${envVar.name}=${env[envVar.name]}\n\n`
  }

  content += '# ============================================================================\n'
  content += '# OPTIONAL\n'
  content += '# ============================================================================\n\n'

  for (const envVar of envVars.filter((v) => !v.required)) {
    if (env[envVar.name]) {
      content += `# ${envVar.description}\n`
      content += `${envVar.name}=${env[envVar.name]}\n\n`
    }
  }

  content += '# ============================================================================\n'
  content += '# Add optional service keys below as needed\n'
  content += '# See .env.local.template for all available options\n'
  content += '# ============================================================================\n'

  writeFileSync(envLocalPath, content)

  console.log('\n✅ Environment variables saved to .env.local\n')
  console.log('📋 Next steps:')
  console.log('   1. Review .env.local and add any optional service keys')
  console.log('   2. Run: npm run check:env (to verify)')
  console.log('   3. Run: npm run dev (to start development server)')
  console.log('\n💡 Tip: See .env.local.template for all available options\n')
}

if (require.main === module) {
  main().catch((error) => {
    console.error('Error:', error)
    process.exit(1)
  })
}

export { main }

