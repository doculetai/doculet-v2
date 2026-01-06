/**
 * Public Layout
 *
 * Layout for public verification, certificate, and share pages.
 * Uses full marketing header and footer.
 */

import { MarketingHeader, MarketingFooter } from '@/interface/components/marketing'

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen flex flex-col bg-surface-cream">
      <MarketingHeader />
      <main className="flex-1 pt-20">
        {children}
      </main>
      <MarketingFooter />
    </div>
  )
}
