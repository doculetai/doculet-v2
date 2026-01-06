import { Metadata } from 'next'
import { MagicLinkPageClient } from './MagicLinkPageClient'

export const metadata: Metadata = {
  title: 'Magic Link | Doculet',
  description: 'Sign in with a magic link',
}

interface MagicLinkPageProps {
  searchParams: Promise<{ token?: string; error?: string }>
}

export default async function MagicLinkPage({ searchParams }: MagicLinkPageProps) {
  const params = await searchParams
  const token = params.token
  const error = params.error

  return <MagicLinkPageClient token={token} error={error} />
}
