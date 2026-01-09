/**
 * Onboarding Page
 *
 * Main onboarding wizard orchestrator that:
 * - Determines user role and shows appropriate steps
 * - Wraps wizard in OnboardingProvider
 * - Handles navigation on complete/skip
 */

// Force dynamic rendering to avoid build-time Supabase errors
export const dynamic = 'force-dynamic'

import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import type { UserRole } from '@/interface/components/onboarding'
import OnboardingPageClient from './OnboardingPageClient'
import { createConsoleLogger } from '@/infrastructure/logging'

// ============================================================================
// Onboarding Page Component (Server Component)
// ============================================================================

export default async function OnboardingPage() {
  const logger = createConsoleLogger({ operation: 'OnboardingPage' })
  const startTime = Date.now()

  logger.info('Onboarding page requested')

  const supabase = await createClient()
  
  // Get authenticated user
  const authStartTime = Date.now()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  const authDuration = Date.now() - authStartTime

  if (authError || !user) {
    logger.warn('User not authenticated, redirecting to login', {
      authError: authError?.message,
      hasUser: !!user,
      authDuration,
      duration: Date.now() - startTime,
    })
    redirect('/auth/login?callbackUrl=/onboarding')
  }

  logger.debug('User authenticated', {
    userId: user.id,
    email: user.email,
    authDuration,
  })

  // Get user profile
  const profileStartTime = Date.now()
  const { data: profile } = await supabase
    .from('profiles')
    .select('id, role, first_name, last_name, email, phone, avatar')
    .eq('email', user.email || '')
    .single()
  const profileDuration = Date.now() - profileStartTime

  if (!profile) {
    logger.warn('Profile not found, redirecting to login', {
      userId: user.id,
      email: user.email,
      profileDuration,
      duration: Date.now() - startTime,
    })
    redirect('/auth/login?callbackUrl=/onboarding')
  }

  logger.debug('Profile loaded', {
    profileId: profile.id,
    role: profile.role,
    hasFirstName: !!profile.first_name,
    hasLastName: !!profile.last_name,
    hasPhone: !!profile.phone,
    hasAvatar: !!profile.avatar,
    profileDuration,
  })

  // Get onboarding status from API
  let onboardingStatus = null
  try {
    const statusStartTime = Date.now()
    logger.debug('Fetching onboarding status from API')
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
    const { cookies } = await import('next/headers')
    const cookieStore = cookies()
    const cookieHeader = cookieStore.toString()
    
    const response = await fetch(`${baseUrl}/api/v2/users/me/onboarding`, {
      headers: {
        Cookie: cookieHeader,
      },
      cache: 'no-store',
    })
    const statusDuration = Date.now() - statusStartTime
    
    if (response.ok) {
      onboardingStatus = await response.json()
      logger.debug('Onboarding status loaded', {
        statusDuration,
        hasData: !!onboardingStatus.data,
        completedSteps: onboardingStatus.data?.completedSteps,
        progress: onboardingStatus.data?.progress,
      })
    } else {
      logger.warn('Failed to load onboarding status', {
        status: response.status,
        statusText: response.statusText,
        statusDuration,
      })
    }
  } catch (err) {
    logger.error('Error loading onboarding status', err as Error, {
      duration: Date.now() - startTime,
    })
    // Continue with empty state
  }

  const userRole = (profile.role || 'student') as UserRole
  const userName = profile.first_name && profile.last_name 
    ? `${profile.first_name} ${profile.last_name}`
    : user.user_metadata?.full_name || user.email?.split('@')[0] || 'User'
  const userEmail = profile.email || user.email || ''

  // Map backend completed steps to frontend step IDs
  const backendToFrontendMap: Record<string, string> = {
    'email_verification': 'profile',
    'profile_completion': 'profile',
    'complete_profile': 'profile',
    'phone_verification': 'profile',
    'verify_phone': 'profile',
    'identity_verification': 'kyc_bvn',
    'verify_identity': 'kyc_bvn',
    'student_data': 'first_document',
    'sponsor_data': 'company_info',
    'university_data': 'institution_info',
  }
  
  const completedSteps = onboardingStatus?.data?.completedSteps
    ?.map((step: string) => backendToFrontendMap[step] || step)
    .filter((step: string) => step !== undefined) || []

  logger.info('Onboarding page data prepared', {
    userId: profile.id,
    userRole,
    userName,
    userEmail,
    completedStepsCount: completedSteps.length,
    completedSteps,
    totalDuration: Date.now() - startTime,
  })

  return (
    <OnboardingPageClient
      userId={profile.id}
      userRole={userRole}
      userName={userName}
      userEmail={profile.email || user.email || ''}
      completedSteps={completedSteps}
      initialFormData={{
        firstName: profile.first_name || undefined,
        lastName: profile.last_name || undefined,
        phone: profile.phone || undefined,
        avatarUrl: profile.avatar || undefined,
      }}
    />
  )
}
