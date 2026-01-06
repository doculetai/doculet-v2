'use client'

/**
 * University Detail Page
 *
 * Detailed view of a university with programs, requirements, and application options.
 */

import { useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button, Card, CardHeader, CardContent, Badge } from '@/interface/components/ui'
import { EmptyState } from '@/interface/components/student'
import {
  ArrowLeft,
  ArrowRight,
  GraduationCap,
  MapPin,
  Globe,
  Users,
  ExternalLink,
  Bookmark,
  BookmarkCheck,
} from 'lucide-react'

// ============================================================================
// Types
// ============================================================================

interface UniversityData {
  id: string
  name: string
  city: string
  state: string
  website?: string
  sector: string
  level: string
  enrollment?: {
    total: number
    international: number
    internationalPct: number
  }
  programs?: {
    count: number
    list: Array<{
      id: string
      name: string
      level: string
      cipCode: string
    }>
  }
}

// ============================================================================
// Main Component
// ============================================================================

export default function UniversityDetailPage() {
  const params = useParams()
  const router = useRouter()
  const universityId = params.id as string
  const [isSaved, setIsSaved] = useState(false)

  // TODO: Implement API call to fetch university data
  // const { data, isLoading, error } = useQuery({
  //   queryKey: ['university', universityId],
  //   queryFn: () => fetchUniversity(universityId),
  // })

  // Mock data for now
  const isLoading = false
  const error = null
  const data: UniversityData | null = {
    id: universityId,
    name: 'Stanford University',
    city: 'Stanford',
    state: 'CA',
    website: 'https://stanford.edu',
    sector: 'Private',
    level: '4-year',
    enrollment: {
      total: 17000,
      international: 3400,
      internationalPct: 20,
    },
    programs: {
      count: 150,
      list: [
        { id: '1', name: 'Computer Science', level: 'Graduate', cipCode: '11.0101' },
        { id: '2', name: 'Business Administration', level: 'Graduate', cipCode: '52.0201' },
      ],
    },
  }

  // Loading state
  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 bg-surface-tertiary rounded animate-pulse" />
        <div className="h-64 bg-surface-tertiary rounded-xl animate-pulse" />
      </div>
    )
  }

  // Error state
  if (error || !data) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="sm" onClick={() => router.back()} className="flex items-center gap-2">
            <ArrowLeft className="w-4 h-4" />
            Back
          </Button>
        </div>
        <EmptyState
          variant="generic"
          title="University not found"
          description="We couldn't find details for this university."
          actionLabel="Go Back"
          onAction={() => router.back()}
        />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="sm" onClick={() => router.back()} className="flex items-center gap-2">
            <ArrowLeft className="w-4 h-4" />
            Back
          </Button>
          <div>
            <h1 className="text-heading-xl font-semibold text-fg mb-1">{data.name}</h1>
            <div className="flex items-center gap-4 text-body-sm text-fg-muted">
              <span className="flex items-center gap-1">
                <MapPin className="w-4 h-4" />
                {data.city}, {data.state}
              </span>
              <span>{data.sector}</span>
              <span>{data.level}</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsSaved(!isSaved)}
            className="flex items-center gap-2"
          >
            {isSaved ? (
              <>
                <BookmarkCheck className="w-4 h-4" />
                Saved
              </>
            ) : (
              <>
                <Bookmark className="w-4 h-4" />
                Save
              </>
            )}
          </Button>
          {data.website && (
            <a
              href={data.website}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-outline btn-sm flex items-center gap-2"
            >
              <Globe className="w-4 h-4" />
              Website
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
      </div>

      {/* Stats */}
      {data.enrollment && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-brand-primary-subtle flex items-center justify-center">
                  <Users className="w-5 h-5 text-brand" />
                </div>
                <div>
                  <p className="text-body-xs text-fg-muted">Total Enrollment</p>
                  <p className="text-heading-md font-semibold text-fg">
                    {data.enrollment.total.toLocaleString()}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-brand-primary-subtle flex items-center justify-center">
                  <Globe className="w-5 h-5 text-brand" />
                </div>
                <div>
                  <p className="text-body-xs text-fg-muted">International Students</p>
                  <p className="text-heading-md font-semibold text-fg">
                    {data.enrollment.international.toLocaleString()} ({data.enrollment.internationalPct}%)
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-brand-primary-subtle flex items-center justify-center">
                  <GraduationCap className="w-5 h-5 text-brand" />
                </div>
                <div>
                  <p className="text-body-xs text-fg-muted">Programs</p>
                  <p className="text-heading-md font-semibold text-fg">
                    {data.programs?.count ?? 'N/A'}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Programs */}
      {data.programs && data.programs.list.length > 0 && (
        <Card>
          <CardHeader>
            <h2 className="text-heading-md font-semibold text-fg">Available Programs</h2>
            <p className="text-body-sm text-fg-muted">
              {data.programs.count} programs available at this university
            </p>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {data.programs.list.map((program) => (
                <div
                  key={program.id}
                  className="flex items-center justify-between p-4 bg-surface-tertiary rounded-lg"
                >
                  <div>
                    <h4 className="font-medium text-fg mb-1">{program.name}</h4>
                    <p className="text-body-sm text-fg-muted">{program.level}</p>
                  </div>
                  <Badge variant="secondary">{program.cipCode}</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Application CTA */}
      <Card className="bg-brand-primary-subtle border-brand-primary/20">
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <h3 className="text-heading-md font-semibold text-fg mb-1">
                Ready to apply to {data.name}?
              </h3>
              <p className="text-body-sm text-fg-muted">
                Make sure your documents are verified and ready to share
              </p>
            </div>
            <Link href="/student/applications">
              <Button size="lg" className="flex items-center gap-2">
                Start Application
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

