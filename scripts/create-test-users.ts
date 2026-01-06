/**
 * Create Test Users Script
 *
 * Creates test user accounts for development and testing.
 * Uses Supabase admin client to create users directly, matching the actual schema.
 * 
 * Schema notes:
 * - Profiles table uses: status, onboarding (JSONB), preferences (JSONB)
 * - NO auth_id, email_verified, onboarding_completed fields
 * - Users are matched by email (not auth_id)
 * 
 * Run with: npx tsx scripts/create-test-users.ts
 */

import { config } from 'dotenv'
import { resolve } from 'path'
import { createClient } from '@supabase/supabase-js'
import type { Database } from '@/lib/supabase/database.types'

// Load environment variables from .env.local
config({ path: resolve(process.cwd(), '.env.local') })

// Test user credentials
// Note: Admin role must be created manually or via Supabase dashboard
// as the register API only accepts: student, sponsor, university
const TEST_USERS = [
  {
    email: 'test.student@doculet.dev',
    password: 'TestPassword123!',
    role: 'student' as const,
    firstName: 'Test',
    lastName: 'Student',
  },
  {
    email: 'test.sponsor@doculet.dev',
    password: 'TestPassword123!',
    role: 'sponsor' as const,
    firstName: 'Test',
    lastName: 'Sponsor',
  },
  {
    email: 'test.university@doculet.dev',
    password: 'TestPassword123!',
    role: 'university' as const,
    firstName: 'Test',
    lastName: 'University',
  },
  {
    email: 'totp@doculet.dev',
    password: 'TestPassword123!',
    role: 'student' as const,
    firstName: 'TOTP',
    lastName: 'Test User',
  },
  {
    email: 'test.partner@doculet.dev',
    password: 'TestPassword123!',
    role: 'partner' as const,
    firstName: 'Test',
    lastName: 'Partner',
  },
]

// Admin user (must be created separately)
const ADMIN_USER = {
  email: 'test.admin@doculet.dev',
  password: 'TestPassword123!',
  role: 'admin' as const,
  firstName: 'Test',
  lastName: 'Admin',
}

async function createTestUsers() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !supabaseServiceKey) {
    console.error('❌ Missing required environment variables:')
    console.error('   - NEXT_PUBLIC_SUPABASE_URL')
    console.error('   - SUPABASE_SERVICE_ROLE_KEY')
    console.error('\n💡 Add these to your .env.local file')
    process.exit(1)
  }

  // Create admin client (bypasses RLS)
  const supabase = createClient<Database>(supabaseUrl, supabaseServiceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })

  console.log('🚀 Creating test users directly in Supabase...\n')
  console.log('⚠️  Note: This script requires the profiles table to be accessible.')
  console.log('   If you see "table not found" errors, ensure:')
  console.log('   1. Migrations have been run (supabase migration up)')
  console.log('   2. A view exists in public schema pointing to doculet_v2.profiles')
  console.log('   3. Or use the signup page at http://localhost:3000/signup\n')

  // Create regular users
  for (const user of TEST_USERS) {
    try {
      // Check if user already exists (by email in profiles)
      const { data: existingProfile } = await supabase
        .from('profiles')
        .select('id, email')
        .eq('email', user.email)
        .single()

      if (existingProfile) {
        console.log(`⏭️  User ${user.email} already exists, skipping...`)
        continue
      }

      // Check if auth user exists
      const { data: authUsers } = await supabase.auth.admin.listUsers()
      const existingAuthUser = authUsers?.users.find((u) => u.email === user.email)

      let authUserId: string

      if (existingAuthUser) {
        authUserId = existingAuthUser.id
        console.log(`   Found existing auth user for ${user.email}`)
        // Ensure email is confirmed even if user already exists
        if (!existingAuthUser.email_confirmed_at) {
          const { error: updateError } = await supabase.auth.admin.updateUserById(authUserId, {
            email_confirm: true,
          })
          if (updateError) {
            console.log(`   ⚠️  Could not confirm email for existing user: ${updateError.message}`)
          } else {
            console.log(`   ✅ Confirmed email for existing user`)
          }
        }
      } else {
        // Create auth user
        const { data: authData, error: authError } = await supabase.auth.admin.createUser({
          email: user.email,
          password: user.password,
          email_confirm: true, // Auto-confirm email for testing
        })

        if (authError) {
          console.error(`❌ Failed to create auth user ${user.email}:`, authError.message)
          continue
        }

        if (!authData.user) {
          console.error(`❌ No user data returned for ${user.email}`)
          continue
        }

        authUserId = authData.user.id
      }

      // Create profile using raw SQL to insert directly into doculet_v2.profiles
      // This bypasses PostgREST schema cache issues
      const profileId = crypto.randomUUID()
      
      // Try using Supabase client first (in case view works)
      let result = await supabase.from('profiles').insert({
        id: profileId,
        email: user.email,
        first_name: user.firstName,
        last_name: user.lastName,
        role: user.role,
        status: 'active',
        preferences: {
          emailNotifications: true,
          smsNotifications: false,
          marketingEmails: true,
          twoFactorEnabled: false,
        },
        onboarding: {
          emailVerified: true,
          profileCompleted: true,
          phoneVerified: false,
          identityVerified: false,
          roleSpecificCompleted: true,
        },
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })

      let profileError = result.error

      // If that fails, use raw SQL via RPC or direct SQL execution
      if (profileError && profileError.message?.includes('Could not find the table')) {
        console.log(`   Using raw SQL to insert into doculet_v2.profiles...`)
        
        try {
          // Use Supabase's rpc to execute raw SQL (if available)
          // Otherwise, we'll use a direct SQL query via the REST API
          const sqlQuery = `
            INSERT INTO doculet_v2.profiles (
              id, email, first_name, last_name, role, status,
              preferences, onboarding, created_at, updated_at
            ) VALUES (
              $1::uuid, $2::text, $3::text, $4::text, $5::text, 'active',
              $6::jsonb, $7::jsonb, NOW(), NOW()
            )
          `
          
          // Use direct SQL execution via child_process (psql)
          // This is the most reliable way to insert into doculet_v2.profiles
          const { exec } = await import('child_process')
          const { promisify } = await import('util')
          const execAsync = promisify(exec)
          
          const escapedEmail = user.email.replace(/'/g, "''")
          const escapedFirstName = user.firstName.replace(/'/g, "''")
          const escapedLastName = user.lastName.replace(/'/g, "''")
          
          // Insert directly - triggers should work now that we fixed them
          const sql = `
            INSERT INTO doculet_v2.profiles (
              id, email, first_name, last_name, role, status,
              preferences, onboarding, created_at, updated_at
            ) VALUES (
              '${profileId}'::uuid,
              '${escapedEmail}',
              '${escapedFirstName}',
              '${escapedLastName}',
              '${user.role}',
              'active',
              '{"emailNotifications":true,"smsNotifications":false,"marketingEmails":true,"twoFactorEnabled":false}'::jsonb,
              '{"emailVerified":true,"profileCompleted":true,"phoneVerified":false,"identityVerified":false,"roleSpecificCompleted":true}'::jsonb,
              NOW(),
              NOW()
            )
          `
          
          try {
            await execAsync(`PGPASSWORD=postgres psql -h 127.0.0.1 -p 54322 -U postgres -d postgres -c "${sql.replace(/"/g, '\\"').replace(/\n/g, ' ').trim()}"`)
            profileError = null // Success
            console.log(`   ✅ Profile created via direct SQL`)
          } catch (execError) {
            const errorMsg = execError instanceof Error ? execError.message : String(execError)
            // Check if it's a duplicate key error (user already exists)
            if (errorMsg.includes('duplicate key') || errorMsg.includes('already exists')) {
              console.log(`   ⏭️  Profile already exists for ${user.email}`)
              profileError = null // Not really an error, user already exists
            } else {
              throw new Error(`Failed to execute SQL: ${errorMsg}`)
            }
          }

        } catch (sqlError) {
          profileError = sqlError instanceof Error ? sqlError : new Error(String(sqlError))
          console.error(`   ❌ SQL execution failed: ${profileError.message}`)
        }
      }

      if (profileError) {
        console.error(`❌ Failed to create profile for ${user.email}:`, profileError.message)
        if (profileError.details) {
          console.error(`   Details:`, profileError.details)
        }
        console.error(`   💡 Tip: Ensure the profiles table exists in doculet_v2 schema`)
        console.error(`   💡 Tip: You may need to create a view: CREATE VIEW public.profiles AS SELECT * FROM doculet_v2.profiles;`)
        // Try to delete auth user if profile creation failed (only if we created it)
        if (!existingAuthUser) {
          await supabase.auth.admin.deleteUser(authUserId)
        }
        continue
      }

      console.log(`✅ Created ${user.role} user: ${user.email}`)
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error)
      console.error(`❌ Error creating user ${user.email}:`, errorMsg)
    }
  }

  // Create admin user
  console.log(`\n🔧 Creating admin user...`)
  try {
    // Check if auth user exists
    const { data: adminAuthUsers } = await supabase.auth.admin.listUsers()
    const existingAdminAuthUser = adminAuthUsers?.users.find((u) => u.email === ADMIN_USER.email)

    let adminAuthUserId: string

    if (existingAdminAuthUser) {
      adminAuthUserId = existingAdminAuthUser.id
      console.log(`   Found existing auth user for ${ADMIN_USER.email}`)
      // Ensure email is confirmed even if user already exists
      if (!existingAdminAuthUser.email_confirmed_at) {
        const { error: updateError } = await supabase.auth.admin.updateUserById(adminAuthUserId, {
          email_confirm: true,
        })
        if (updateError) {
          console.log(`   ⚠️  Could not confirm email for existing admin user: ${updateError.message}`)
        } else {
          console.log(`   ✅ Confirmed email for existing admin user`)
        }
      }
    } else {
      // Create auth user
      const { data: adminAuthData, error: adminAuthError } = await supabase.auth.admin.createUser({
        email: ADMIN_USER.email,
        password: ADMIN_USER.password,
        email_confirm: true,
      })

      if (adminAuthError) {
        console.error(`❌ Failed to create auth user ${ADMIN_USER.email}:`, adminAuthError.message)
        console.log(`\n⚠️  Admin user must be created manually. See instructions above.`)
      } else if (!adminAuthData.user) {
        console.error(`❌ No user data returned for ${ADMIN_USER.email}`)
      } else {
        adminAuthUserId = adminAuthData.user.id
        console.log(`✅ Created auth user: ${ADMIN_USER.email}`)
      }
    }

    // Check if profile exists
    if (adminAuthUserId) {
      const { data: existingAdminProfile } = await supabase
        .from('profiles')
        .select('id, email')
        .eq('email', ADMIN_USER.email)
        .single()

      if (existingAdminProfile) {
        console.log(`⏭️  Admin profile already exists for ${ADMIN_USER.email}`)
      } else {
        // Create profile using raw SQL
        const adminProfileId = crypto.randomUUID()
        const escapedEmail = ADMIN_USER.email.replace(/'/g, "''")
        const escapedFirstName = ADMIN_USER.firstName.replace(/'/g, "''")
        const escapedLastName = ADMIN_USER.lastName.replace(/'/g, "''")

        const adminSql = `
          INSERT INTO doculet_v2.profiles (
            id, email, first_name, last_name, role, status,
            preferences, onboarding, created_at, updated_at
          ) VALUES (
            '${adminProfileId}'::uuid,
            '${escapedEmail}',
            '${escapedFirstName}',
            '${escapedLastName}',
            'admin',
            'active',
            '{"emailNotifications":true,"smsNotifications":false,"marketingEmails":true,"twoFactorEnabled":false}'::jsonb,
            '{"emailVerified":true,"profileCompleted":true,"phoneVerified":false,"identityVerified":false,"roleSpecificCompleted":true}'::jsonb,
            NOW(),
            NOW()
          )
        `

        // Use the same SQL execution method as regular users
        const { exec } = await import('child_process')
        const { promisify } = await import('util')
        const execAsync = promisify(exec)
        
        try {
          await execAsync(`PGPASSWORD=postgres psql -h 127.0.0.1 -p 54322 -U postgres -d postgres -c "${adminSql.replace(/"/g, '\\"').replace(/\n/g, ' ').trim()}"`)
          console.log(`✅ Created admin user: ${ADMIN_USER.email}`)
        } catch (execError) {
          const errorMsg = execError instanceof Error ? execError.message : String(execError)
          if (errorMsg.includes('duplicate key') || errorMsg.includes('already exists')) {
            console.log(`⏭️  Admin profile already exists for ${ADMIN_USER.email}`)
          } else {
            console.error(`❌ Failed to create admin profile: ${errorMsg}`)
          }
        }
      }
    }
  } catch (error) {
    console.error(`❌ Error creating admin user:`, error instanceof Error ? error.message : String(error))
  }

  console.log('\n✨ Test user creation complete!')
  console.log('\n📋 Test Credentials:')
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
  TEST_USERS.forEach((user) => {
    console.log(`\n${user.role.toUpperCase()}:`)
    console.log(`  Email:    ${user.email}`)
    console.log(`  Password: ${user.password}`)
  })
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
  console.log('\n💡 See docs/TEST_CREDENTIALS.md for more details')
}

// Run script
createTestUsers().catch((error) => {
  console.error('Fatal error:', error)
  process.exit(1)
})

