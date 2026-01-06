import { redirect } from 'next/navigation'

/**
 * Redirect /auth/reset-password to /reset-password
 * Components reference /auth/reset-password but pages are in (auth) route group
 */
export default function AuthResetPasswordRedirect() {
  redirect('/reset-password')
}

