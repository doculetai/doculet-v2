'use client'

/**
 * EmptyState Component
 *
 * Illustrated empty states with welcoming messages and CTAs.
 * Different variants for documents, verifications, and wallet.
 */

import { type ReactNode } from 'react'
import Link from 'next/link'
import { Button } from '@/interface/components/ui'

// ============================================================================
// Types
// ============================================================================

export type EmptyStateVariant = 'documents' | 'verifications' | 'wallet' | 'share' | 'generic'

export interface EmptyStateProps {
  variant?: EmptyStateVariant
  title?: string
  description?: string
  actionLabel?: string
  actionHref?: string
  onAction?: () => void
  secondaryActionLabel?: string
  secondaryActionHref?: string
  className?: string
}

// ============================================================================
// Variant Configurations
// ============================================================================

const variantConfig: Record<EmptyStateVariant, { title: string; description: string; illustration: ReactNode }> = {
  documents: {
    title: 'No documents yet',
    description: 'Upload your first document to get started with verification. Bank statements, IDs, and transcripts are all welcome.',
    illustration: <DocumentsIllustration />,
  },
  verifications: {
    title: 'No verifications',
    description: 'Once you upload documents and request verification, they\'ll appear here for tracking.',
    illustration: <VerificationsIllustration />,
  },
  wallet: {
    title: 'Your wallet is empty',
    description: 'Top up your wallet to start verifying documents. Credits are used for verification services.',
    illustration: <WalletIllustration />,
  },
  share: {
    title: 'No share links yet',
    description: 'Create share links to securely share your verified documents with universities, sponsors, or employers.',
    illustration: <ShareIllustration />,
  },
  generic: {
    title: 'Nothing here yet',
    description: 'This section is empty. Start by taking an action below.',
    illustration: <GenericIllustration />,
  },
}

// ============================================================================
// EmptyState Component
// ============================================================================

export function EmptyState({
  variant = 'generic',
  title,
  description,
  actionLabel,
  actionHref,
  onAction,
  secondaryActionLabel,
  secondaryActionHref,
  className = '',
}: EmptyStateProps) {
  const config = variantConfig[variant]

  return (
    <div
      className={`
        flex flex-col items-center justify-center
        py-12 px-6
        text-center
        animate-fade-up
        ${className}
      `}
    >
      {/* Illustration */}
      <div className="mb-6 w-48 h-48">
        {config.illustration}
      </div>

      {/* Title */}
      <h3 className="text-heading-md text-fg mb-2">
        {title ?? config.title}
      </h3>

      {/* Description */}
      <p className="text-body-md text-fg-muted max-w-md mb-6">
        {description ?? config.description}
      </p>

      {/* Actions */}
      <div className="flex flex-col sm:flex-row items-center gap-3">
        {actionLabel && (actionHref || onAction) && (
          actionHref ? (
            <Link href={actionHref}>
              <Button variant="primary" size="lg">
                {actionLabel}
              </Button>
            </Link>
          ) : (
            <Button variant="primary" size="lg" onClick={onAction}>
              {actionLabel}
            </Button>
          )
        )}

        {secondaryActionLabel && secondaryActionHref && (
          <Link href={secondaryActionHref}>
            <Button variant="secondary" size="lg">
              {secondaryActionLabel}
            </Button>
          </Link>
        )}
      </div>
    </div>
  )
}

// ============================================================================
// Illustrations
// ============================================================================

function DocumentsIllustration() {
  return (
    <svg viewBox="0 0 200 200" fill="none" className="w-full h-full">
      {/* Background circle */}
      <circle cx="100" cy="100" r="80" fill="url(#docGradient)" opacity="0.1" />

      {/* Stack of documents */}
      <g transform="translate(50, 40)">
        {/* Back document */}
        <rect x="20" y="10" width="70" height="90" rx="4" fill="#e4e4e7" />

        {/* Middle document */}
        <rect x="10" y="5" width="70" height="90" rx="4" fill="#f4f4f5" stroke="#d4d4d8" strokeWidth="1" />

        {/* Front document */}
        <rect x="0" y="0" width="70" height="90" rx="4" fill="white" stroke="#d4d4d8" strokeWidth="1" />

        {/* Document lines */}
        <rect x="10" y="15" width="30" height="4" rx="2" fill="#053195" opacity="0.2" />
        <rect x="10" y="25" width="50" height="3" rx="1.5" fill="#e4e4e7" />
        <rect x="10" y="33" width="45" height="3" rx="1.5" fill="#e4e4e7" />
        <rect x="10" y="41" width="48" height="3" rx="1.5" fill="#e4e4e7" />
        <rect x="10" y="49" width="40" height="3" rx="1.5" fill="#e4e4e7" />

        {/* Checkmark badge */}
        <circle cx="55" cy="70" r="12" fill="#053195" />
        <path d="M50 70l3 3 7-7" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </g>

      {/* Floating elements */}
      <circle cx="45" cy="60" r="4" fill="#c9a227" opacity="0.5" />
      <circle cx="160" cy="90" r="6" fill="#053195" opacity="0.3" />
      <circle cx="150" cy="140" r="3" fill="#c9a227" opacity="0.4" />

      <defs>
        <linearGradient id="docGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#053195" />
          <stop offset="100%" stopColor="#c9a227" />
        </linearGradient>
      </defs>
    </svg>
  )
}

function VerificationsIllustration() {
  return (
    <svg viewBox="0 0 200 200" fill="none" className="w-full h-full">
      {/* Background circle */}
      <circle cx="100" cy="100" r="80" fill="url(#verifyGradient)" opacity="0.1" />

      {/* Shield */}
      <g transform="translate(60, 35)">
        <path
          d="M40 0L80 15V55C80 85 40 110 40 110C40 110 0 85 0 55V15L40 0Z"
          fill="white"
          stroke="#053195"
          strokeWidth="2"
        />

        {/* Inner shield gradient */}
        <path
          d="M40 10L70 22V52C70 75 40 95 40 95C40 95 10 75 10 52V22L40 10Z"
          fill="url(#shieldGradient)"
          opacity="0.1"
        />

        {/* Checkmark */}
        <path
          d="M25 55L35 65L55 40"
          stroke="#059669"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>

      {/* Sparkles */}
      <path d="M45 50L48 55L45 60L42 55Z" fill="#c9a227" />
      <path d="M155 70L158 75L155 80L152 75Z" fill="#c9a227" />
      <path d="M160 130L162 133L160 136L158 133Z" fill="#053195" opacity="0.5" />

      <defs>
        <linearGradient id="verifyGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#059669" />
          <stop offset="100%" stopColor="#053195" />
        </linearGradient>
        <linearGradient id="shieldGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#053195" />
          <stop offset="100%" stopColor="#059669" />
        </linearGradient>
      </defs>
    </svg>
  )
}

function WalletIllustration() {
  return (
    <svg viewBox="0 0 200 200" fill="none" className="w-full h-full">
      {/* Background circle */}
      <circle cx="100" cy="100" r="80" fill="url(#walletGradient)" opacity="0.1" />

      {/* Wallet */}
      <g transform="translate(40, 55)">
        {/* Wallet body */}
        <rect x="0" y="20" width="120" height="70" rx="8" fill="white" stroke="#d4d4d8" strokeWidth="1" />

        {/* Wallet flap */}
        <path
          d="M0 35C0 30.5817 3.58172 27 8 27H112C116.418 27 120 30.5817 120 35V40H0V35Z"
          fill="#053195"
        />

        {/* Card slot indicator */}
        <rect x="80" y="50" width="30" height="8" rx="4" fill="#f4f4f5" />
        <circle cx="95" cy="54" r="3" fill="#c9a227" />

        {/* Coin stack */}
        <g transform="translate(15, 45)">
          <ellipse cx="20" cy="25" rx="18" ry="5" fill="#d4d4d8" />
          <ellipse cx="20" cy="20" rx="18" ry="5" fill="#e4e4e7" />
          <ellipse cx="20" cy="15" rx="18" ry="5" fill="#f4f4f5" />
          <ellipse cx="20" cy="10" rx="18" ry="5" fill="#c9a227" />
          <text x="20" y="13" textAnchor="middle" fontSize="8" fill="#053195" fontWeight="bold">₦</text>
        </g>
      </g>

      {/* Floating coins */}
      <circle cx="155" cy="65" r="10" fill="#c9a227" opacity="0.7" />
      <text x="155" y="69" textAnchor="middle" fontSize="10" fill="#053195" fontWeight="bold">₦</text>

      <circle cx="50" cy="140" r="8" fill="#c9a227" opacity="0.5" />

      <defs>
        <linearGradient id="walletGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#c9a227" />
          <stop offset="100%" stopColor="#053195" />
        </linearGradient>
      </defs>
    </svg>
  )
}

function ShareIllustration() {
  return (
    <svg viewBox="0 0 200 200" fill="none" className="w-full h-full">
      {/* Background circle */}
      <circle cx="100" cy="100" r="80" fill="url(#shareGradient)" opacity="0.1" />

      {/* Central node */}
      <circle cx="100" cy="100" r="20" fill="#053195" />
      <path d="M93 100l4 4 8-8" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

      {/* Connection lines */}
      <line x1="100" y1="80" x2="100" y2="50" stroke="#053195" strokeWidth="2" strokeDasharray="4 4" opacity="0.5" />
      <line x1="117" y1="110" x2="145" y2="130" stroke="#053195" strokeWidth="2" strokeDasharray="4 4" opacity="0.5" />
      <line x1="83" y1="110" x2="55" y2="130" stroke="#053195" strokeWidth="2" strokeDasharray="4 4" opacity="0.5" />

      {/* Outer nodes */}
      <circle cx="100" cy="40" r="15" fill="white" stroke="#c9a227" strokeWidth="2" />
      <text x="100" y="45" textAnchor="middle" fontSize="12" fill="#053195">🎓</text>

      <circle cx="150" cy="140" r="15" fill="white" stroke="#c9a227" strokeWidth="2" />
      <text x="150" y="145" textAnchor="middle" fontSize="12" fill="#053195">🏢</text>

      <circle cx="50" cy="140" r="15" fill="white" stroke="#c9a227" strokeWidth="2" />
      <text x="50" y="145" textAnchor="middle" fontSize="12" fill="#053195">👤</text>

      {/* Sparkles */}
      <circle cx="130" cy="60" r="4" fill="#c9a227" opacity="0.6" />
      <circle cx="70" cy="70" r="3" fill="#c9a227" opacity="0.4" />

      <defs>
        <linearGradient id="shareGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#053195" />
          <stop offset="100%" stopColor="#c9a227" />
        </linearGradient>
      </defs>
    </svg>
  )
}

function GenericIllustration() {
  return (
    <svg viewBox="0 0 200 200" fill="none" className="w-full h-full">
      {/* Background circle */}
      <circle cx="100" cy="100" r="80" fill="#f4f4f5" />

      {/* Empty box */}
      <g transform="translate(55, 50)">
        {/* Box back */}
        <path d="M45 30L90 50V100L45 80V30Z" fill="#e4e4e7" />
        <path d="M0 50L45 30V80L0 100V50Z" fill="#f4f4f5" />
        <path d="M0 50L45 30L90 50L45 70L0 50Z" fill="white" stroke="#d4d4d8" strokeWidth="1" />

        {/* Dotted lines inside */}
        <path d="M45 70V40" stroke="#d4d4d8" strokeWidth="1" strokeDasharray="3 3" />
      </g>

      {/* Floating elements */}
      <circle cx="50" cy="70" r="5" fill="#053195" opacity="0.2" />
      <circle cx="155" cy="85" r="4" fill="#c9a227" opacity="0.3" />
      <circle cx="140" cy="140" r="3" fill="#053195" opacity="0.2" />
    </svg>
  )
}

export default EmptyState
