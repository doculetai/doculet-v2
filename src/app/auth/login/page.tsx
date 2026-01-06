import { redirect } from 'next/navigation'

/**
 * Redirect /auth/login to /login
 * Components reference /auth/login but pages are in (auth) route group
 */
export default function AuthLoginRedirect() {
  redirect('/login')
}

