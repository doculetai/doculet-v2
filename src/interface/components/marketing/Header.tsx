'use client'

/**
 * Marketing Header
 *
 * Brex-style clean navigation with white background.
 * Simple navigation links and CTA button.
 */

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Menu, X, ChevronDown } from 'lucide-react'
import { Button } from '@/interface/components/ui'
import { Logo } from '@/interface/components/branding'

const navigation = [
  { name: 'How it works', href: '/how-it-works' },
  { name: 'Pricing', href: '/pricing' },
  { name: 'Solutions', href: '/solutions' },
  { name: 'About', href: '/about' },
]

const companyLinks = [
  { name: 'About', href: '/about', description: 'Our mission and team' },
  { name: 'Press', href: '/about#press', description: 'Media and press kit' },
  { name: 'Careers', href: '/about#careers', description: 'Join our team' },
  { name: 'Contact', href: '/contact', description: 'Get in touch' },
]

export function MarketingHeader() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [companyDropdownOpen, setCompanyDropdownOpen] = useState(false)
  const pathname = usePathname()

  return (
    <header className="sticky top-0 z-50 bg-white border-b" style={{ borderColor: 'var(--marketing-border)' }}>
      <div className="max-w-[1200px] mx-auto px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Logo context="marketing" location="header" className="flex items-center gap-3" />

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-8">
            {navigation.map((item) => {
              const isActive = pathname === item.href || (item.href !== '/' && pathname?.startsWith(item.href))
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`text-[14px] transition-colors ${
                    isActive
                      ? 'font-medium'
                      : ''
                  }`}
                  style={{
                    color: isActive ? 'var(--marketing-text-primary)' : 'var(--marketing-text-muted)',
                  }}
                  onMouseEnter={(e) => {
                    if (!isActive) e.currentTarget.style.color = 'var(--marketing-text-primary)'
                  }}
                  onMouseLeave={(e) => {
                    if (!isActive) e.currentTarget.style.color = 'var(--marketing-text-muted)'
                  }}
                >
                  {item.name}
                </Link>
              )
            })}

            {/* Company Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setCompanyDropdownOpen(true)}
              onMouseLeave={() => setCompanyDropdownOpen(false)}
            >
              <button
                className="flex items-center gap-1 text-[14px] transition-colors"
                style={{ color: 'var(--marketing-text-muted)' }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.color = 'var(--marketing-text-primary)'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.color = 'var(--marketing-text-muted)'
                }}
                aria-expanded={companyDropdownOpen}
                aria-haspopup="true"
              >
                Company
                <ChevronDown className={`w-4 h-4 transition-transform ${companyDropdownOpen ? 'rotate-180' : ''}`} />
              </button>

              {/* Dropdown Menu */}
              {companyDropdownOpen && (
                <div className="absolute top-full left-0 pt-2 w-56">
                  <div
                    className="bg-white rounded-[12px] shadow-lg py-2"
                    style={{ border: '1px solid var(--marketing-border)' }}
                  >
                    {companyLinks.map((link) => (
                      <Link
                        key={link.name}
                        href={link.href}
                        className="block px-4 py-2.5 transition-colors hover:bg-[var(--marketing-bg-light)]"
                        onClick={() => setCompanyDropdownOpen(false)}
                      >
                        <span className="block text-[14px] font-medium" style={{ color: 'var(--marketing-text-primary)' }}>
                          {link.name}
                        </span>
                        <span className="block text-[12px]" style={{ color: 'var(--marketing-text-muted)' }}>
                          {link.description}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <Link
              href="/docs"
              className="text-[14px] transition-colors"
              style={{ color: 'var(--marketing-text-muted)' }}
              onMouseEnter={(e) => {
                e.currentTarget.style.color = 'var(--marketing-text-primary)'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.color = 'var(--marketing-text-muted)'
              }}
            >
              Docs
            </Link>
          </nav>

          {/* Desktop Actions */}
          <div className="hidden lg:flex items-center gap-4">
            <Link href="/login">
              <Button variant="ghost" size="sm">
                Sign in
              </Button>
            </Link>
            <Link href="/signup">
              <Button size="sm" style={{ borderRadius: 'var(--marketing-button-radius)' }}>
                Get started
              </Button>
            </Link>
          </div>

          {/* Mobile Menu Button */}
          <button
            type="button"
            className="lg:hidden p-2 -mr-2"
            style={{ color: 'var(--marketing-text-primary)' }}
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t bg-white" style={{ borderColor: 'var(--marketing-border)' }}>
          <div className="max-w-[1200px] mx-auto px-6 lg:px-8 py-6 space-y-1">
            {navigation.map((item) => (
              <Link
                key={item.name}
                href={item.href}
                className="block text-[16px] py-3 transition-colors"
                style={{ color: 'var(--marketing-text-muted)' }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.color = 'var(--marketing-text-primary)'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.color = 'var(--marketing-text-muted)'
                }}
                onClick={() => setMobileMenuOpen(false)}
              >
                {item.name}
              </Link>
            ))}

            {/* Company Section */}
            <div className="py-3">
              <span
                className="block text-[12px] font-medium uppercase tracking-wider mb-2"
                style={{ color: 'var(--marketing-text-muted)' }}
              >
                Company
              </span>
              <div className="space-y-1 pl-3">
                {companyLinks.map((link) => (
                  <Link
                    key={link.name}
                    href={link.href}
                    className="block text-[15px] py-2 transition-colors"
                    style={{ color: 'var(--marketing-text-muted)' }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.color = 'var(--marketing-text-primary)'
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.color = 'var(--marketing-text-muted)'
                    }}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    {link.name}
                  </Link>
                ))}
              </div>
            </div>

            <Link
              href="/docs"
              className="block text-[16px] py-3 transition-colors"
              style={{ color: 'var(--marketing-text-muted)' }}
              onMouseEnter={(e) => {
                e.currentTarget.style.color = 'var(--marketing-text-primary)'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.color = 'var(--marketing-text-muted)'
              }}
              onClick={() => setMobileMenuOpen(false)}
            >
              Docs
            </Link>

            {/* Mobile Actions */}
            <div className="mt-4 pt-4 border-t flex flex-col gap-2" style={{ borderColor: 'var(--marketing-border)' }}>
              <Link href="/login" onClick={() => setMobileMenuOpen(false)}>
                <Button variant="ghost" fullWidth>
                  Sign in
                </Button>
              </Link>
              <Link href="/signup" onClick={() => setMobileMenuOpen(false)}>
                <Button fullWidth style={{ borderRadius: 'var(--marketing-button-radius)' }}>
                  Get started
                </Button>
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  )
}

export default MarketingHeader
