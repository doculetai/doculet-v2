/**
 * Robots.txt Generator
 *
 * Controls search engine crawling behavior using Next.js 15 robots API.
 * Allows public pages, blocks dashboard and API routes.
 */

import type { MetadataRoute } from 'next'

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://doculet.com'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: [
          '/',
          '/about',
          '/pricing',
          '/contact',
          '/login',
          '/signup',
          '/privacy',
          '/terms',
          '/verify/*',
          '/certificate/*',
        ],
        disallow: [
          '/api/',
          '/student/',
          '/sponsor/',
          '/university/',
          '/admin/',
          '/onboarding/',
          '/settings/',
          '/share/*',
          '/_next/',
          '/static/',
        ],
      },
      {
        // Block aggressive crawlers
        userAgent: ['AhrefsBot', 'SemrushBot', 'MJ12bot', 'DotBot'],
        disallow: ['/'],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  }
}
