import { redirect } from 'next/navigation'

/**
 * Redirect /auth/signup to /signup
 * Components reference /auth/signup but pages are in (auth) route group
 */
export default function AuthSignupRedirect() {
  redirect('/signup')
}

