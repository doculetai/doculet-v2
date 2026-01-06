import { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import {
  CheckCircle2,
  Calendar,
  Shield,
  ExternalLink,
  AlertTriangle,
  XCircle,
} from 'lucide-react'

interface PageProps {
  params: Promise<{ id: string }>
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id: _id } = await params

  return {
    title: 'Financial Credential | Doculet',
    description: 'Verified financial credential issued by Doculet for US university applications.',
  }
}

async function getCredential(id: string) {
  // TODO: Implement actual credential fetching from database
  // For now, return null to show not found
  void id // Placeholder for future use
  return null
}

export default async function CredentialPage({ params }: PageProps) {
  const { id } = await params
  const credential = await getCredential(id)

  if (!credential) {
    notFound()
  }

  // Placeholder data structure
  const isActive = true
  const isRevoked = false

  return (
    <div className="min-h-screen bg-marketing-bg-light">
      {/* Header */}
      <header className="border-b border-marketing-border bg-white">
        <div className="max-w-[1200px] mx-auto px-6 lg:px-8 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <span className="text-[20px] font-semibold text-marketing-text-primary">Doculet</span>
          </Link>
          <Link
            href="/"
            className="text-[14px] text-marketing-text-muted hover:text-marketing-text-primary transition-colors duration-fast ease-smooth flex items-center gap-1"
          >
            Learn more about Doculet
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-[1000px] mx-auto px-6 lg:px-8 py-12">
        {/* Status Banner */}
        {!isActive && (
          <div
            className={`mb-6 p-4 rounded-[12px] flex items-center gap-3 ${
              isRevoked
                ? 'bg-status-error-subtle border border-status-error text-status-error'
                : 'bg-status-warning-subtle border border-status-warning text-status-warning'
            }`}
          >
            {isRevoked ? (
              <XCircle className="w-5 h-5 flex-shrink-0" />
            ) : (
              <AlertTriangle className="w-5 h-5 flex-shrink-0" />
            )}
            <div>
              <p className="font-medium text-[14px]">
                {isRevoked ? 'This credential has been revoked' : 'This credential has expired'}
              </p>
            </div>
          </div>
        )}

        {/* Credential Card */}
        <div className="bg-white rounded-[12px] border border-marketing-border shadow-sm overflow-hidden">
          {/* Card Header */}
          <div className="px-8 py-6 bg-brand-primary text-white">
            <div className="flex items-center gap-2 text-[14px] opacity-90 mb-2">
              <Shield className="w-4 h-4" />
              Verified by Doculet
            </div>
            <h1 className="text-[28px] font-light tracking-[-0.02em] mb-1">
              Financial Verification Credential
            </h1>
            <p className="mt-1 opacity-90 text-[14px]">Tier 1 - AI Verified</p>
          </div>

          {/* Card Body */}
          <div className="p-8">
            <div className="flex flex-col md:flex-row gap-8 items-center md:items-start">
              {/* Seal Placeholder */}
              <div className="flex-shrink-0">
                <div className="w-32 h-32 rounded-full bg-brand-primary/10 flex items-center justify-center">
                  <Shield className="w-16 h-16 text-brand-primary" />
                </div>
              </div>

              {/* Details */}
              <div className="flex-1 text-center md:text-left">
                <div className="mb-6">
                  <p className="text-[12px] text-marketing-text-muted uppercase tracking-wider mb-1">
                    Verified Holder
                  </p>
                  <p className="text-[20px] font-medium text-marketing-text-primary">
                    Verified User
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-6">
                  <div>
                    <p className="text-[12px] text-marketing-text-muted uppercase tracking-wider mb-1">
                      Trust Score
                    </p>
                    <p className="text-[18px] font-medium text-marketing-text-primary">98/100</p>
                  </div>
                  <div>
                    <p className="text-[12px] text-marketing-text-muted uppercase tracking-wider mb-1">
                      Status
                    </p>
                    <div
                      className={`inline-flex items-center gap-1.5 ${
                        isActive ? 'text-status-success' : 'text-status-error'
                      }`}
                    >
                      {isActive ? (
                        <CheckCircle2 className="w-4 h-4" />
                      ) : (
                        <XCircle className="w-4 h-4" />
                      )}
                      <span className="font-medium text-[14px]">
                        {isActive ? 'Active' : isRevoked ? 'Revoked' : 'Expired'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-[12px] text-marketing-text-muted uppercase tracking-wider mb-1">
                      Issued
                    </p>
                    <div className="flex items-center gap-1.5 text-marketing-text-primary">
                      <Calendar className="w-4 h-4 text-marketing-text-muted" />
                      <span className="text-[14px]">Jan 5, 2026</span>
                    </div>
                  </div>
                  <div>
                    <p className="text-[12px] text-marketing-text-muted uppercase tracking-wider mb-1">
                      Valid Until
                    </p>
                    <div className="flex items-center gap-1.5 text-marketing-text-primary">
                      <Calendar className="w-4 h-4 text-marketing-text-muted" />
                      <span className="text-[14px]">Jan 5, 2027</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* CTA */}
        <div className="mt-8 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-6 py-3 bg-brand-primary text-white rounded-[10px] hover:bg-brand-primary/90 transition-colors duration-fast ease-smooth text-[14px] font-medium"
          >
            Create Your Own Credential
            <ExternalLink className="w-4 h-4" />
          </Link>
        </div>
      </main>
    </div>
  )
}

