import { redirect } from 'next/navigation'

/**
 * Redirect /auth/verify-email to /verify-email
 * Components reference /auth/verify-email but pages are in (auth) route group
 */
export default function AuthVerifyEmailRedirect() {
  redirect('/verify-email')
}

