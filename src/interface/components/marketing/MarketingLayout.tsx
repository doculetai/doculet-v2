/**
 * Marketing Layout
 *
 * Wrapper component for marketing pages with Header and Footer.
 */

import { MarketingHeader } from './Header'
import { MarketingFooter } from './Footer'

export interface MarketingLayoutProps {
  children: React.ReactNode
}

export function MarketingLayout({ children }: MarketingLayoutProps) {
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <MarketingHeader />
      <main className="flex-1">{children}</main>
      <MarketingFooter />
    </div>
  )
}

