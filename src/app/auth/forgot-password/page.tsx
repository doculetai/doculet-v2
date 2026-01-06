import { redirect } from 'next/navigation'

/**
 * Redirect /auth/forgot-password to /forgot-password
 * Components reference /auth/forgot-password but pages are in (auth) route group
 */
export default function AuthForgotPasswordRedirect() {
  redirect('/forgot-password')
}

