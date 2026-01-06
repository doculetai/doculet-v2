/**
 * Favicon Component
 *
 * Server component that generates favicon metadata for Next.js.
 * This should be used in the root layout.
 */

import { getMediator } from '@/application/mediator-instance'
import { GetFaviconMetadataQuery } from '@/application/branding'
import { Result } from '@/domain/shared/types'
import type { Metadata } from 'next'
import type { Icons } from 'next/dist/lib/metadata/types/metadata-types'

/**
 * Get favicon metadata for Next.js metadata API
 */
export async function getFaviconMetadata(): Promise<Metadata['icons']> {
  try {
    const mediator = await getMediator()
    const result = await mediator.query(new GetFaviconMetadataQuery())

    if (!Result.isOk(result)) {
      // Fallback to default favicon
      return {
        icon: [
          { url: '/favicon.ico', sizes: 'any' },
          { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
          { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
        ],
        apple: [
          { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
        ],
      }
    }

    return result.value as Icons as Icons
  } catch (_error) {
    // Fallback to default favicon on error
    return {
      icon: [
        { url: '/favicon.ico', sizes: 'any' },
        { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
        { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      ],
      apple: [
        { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
      ],
    }
  }
}

