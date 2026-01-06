/**
 * Press Page
 *
 * Press and media resources page with:
 * - Press releases
 * - Media kit
 * - Brand assets
 * - Contact information
 */

import type { Metadata } from 'next'
import Link from 'next/link'
import { Download, FileText, Image, Mail, ArrowRight } from 'lucide-react'
import { Button, buttonVariants, Card, CardContent, CardHeader } from '@/interface/components/ui'
import { formatDistanceToNow } from 'date-fns'

export const metadata: Metadata = {
  title: 'Press',
  description: 'Press resources, media kit, and brand assets for journalists and media',
  openGraph: {
    title: 'Press | Doculet',
    description: 'Press resources, media kit, and brand assets for journalists and media',
  },
}

// ============================================================================
// Mock Data
// ============================================================================

interface PressRelease {
  id: string
  title: string
  date: Date
  summary: string
  link?: string
}

const mockPressReleases: PressRelease[] = [
  {
    id: '1',
    title: 'Doculet Launches to Transform Document Verification in Nigeria',
    date: new Date(Date.now() - 1000 * 60 * 60 * 24 * 5),
    summary:
      'Doculet announces its launch, bringing secure, AI-powered document verification to students, sponsors, and universities across Nigeria.',
  },
  {
    id: '2',
    title: 'Doculet Partners with Leading Nigerian Universities',
    date: new Date(Date.now() - 1000 * 60 * 60 * 24 * 30),
    summary:
      'Doculet announces partnerships with top universities to streamline admissions and verification processes.',
  },
]

const brandAssets = [
  {
    name: 'Logo Pack',
    description: 'High-resolution logos in various formats (PNG, SVG)',
    icon: <Image className="w-5 h-5" />,
    downloadUrl: '#',
  },
  {
    name: 'Brand Guidelines',
    description: 'Complete brand guidelines and style guide',
    icon: <FileText className="w-5 h-5" />,
    downloadUrl: '#',
  },
  {
    name: 'Press Kit',
    description: 'Company overview, team bios, and key facts',
    icon: <FileText className="w-5 h-5" />,
    downloadUrl: '#',
  },
]

// ============================================================================
// Press Page Component
// ============================================================================

export default function PressPage() {
  return (
    <div className="min-h-screen bg-surface">
      {/* Hero Section */}
      <section className="border-b border-border-light bg-surface-secondary">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <h1 className="text-heading-2xl font-semibold text-fg mb-4">Press & Media</h1>
            <p className="text-body-lg text-fg-muted mb-8">
              Resources for journalists, bloggers, and media professionals covering Doculet and the
              document verification industry.
            </p>
          </div>
        </div>
      </section>

      {/* Press Releases */}
      <section className="py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-12">
            <h2 className="text-heading-xl font-semibold text-fg mb-4">Press Releases</h2>
            <p className="text-body-md text-fg-muted">Latest news and announcements from Doculet</p>
          </div>
          <div className="space-y-4">
            {mockPressReleases.map((release) => (
              <Card key={release.id} className="hover:border-brand-primary transition-colors">
                <CardHeader>
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                    <div className="flex-1">
                      <div className="text-body-sm text-fg-muted mb-2">
                        {formatDistanceToNow(release.date, { addSuffix: true })}
                      </div>
                      <h3 className="text-heading-md font-semibold text-fg mb-2">
                        {release.title}
                      </h3>
                      <p className="text-body-md text-fg-muted">{release.summary}</p>
                    </div>
                    {release.link && (
                      <div className="flex-shrink-0">
                        <Link href={release.link}>
                          <Button variant="outline" className="flex items-center gap-2">
                            Read More
                            <ArrowRight className="w-4 h-4" />
                          </Button>
                        </Link>
                      </div>
                    )}
                  </div>
                </CardHeader>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Brand Assets */}
      <section className="py-16 bg-surface-secondary">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-12">
            <h2 className="text-heading-xl font-semibold text-fg mb-4">Brand Assets</h2>
            <p className="text-body-md text-fg-muted">
              Download logos, brand guidelines, and press materials
            </p>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {brandAssets.map((asset, index) => (
              <Card key={index} className="hover:border-brand-primary transition-colors">
                <CardContent className="pt-6">
                  <div className="w-10 h-10 rounded-lg bg-brand-primary-subtle flex items-center justify-center text-brand mb-4">
                    {asset.icon}
                  </div>
                  <h3 className="font-semibold text-fg mb-2">{asset.name}</h3>
                  <p className="text-body-sm text-fg-muted mb-4">{asset.description}</p>
                  <a
                    href={asset.downloadUrl}
                    download
                    className={buttonVariants({
                      variant: 'outline',
                      size: 'sm',
                      className: 'w-full flex items-center justify-center gap-2',
                    })}
                  >
                    <Download className="w-4 h-4" />
                    Download
                  </a>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Contact */}
      <section className="py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Card className="bg-brand-primary-subtle border-brand-primary/20">
            <CardContent className="pt-6 text-center">
              <div className="w-12 h-12 rounded-lg bg-brand mx-auto mb-4 flex items-center justify-center">
                <Mail className="w-6 h-6 text-white" />
              </div>
              <h2 className="text-heading-xl font-semibold text-fg mb-4">Media Inquiries</h2>
              <p className="text-body-md text-fg-muted mb-6 max-w-2xl mx-auto">
                For press inquiries, interview requests, or media partnerships, please contact our
                press team.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <a href="mailto:press@doculet.com">
                  <Button className="flex items-center gap-2">
                    <Mail className="w-4 h-4" />
                    press@doculet.com
                  </Button>
                </a>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  )
}

