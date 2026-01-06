/**
 * Test Database Seed Script
 *
 * Seeds the test database with test data for all test scenarios.
 * Run this before running integration/E2E tests.
 */

import { createClient } from '@supabase/supabase-js'
import {
  getAllTestUsers,
  getAllTestDocuments,
  getAllTestVerifications,
  getAllTestPayments,
  getAllTestSubscriptions,
  getAllTestCreditPackages,
} from '../fixtures'

/**
 * Seed test database
 */
export async function seedTestDatabase(supabaseUrl: string, supabaseKey: string) {
  const supabase = createClient(supabaseUrl, supabaseKey)

  console.log('🌱 Seeding test database...')

  try {
    // Seed users
    console.log('  → Seeding users...')
    const users = getAllTestUsers()
    for (const user of users) {
      // Insert user data (adjust based on your schema)
      // This is a placeholder - adjust to match your actual schema
      await supabase.from('profiles').upsert({
        id: user.id,
        email: user.email,
        role: user.role,
        status: user.status,
        email_verified: user.emailVerified,
        phone_verified: user.phoneVerified,
        two_factor_enabled: user.twoFactorEnabled,
        created_at: user.createdAt.toISOString(),
        updated_at: user.updatedAt.toISOString(),
      })
    }
    console.log(`  ✓ Seeded ${users.length} users`)

    // Seed documents
    console.log('  → Seeding documents...')
    const documents = getAllTestDocuments()
    for (const document of documents) {
      await supabase.from('documents').upsert({
        id: document.id,
        user_id: document.userId,
        document_type: document.documentType,
        file_name: document.fileName,
        file_size_bytes: document.fileSizeBytes,
        mime_type: document.mimeType,
        storage_key: document.storageKey,
        file_hash: document.fileHash,
        status: document.status,
        verified_at: document.verifiedAt?.toISOString(),
        rejected_at: document.rejectedAt?.toISOString(),
        rejection_reason: document.rejectionReason,
        metadata: document.metadata,
        created_at: document.createdAt.toISOString(),
        updated_at: document.updatedAt.toISOString(),
      })
    }
    console.log(`  ✓ Seeded ${documents.length} documents`)

    // Seed verifications
    console.log('  → Seeding verifications...')
    const verifications = getAllTestVerifications()
    for (const verification of verifications) {
      await supabase.from('verifications').upsert({
        id: verification.id,
        document_id: verification.documentId,
        user_id: verification.userId,
        verification_type: verification.verificationType,
        tier: verification.tier,
        status: verification.status,
        trust_score: verification.trustScore,
        risk_level: verification.riskLevel,
        fraud_score: verification.fraudScore,
        completed_at: verification.completedAt?.toISOString(),
        rejected_at: verification.rejectedAt?.toISOString(),
        rejection_reason: verification.rejectionReason,
        metadata: verification.metadata,
        created_at: verification.createdAt.toISOString(),
        updated_at: verification.updatedAt.toISOString(),
      })
    }
    console.log(`  ✓ Seeded ${verifications.length} verifications`)

    // Seed payments
    console.log('  → Seeding payments...')
    const payments = getAllTestPayments()
    for (const payment of payments) {
      await supabase.from('payment_transactions').upsert({
        id: payment.id,
        user_id: payment.userId,
        amount: payment.amount,
        currency: payment.currency,
        status: payment.status,
        payment_method: payment.paymentMethod,
        reference: payment.reference,
        paystack_reference: payment.paystackReference,
        description: payment.description,
        metadata: payment.metadata,
        completed_at: payment.completedAt?.toISOString(),
        failed_at: payment.failedAt?.toISOString(),
        failure_reason: payment.failureReason,
        created_at: payment.createdAt.toISOString(),
        updated_at: payment.updatedAt.toISOString(),
      })
    }
    console.log(`  ✓ Seeded ${payments.length} payments`)

    // Seed subscriptions
    console.log('  → Seeding subscriptions...')
    const subscriptions = getAllTestSubscriptions()
    for (const subscription of subscriptions) {
      await supabase.from('subscriptions').upsert({
        id: subscription.id,
        user_id: subscription.userId,
        plan: subscription.plan,
        status: subscription.status,
        current_period_start: subscription.currentPeriodStart.toISOString(),
        current_period_end: subscription.currentPeriodEnd.toISOString(),
        cancel_at_period_end: subscription.cancelAtPeriodEnd,
        cancelled_at: subscription.cancelledAt?.toISOString(),
        metadata: subscription.metadata,
        created_at: subscription.createdAt.toISOString(),
        updated_at: subscription.updatedAt.toISOString(),
      })
    }
    console.log(`  ✓ Seeded ${subscriptions.length} subscriptions`)

    // Seed credit packages
    console.log('  → Seeding credit packages...')
    const creditPackages = getAllTestCreditPackages()
    for (const package_ of creditPackages) {
      await supabase.from('credit_packages').upsert({
        id: package_.id,
        name: package_.name,
        description: package_.description,
        credits: package_.credits,
        price: package_.price,
        currency: package_.currency,
        is_active: package_.isActive,
        metadata: package_.metadata,
        created_at: package_.createdAt.toISOString(),
        updated_at: package_.updatedAt.toISOString(),
      })
    }
    console.log(`  ✓ Seeded ${creditPackages.length} credit packages`)

    console.log('✅ Test database seeded successfully!')
  } catch (error) {
    console.error('❌ Error seeding test database:', error)
    throw error
  }
}

/**
 * Clear test database
 */
export async function clearTestDatabase(supabaseUrl: string, supabaseKey: string) {
  const supabase = createClient(supabaseUrl, supabaseKey)

  console.log('🧹 Clearing test database...')

  try {
    // Delete in reverse order of dependencies
    await supabase.from('verifications').delete().neq('id', '00000000-0000-0000-0000-000000000000')
    await supabase.from('documents').delete().neq('id', '00000000-0000-0000-0000-000000000000')
    await supabase.from('payment_transactions').delete().neq('id', '00000000-0000-0000-0000-000000000000')
    await supabase.from('subscriptions').delete().neq('id', '00000000-0000-0000-0000-000000000000')
    await supabase.from('credit_packages').delete().neq('id', '00000000-0000-0000-0000-000000000000')
    await supabase.from('profiles').delete().neq('id', '00000000-0000-0000-0000-000000000000')

    console.log('✅ Test database cleared successfully!')
  } catch (error) {
    console.error('❌ Error clearing test database:', error)
    throw error
  }
}

// Run if called directly
if (require.main === module) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || ''

  if (!supabaseUrl || !supabaseKey) {
    console.error('❌ Missing Supabase credentials')
    process.exit(1)
  }

  const command = process.argv[2]

  if (command === 'clear') {
    clearTestDatabase(supabaseUrl, supabaseKey)
      .then(() => process.exit(0))
      .catch(() => process.exit(1))
  } else {
    seedTestDatabase(supabaseUrl, supabaseKey)
      .then(() => process.exit(0))
      .catch(() => process.exit(1))
  }
}

