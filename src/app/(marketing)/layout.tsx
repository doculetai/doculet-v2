/**
 * Marketing Layout
 *
 * Wraps all marketing pages with header, footer, and global styles.
 * Uses corporate trust aesthetic with deep blue theme.
 *
 * Redirects authenticated users to their dashboard based on role.
 */

import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { MarketingLayout as MarketingLayoutComponent } from '@/interface/components/marketing'

/**
 * Default metadata for marketing pages
 */
export const metadata: Metadata = {
  title: {
    default: 'Doculet - Document Verification You Can Trust',
    template: '%s | Doculet',
  },
  description:
    'Secure identity verification, document authentication, and sponsorship management for students, sponsors, and universities across Nigeria.',
  keywords: [
    'document verification',
    'identity verification',
    'BVN verification',
    'NIN verification',
    'student verification',
    'university verification',
    'Nigeria',
    'sponsorship management',
    'academic credentials',
    'fraud detection',
  ],
  authors: [{ name: 'Doculet' }],
  creator: 'Doculet',
  publisher: 'Doculet',
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'https://doculet.com'),
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'en_NG',
    url: '/',
    siteName: 'Doculet',
    title: 'Doculet - Document Verification You Can Trust',
    description:
      'Secure identity verification, document authentication, and sponsorship management for students, sponsors, and universities across Nigeria.',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Doculet - Document Verification Platform',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Doculet - Document Verification You Can Trust',
    description:
      'Secure identity verification, document authentication, and sponsorship management for students, sponsors, and universities across Nigeria.',
    images: ['/og-image.png'],
    creator: '@doculet',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
}

/**
 * Get user's dashboard path based on their role
 */
function getDashboardPath(role: string | null | undefined): string {
  switch (role) {
    case 'student':
      return '/student'
    case 'sponsor':
      return '/sponsor'
    case 'university':
    case 'university_admin':
      return '/university'
    case 'admin':
    case 'super_admin':
      return '/admin'
    default:
      return '/onboarding'
  }
}

export default async function MarketingLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // Skip auth check during build/static generation if env vars not configured
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (supabaseUrl && supabaseKey) {
    try {
      // Check if user is authenticated
      const supabase = await createClient()
      const { data: { user } } = await supabase.auth.getUser()

      // If authenticated, get their profile and redirect to dashboard
      if (user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', user.id)
          .single()

        // Type assertion since we know profiles table has role column
        const role = (profile as { role: string } | null)?.role
        const dashboardPath = getDashboardPath(role)
        redirect(dashboardPath)
      }
    } catch {
      // Ignore errors during build/static generation
    }
  }

  return (
    <MarketingLayoutComponent>
      {children}
    </MarketingLayoutComponent>
  )
}
