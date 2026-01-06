'use client'

/**
 * University Explorer Page
 *
 * Discovery page for students to browse and explore universities.
 * Features:
 * - Search universities by name, country, program
 * - Filter by country, program type
 * - Sort by popularity, name
 * - University cards with key information
 * - Featured/recommended universities section
 */

import { useState, useMemo, useCallback } from 'react'
import Link from 'next/link'
import { Button, Badge, Input, Card } from '@/interface/components/ui'
import { useUniversitySearch, type UniversitySearchResult } from '@/lib/react-query/hooks/universities'

// ============================================================================
// Types
// ============================================================================

type SortOption = 'popularity' | 'name' | 'programs'
type ProgramType = 'undergraduate' | 'postgraduate' | 'doctorate' | 'all'

interface UniversityFilters {
  search: string
  country: string
  programType: ProgramType
  sortBy: SortOption
}

// ============================================================================
// Constants
// ============================================================================

const COUNTRIES = [
  { value: '', label: 'All Countries' },
  { value: 'nigeria', label: 'Nigeria' },
  { value: 'ghana', label: 'Ghana' },
  { value: 'kenya', label: 'Kenya' },
  { value: 'south-africa', label: 'South Africa' },
  { value: 'uk', label: 'United Kingdom' },
  { value: 'usa', label: 'United States' },
  { value: 'canada', label: 'Canada' },
]

const PROGRAM_TYPES = [
  { value: 'all', label: 'All Programs' },
  { value: 'undergraduate', label: 'Undergraduate' },
  { value: 'postgraduate', label: 'Postgraduate' },
  { value: 'doctorate', label: 'Doctorate' },
]

const SORT_OPTIONS = [
  { value: 'popularity', label: 'Most Popular' },
  { value: 'name', label: 'Name (A-Z)' },
  { value: 'programs', label: 'Most Programs' },
]

// ============================================================================
// Loading Skeletons
// ============================================================================

function FeaturedSkeleton() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {[...Array(3)].map((_, i) => (
        <div
          key={i}
          className="relative overflow-hidden bg-surface rounded-xl border border-border-light p-5"
        >
          <div className="flex items-center gap-4 mb-4">
            <div className="w-16 h-16 bg-surface-raised rounded-xl animate-pulse" />
            <div className="flex-1 space-y-2">
              <div className="h-5 w-3/4 bg-surface-raised rounded animate-pulse" />
              <div className="h-4 w-1/2 bg-surface-raised rounded animate-pulse" />
            </div>
          </div>
          <div className="space-y-2">
            <div className="h-3 w-full bg-surface-raised rounded animate-pulse" />
            <div className="h-3 w-2/3 bg-surface-raised rounded animate-pulse" />
          </div>
          <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-transparent via-white/10 to-transparent" />
        </div>
      ))}
    </div>
  )
}

function UniversityCardSkeleton({ delay = 0 }: { delay?: number }) {
  return (
    <div
      className="relative overflow-hidden bg-surface rounded-xl border border-border-light p-5"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-start gap-4">
        <div className="w-14 h-14 bg-surface-raised rounded-xl animate-pulse flex-shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="h-5 w-3/4 bg-surface-raised rounded animate-pulse" />
          <div className="h-4 w-1/2 bg-surface-raised rounded animate-pulse" />
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <div className="h-6 w-20 bg-surface-raised rounded-full animate-pulse" />
        <div className="h-6 w-24 bg-surface-raised rounded-full animate-pulse" />
      </div>
      <div className="mt-4 flex justify-between items-center">
        <div className="h-4 w-24 bg-surface-raised rounded animate-pulse" />
        <div className="h-9 w-20 bg-surface-raised rounded-lg animate-pulse" />
      </div>
      <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-transparent via-white/5 to-transparent" />
    </div>
  )
}

// ============================================================================
// University Card Component
// ============================================================================

interface UniversityCardProps {
  id: string
  name: string
  logoUrl?: string
  location: string
  country: string
  programsCount: number
  programs: string[]
  isVerified?: boolean
  popularity?: number
  className?: string
  style?: React.CSSProperties
}

function UniversityCard({
  id,
  name,
  logoUrl,
  location,
  country,
  programsCount,
  programs,
  isVerified,
  popularity,
  className = '',
  style,
}: UniversityCardProps) {
  const initials = name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <Card
      hoverable
      className={`group transition-all duration-200 hover:-translate-y-1 ${className}`}
      style={style}
    >
      <div className="flex items-start gap-4">
        {/* Logo */}
        <div className="w-14 h-14 rounded-xl bg-brand-primary-subtle flex items-center justify-center flex-shrink-0 overflow-hidden">
          {logoUrl ? (
            <img src={logoUrl} alt={name} className="w-full h-full object-cover" />
          ) : (
            <span className="text-label-lg text-brand font-bold">{initials}</span>
          )}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="text-label-md text-fg font-medium truncate group-hover:text-brand transition-colors">
              {name}
            </h3>
            {isVerified && (
              <VerifiedIcon className="w-4 h-4 text-brand flex-shrink-0" />
            )}
          </div>
          <div className="flex items-center gap-1 mt-1 text-body-sm text-fg-muted">
            <LocationIcon className="w-3.5 h-3.5 flex-shrink-0" />
            <span className="truncate">
              {location}, {country}
            </span>
          </div>
        </div>

        {/* Popularity indicator */}
        {popularity !== undefined && popularity > 80 && (
          <Badge variant="brand" size="sm">
            <FireIcon className="w-3 h-3 mr-1" />
            Popular
          </Badge>
        )}
      </div>

      {/* Programs */}
      <div className="mt-4 flex flex-wrap gap-2">
        {programs.slice(0, 3).map((program, i) => (
          <Badge key={i} variant="secondary" size="sm">
            {program}
          </Badge>
        ))}
        {programs.length > 3 && (
          <Badge variant="ghost" size="sm">
            +{programs.length - 3} more
          </Badge>
        )}
      </div>

      {/* Footer */}
      <div className="mt-4 pt-4 border-t border-border-light flex items-center justify-between">
        <div className="text-body-sm text-fg-muted">
          <span className="text-fg font-medium">{programsCount}</span> programs available
        </div>
        <Link href={`/student/explore/${id}/apply`}>
          <Button variant="primary" size="sm">
            Apply
            <ArrowRightIcon className="w-4 h-4 ml-1" />
          </Button>
        </Link>
      </div>
    </Card>
  )
}

// ============================================================================
// Featured University Card (Larger)
// ============================================================================

function FeaturedUniversityCard({
  id,
  name,
  logoUrl,
  location,
  country,
  description,
  programsCount,
  isVerified,
  rank,
}: {
  id: string
  name: string
  logoUrl?: string
  location: string
  country: string
  description?: string
  programsCount: number
  isVerified?: boolean
  rank?: number
}) {
  const initials = name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <Link
      href={`/student/explore/${id}`}
      className="group relative overflow-hidden bg-gradient-to-br from-brand/5 to-brand-gold/5 rounded-xl border border-brand/20 p-5 hover:border-brand/40 transition-all duration-200 hover:-translate-y-1"
    >
      {/* Rank badge */}
      {rank && rank <= 3 && (
        <div className="absolute top-3 right-3">
          <Badge variant="brand" size="sm">
            #{rank} Featured
          </Badge>
        </div>
      )}

      <div className="flex items-center gap-4 mb-4">
        <div className="w-16 h-16 rounded-xl bg-brand-primary-subtle flex items-center justify-center overflow-hidden">
          {logoUrl ? (
            <img src={logoUrl} alt={name} className="w-full h-full object-cover" />
          ) : (
            <span className="text-heading-md text-brand font-bold">{initials}</span>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="text-label-lg text-fg font-semibold truncate group-hover:text-brand transition-colors">
              {name}
            </h3>
            {isVerified && <VerifiedIcon className="w-5 h-5 text-brand flex-shrink-0" />}
          </div>
          <div className="flex items-center gap-1 mt-1 text-body-sm text-fg-muted">
            <LocationIcon className="w-4 h-4 flex-shrink-0" />
            <span>
              {location}, {country}
            </span>
          </div>
        </div>
      </div>

      {description && (
        <p className="text-body-sm text-fg-muted line-clamp-2 mb-4">{description}</p>
      )}

      <div className="flex items-center justify-between">
        <div className="text-body-sm text-fg-muted">
          <span className="text-fg font-medium">{programsCount}</span> programs
        </div>
        <span className="text-label-sm text-brand group-hover:underline">
          View details
          <ArrowRightIcon className="w-4 h-4 inline ml-1" />
        </span>
      </div>
    </Link>
  )
}

// ============================================================================
// University Explorer Page
// ============================================================================

export default function StudentExplorePage() {
  // Filter state
  const [filters, setFilters] = useState<UniversityFilters>({
    search: '',
    country: '',
    programType: 'all',
    sortBy: 'popularity',
  })

  // Debounced search for API calls
  const [debouncedSearch, setDebouncedSearch] = useState('')

  // Handle search input with debounce
  const handleSearchChange = useCallback((value: string) => {
    setFilters((prev) => ({ ...prev, search: value }))
    // Debounce the API call
    const timer = setTimeout(() => {
      setDebouncedSearch(value)
    }, 300)
    return () => clearTimeout(timer)
  }, [])

  // Fetch universities
  const {
    data: universitiesData,
    isLoading: universitiesLoading,
    error: universitiesError,
  } = useUniversitySearch(
    debouncedSearch,
    filters.country ? { state: filters.country } : undefined,
    1,
    50
  )

  // Fetch featured universities (using empty search to get featured)
  const { data: featuredData, isLoading: featuredLoading } = useUniversitySearch('', undefined, 1, 10)

  // Get universities list - memoize to prevent unnecessary re-renders
  const universities = useMemo(() => universitiesData?.items ?? [], [universitiesData?.items])
  const featured = featuredData?.items ?? []
  const hasUniversities = universities.length > 0

  // Sort universities client-side (backup if API doesn't support)
  const sortedUniversities = useMemo(() => {
    if (!universities.length) return []

    return [...universities].sort((a, b) => {
      switch (filters.sortBy) {
        case 'name':
          return a.name.localeCompare(b.name)
        case 'programs':
          // Use enrollment as proxy for programs
          return (b.enrollmentTotal ?? 0) - (a.enrollmentTotal ?? 0)
        case 'popularity':
        default:
          // Use relevance as proxy for popularity
          return (b.relevance ?? 0) - (a.relevance ?? 0)
      }
    })
  }, [universities, filters.sortBy])

  return (
    <div className="space-y-8">
      {/* Decorative background */}
      <div className="fixed top-0 right-0 w-[600px] h-[600px] bg-gradient-to-bl from-brand-primary-subtle/30 via-transparent to-transparent pointer-events-none -z-10" />

      {/* Header */}
      <section className="animate-fade-up">
        <div className="flex items-center gap-3 mb-1">
          <div className="w-2 h-8 bg-gradient-to-b from-brand to-brand-gold rounded-full" />
          <h1 className="text-heading-xl text-fg">Explore Universities</h1>
        </div>
        <p className="text-body-md text-fg-muted ml-5">
          Discover and apply to universities worldwide
        </p>
      </section>

      {/* Search and Filters */}
      <section className="animate-fade-up" style={{ animationDelay: '50ms' }}>
        <div className="bg-surface rounded-xl border border-border-light p-4 shadow-card">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Search */}
            <div className="md:col-span-2">
              <Input
                placeholder="Search universities, programs..."
                value={filters.search}
                onChange={(e) => handleSearchChange(e.target.value)}
                startIcon={<SearchIcon className="w-4 h-4" />}
              />
            </div>

            {/* Country Filter */}
            <div>
              <select
                value={filters.country}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, country: e.target.value }))
                }
                className="w-full h-10 px-3 bg-surface text-fg border border-border rounded-md text-body-md focus:border-brand focus:ring-2 focus:ring-brand/20 outline-none transition-all"
              >
                {COUNTRIES.map((country) => (
                  <option key={country.value} value={country.value}>
                    {country.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Program Type Filter */}
            <div>
              <select
                value={filters.programType}
                onChange={(e) =>
                  setFilters((prev) => ({
                    ...prev,
                    programType: e.target.value as ProgramType,
                  }))
                }
                className="w-full h-10 px-3 bg-surface text-fg border border-border rounded-md text-body-md focus:border-brand focus:ring-2 focus:ring-brand/20 outline-none transition-all"
              >
                {PROGRAM_TYPES.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Sort and Results Count */}
          <div className="flex items-center justify-between mt-4 pt-4 border-t border-border-light">
            <p className="text-body-sm text-fg-muted">
              {universitiesLoading ? (
                'Loading...'
              ) : (
                <>
                  <span className="text-fg font-medium">{sortedUniversities.length}</span>{' '}
                  universities found
                </>
              )}
            </p>
            <div className="flex items-center gap-2">
              <span className="text-body-sm text-fg-muted">Sort by:</span>
              <select
                value={filters.sortBy}
                onChange={(e) =>
                  setFilters((prev) => ({
                    ...prev,
                    sortBy: e.target.value as SortOption,
                  }))
                }
                className="h-8 px-2 bg-surface text-fg border border-border rounded-md text-body-sm focus:border-brand focus:ring-2 focus:ring-brand/20 outline-none transition-all"
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Universities */}
      {!filters.search && (
        <section className="animate-fade-up" style={{ animationDelay: '100ms' }}>
          <div className="flex items-center gap-2 mb-4">
            <div className="w-1.5 h-6 bg-brand-gold rounded-full" />
            <h2 className="text-heading-md text-fg">Featured Universities</h2>
            <Badge variant="brand" size="sm">
              <StarIcon className="w-3 h-3 mr-1" />
              Recommended
            </Badge>
          </div>

          {featuredLoading ? (
            <FeaturedSkeleton />
          ) : featured.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {featured.slice(0, 3).map((uni: UniversitySearchResult, index: number) => (
                <FeaturedUniversityCard
                  key={uni.unitid}
                  id={uni.unitid}
                  name={uni.name}
                  logoUrl={uni.website}
                  location={`${uni.city}, ${uni.state}`}
                  country={uni.state}
                  description={`${uni.sector} ${uni.level} institution`}
                  programsCount={0}
                  isVerified={false}
                  rank={index + 1}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-fg-muted">
              No featured universities available
            </div>
          )}
        </section>
      )}

      {/* All Universities */}
      <section className="animate-fade-up" style={{ animationDelay: '150ms' }}>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-1.5 h-6 bg-brand rounded-full" />
            <h2 className="text-heading-md text-fg">
              {filters.search ? 'Search Results' : 'All Universities'}
            </h2>
          </div>
        </div>

        {universitiesLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => (
              <UniversityCardSkeleton key={i} delay={i * 50} />
            ))}
          </div>
        ) : universitiesError ? (
          <div className="text-center py-12 bg-surface rounded-xl border border-border-light">
            <ExclamationIcon className="w-12 h-12 text-danger mx-auto mb-4" />
            <h3 className="text-label-lg text-fg mb-2">Failed to load universities</h3>
            <p className="text-body-sm text-fg-muted mb-4">
              Please try again later or adjust your filters.
            </p>
            <Button
              variant="secondary"
              onClick={() => window.location.reload()}
            >
              Try Again
            </Button>
          </div>
        ) : hasUniversities ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {sortedUniversities.map((uni, index) => (
              <UniversityCard
                key={uni.unitid}
                id={uni.unitid}
                name={uni.name}
                logoUrl={uni.website}
                location={`${uni.city}, ${uni.state}`}
                country={uni.state}
                programsCount={0}
                programs={[]}
                isVerified={false}
                popularity={uni.relevance ?? 0}
                className="animate-fade-up"
                style={{ animationDelay: `${(index % 6) * 50}ms` }}
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-12 bg-surface rounded-xl border border-border-light border-dashed">
            <UniversityIcon className="w-12 h-12 text-fg-muted mx-auto mb-4" />
            <h3 className="text-label-lg text-fg mb-2">No universities found</h3>
            <p className="text-body-sm text-fg-muted mb-4">
              Try adjusting your search or filters to find more universities.
            </p>
            <Button
              variant="secondary"
              onClick={() =>
                setFilters({
                  search: '',
                  country: '',
                  programType: 'all',
                  sortBy: 'popularity',
                })
              }
            >
              Clear Filters
            </Button>
          </div>
        )}
      </section>

      {/* Load More */}
      {hasUniversities && universitiesData?.hasMore && (
        <div className="text-center">
          <Button variant="secondary" size="lg">
            Load More Universities
          </Button>
        </div>
      )}
    </div>
  )
}

// ============================================================================
// Icons
// ============================================================================

function SearchIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
    </svg>
  )
}

function LocationIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
    </svg>
  )
}

function VerifiedIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 01-1.043 3.296 3.745 3.745 0 01-3.296 1.043A3.745 3.745 0 0112 21c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 01-3.296-1.043 3.745 3.745 0 01-1.043-3.296A3.745 3.745 0 013 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 011.043-3.296 3.746 3.746 0 013.296-1.043A3.746 3.746 0 0112 3c1.268 0 2.39.63 3.068 1.593a3.746 3.746 0 013.296 1.043 3.746 3.746 0 011.043 3.296A3.745 3.745 0 0121 12z" />
    </svg>
  )
}

function ArrowRightIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
    </svg>
  )
}

function StarIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="currentColor" viewBox="0 0 24 24">
      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
    </svg>
  )
}

function FireIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.362 5.214A8.252 8.252 0 0112 21 8.25 8.25 0 016.038 7.048 8.287 8.287 0 009 9.6a8.983 8.983 0 013.361-6.867 8.21 8.21 0 003 2.48z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 18a3.75 3.75 0 00.495-7.467 5.99 5.99 0 00-1.925 3.546 5.974 5.974 0 01-2.133-1A3.75 3.75 0 0012 18z" />
    </svg>
  )
}

function UniversityIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.26 10.147a60.436 60.436 0 00-.491 6.347A48.627 48.627 0 0112 20.904a48.627 48.627 0 018.232-4.41 60.46 60.46 0 00-.491-6.347m-15.482 0a50.57 50.57 0 00-2.658-.813A59.905 59.905 0 0112 3.493a59.902 59.902 0 0110.399 5.84c-.896.248-1.783.52-2.658.814m-15.482 0A50.697 50.697 0 0112 13.489a50.702 50.702 0 017.74-3.342M6.75 15a.75.75 0 100-1.5.75.75 0 000 1.5zm0 0v-3.675A55.378 55.378 0 0112 8.443m-7.007 11.55A5.981 5.981 0 006.75 15.75v-1.5" />
    </svg>
  )
}

function ExclamationIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
    </svg>
  )
}
