/**
 * Careers Page
 *
 * Careers and job listings page with:
 * - Open positions
 * - Company culture
 * - Benefits
 * - Application process
 */

import type { Metadata } from 'next'
import Link from 'next/link'
import { MapPin, Clock, Briefcase, ArrowRight, Users, Heart, Zap, Shield } from 'lucide-react'
import { Button, Card, CardContent, CardHeader, Badge } from '@/interface/components/ui'

export const metadata: Metadata = {
  title: 'Careers',
  description: 'Join the Doculet team and help build the future of document verification',
  openGraph: {
    title: 'Careers | Doculet',
    description: 'Join the Doculet team and help build the future of document verification',
  },
}

// ============================================================================
// Mock Data
// ============================================================================

interface JobOpening {
  id: string
  title: string
  department: string
  location: string
  type: 'full-time' | 'part-time' | 'contract' | 'internship'
  description: string
  requirements: string[]
  postedAt: Date
}

const mockJobs: JobOpening[] = [
  {
    id: '1',
    title: 'Senior Full-Stack Engineer',
    department: 'Engineering',
    location: 'Lagos, Nigeria (Remote)',
    type: 'full-time',
    description:
      'We\'re looking for an experienced full-stack engineer to help build and scale our document verification platform.',
    requirements: [
      '5+ years of experience with TypeScript/JavaScript',
      'Experience with Next.js and React',
      'Strong understanding of database design',
      'Experience with cloud infrastructure (AWS, Vercel)',
    ],
    postedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3),
  },
  {
    id: '2',
    title: 'Product Designer',
    department: 'Design',
    location: 'Lagos, Nigeria (Hybrid)',
    type: 'full-time',
    description:
      'Join our design team to create beautiful, intuitive experiences for students, sponsors, and universities.',
    requirements: [
      '3+ years of product design experience',
      'Strong portfolio showcasing UX/UI work',
      'Experience with Figma',
      'Understanding of accessibility best practices',
    ],
    postedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 7),
  },
  {
    id: '3',
    title: 'DevOps Engineer',
    department: 'Engineering',
    location: 'Remote',
    type: 'full-time',
    description:
      'Help us build and maintain a reliable, scalable infrastructure for our platform.',
    requirements: [
      '3+ years of DevOps experience',
      'Experience with CI/CD pipelines',
      'Knowledge of containerization (Docker, Kubernetes)',
      'Experience with monitoring and observability tools',
    ],
    postedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 10),
  },
]

const benefits = [
  {
    icon: <Users className="w-6 h-6" />,
    title: 'Great Team',
    description: 'Work with talented, passionate people who care about making a difference',
  },
  {
    icon: <Heart className="w-6 h-6" />,
    title: 'Health & Wellness',
    description: 'Comprehensive health insurance and wellness programs',
  },
  {
    icon: <Zap className="w-6 h-6" />,
    title: 'Flexible Work',
    description: 'Remote-first culture with flexible hours and work arrangements',
  },
  {
    icon: <Shield className="w-6 h-6" />,
    title: 'Learning & Growth',
    description: 'Budget for conferences, courses, and professional development',
  },
]

// ============================================================================
// Careers Page Component
// ============================================================================

export default function CareersPage() {
  return (
    <div className="min-h-screen bg-surface">
      {/* Hero Section */}
      <section className="border-b border-border-light bg-surface-secondary">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <h1 className="text-heading-2xl font-semibold text-fg mb-4">Join Our Team</h1>
            <p className="text-body-lg text-fg-muted mb-8">
              We're building the future of document verification. Join us in making secure,
              accessible verification a reality for students, sponsors, and universities across
              Nigeria and beyond.
            </p>
            <div className="flex items-center gap-4">
              <Link href="#openings">
                <Button className="flex items-center gap-2">
                  View Openings
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-12 text-center">
            <h2 className="text-heading-xl font-semibold text-fg mb-4">Why Work at Doculet</h2>
            <p className="text-body-md text-fg-muted max-w-2xl mx-auto">
              We offer competitive benefits and a culture that values growth, collaboration, and
              impact.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
            {benefits.map((benefit, index) => (
              <Card key={index}>
                <CardContent className="pt-6">
                  <div className="w-12 h-12 rounded-lg bg-brand-primary-subtle flex items-center justify-center text-brand mb-4">
                    {benefit.icon}
                  </div>
                  <h3 className="font-semibold text-fg mb-2">{benefit.title}</h3>
                  <p className="text-body-sm text-fg-muted">{benefit.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Open Positions */}
      <section id="openings" className="py-16 bg-surface-secondary">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-12">
            <h2 className="text-heading-xl font-semibold text-fg mb-4">Open Positions</h2>
            <p className="text-body-md text-fg-muted">
              We're always looking for talented people to join our team
            </p>
          </div>
          <div className="space-y-4">
            {mockJobs.map((job) => (
              <Card key={job.id} className="hover:border-brand-primary transition-colors">
                <CardHeader>
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-heading-md font-semibold text-fg">{job.title}</h3>
                        <Badge variant="secondary">{job.department}</Badge>
                      </div>
                      <div className="flex flex-wrap items-center gap-4 text-body-sm text-fg-muted mb-3">
                        <span className="flex items-center gap-1">
                          <MapPin className="w-4 h-4" />
                          {job.location}
                        </span>
                        <span className="flex items-center gap-1">
                          <Briefcase className="w-4 h-4" />
                          {job.type.replace('-', ' ')}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-4 h-4" />
                          {new Date(job.postedAt).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                          })}
                        </span>
                      </div>
                      <p className="text-body-md text-fg-muted mb-4">{job.description}</p>
                      <div className="mb-4">
                        <h4 className="text-body-sm font-medium text-fg mb-2">Requirements:</h4>
                        <ul className="list-disc list-inside text-body-sm text-fg-muted space-y-1">
                          {job.requirements.map((req, index) => (
                            <li key={index}>{req}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                    <div className="flex-shrink-0">
                      <Button className="flex items-center gap-2">
                        Apply Now
                        <ArrowRight className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Card className="bg-brand-primary-subtle border-brand-primary/20">
            <CardContent className="pt-6 text-center">
              <h2 className="text-heading-xl font-semibold text-fg mb-4">
                Don't see a role that fits?
              </h2>
              <p className="text-body-md text-fg-muted mb-6 max-w-2xl mx-auto">
                We're always interested in hearing from talented people. Send us your resume and
                we'll keep you in mind for future opportunities.
              </p>
              <Button variant="outline" className="flex items-center gap-2 mx-auto">
                Send General Application
                <ArrowRight className="w-4 h-4" />
              </Button>
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  )
}

