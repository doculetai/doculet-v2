import { redirect } from 'next/navigation'

/**
 * Redirect /auth/magic-link to /magic-link
 * Components reference /auth/magic-link but pages are in (auth) route group
 */
export default function AuthMagicLinkRedirect() {
  redirect('/magic-link')
}

