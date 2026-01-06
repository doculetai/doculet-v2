'use client'

/**
 * Application Targets Page
 *
 * Manage target universities for applications.
 */

import { useState, useMemo, useCallback } from 'react'
import Link from 'next/link'
import { Button, Input, Card, CardHeader, CardContent } from '@/interface/components/ui'
import { EmptyState } from '@/interface/components/student'
import { UrlInputField } from '@/interface/components/student/UrlInputField'
import { SmartUniversityInput } from '@/interface/components/forms/SmartUniversityInput'
import { useUniversitySearch } from '@/lib/react-query/hooks/universities'
// import type { EnrichedUniversityData } from '@/lib/url-parser/university-enricher'
import {
  Search,
  MapPin,
  GraduationCap,
  Trash2,
  ArrowLeft,
  Globe,
  Link2,
} from 'lucide-react'

// ============================================================================
// Types
// ============================================================================

interface UniversityTarget {
  name: string
  ipedsId?: string
  state?: string
  sector?: string
  programType?: string
  expectedStart?: string
}

interface SearchResult {
  id: string
  name: string
  city: string
  state: string
  sector: string
  level: string
  website?: string
}

// ============================================================================
// Components
// ============================================================================

function UniversitySearchResult({
  result,
  onSelect,
}: {
  result: SearchResult
  onSelect: (result: SearchResult) => void
}) {
  return (
    <button
      onClick={() => onSelect(result)}
      className="w-full text-left p-4 rounded-lg border border-border-light hover:border-brand-primary/50 hover:bg-surface-tertiary transition-colors"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          <h4 className="font-medium text-fg mb-1">{result.name}</h4>
          <div className="flex items-center gap-4 text-body-sm text-fg-muted">
            <span className="flex items-center gap-1">
              <MapPin className="w-3 h-3" />
              {result.city}, {result.state}
            </span>
            <span>{result.sector}</span>
            <span>{result.level}</span>
          </div>
        </div>
        <Globe className="w-4 h-4 text-fg-muted flex-shrink-0" />
      </div>
    </button>
  )
}

// ============================================================================
// Main Component
// ============================================================================

export default function ApplicationTargetsPage() {
  const [searchQuery, setSearchQuery] = useState('')
  const [urlInput, setUrlInput] = useState('')
  const [target, setTarget] = useState<UniversityTarget | null>(null)
  const [showUrlInput, setShowUrlInput] = useState(false)

  // Search universities using IPEDS API
  const { data: universitiesData, isLoading: isSearching } = useUniversitySearch(
    searchQuery,
    undefined,
    1,
    20
  )

  // Transform university results to SearchResult format
  const searchResults = useMemo(() => {
    if (!universitiesData?.items) return []
    return universitiesData.items.map((university) => ({
      id: university.unitid,
      name: university.name,
      city: university.city,
      state: university.state,
      sector: university.sector,
      level: university.level,
      website: university.website,
    }))
  }, [universitiesData])

  // Handle search
  const handleSearch = useCallback((query: string) => {
    setSearchQuery(query)
  }, [])

  const handleSelectUniversity = useCallback((result: SearchResult) => {
    setTarget({
      name: result.name,
      ipedsId: result.id,
      state: result.state,
      sector: result.sector,
    })
    setSearchQuery('')
    setShowUrlInput(false)
    setUrlInput('')
  }, [])

  const handleRemoveTarget = () => {
    setTarget(null)
  }

  // Handle enriched data from URL (currently unused - URL parsing handled by UrlInputField)
  // const handleUrlEnrichment = useCallback((data: EnrichedUniversityData) => {
  //   if (data.name && data.ipedsId) {
  //     setTarget({
  //       name: data.name,
  //       ipedsId: data.ipedsId,
  //       state: data.state,
  //       sector: data.sector,
  //     })
  //     setSearchQuery(data.name) // Pre-fill search with university name
  //     setUrlInput('')
  //     setShowUrlInput(false)
  //   }
  // }, [])

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/student/applications">
          <Button variant="outline" size="sm" className="flex items-center gap-2">
            <ArrowLeft className="w-4 h-4" />
            Back
          </Button>
        </Link>
        <div>
          <h1 className="text-heading-xl font-semibold text-fg mb-1">Target University</h1>
          <p className="text-body-md text-fg-muted">
            Set your target university for application tracking
          </p>
        </div>
      </div>

      {/* Current Target */}
      {target ? (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-brand-primary-subtle flex items-center justify-center">
                  <GraduationCap className="w-5 h-5 text-brand" />
                </div>
                <div>
                  <h3 className="font-medium text-fg">{target.name}</h3>
                  {target.state && <p className="text-body-sm text-fg-muted">{target.state}</p>}
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleRemoveTarget}
                className="flex items-center gap-2"
              >
                <Trash2 className="w-4 h-4" />
                Remove
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              {target.sector && (
                <div>
                  <span className="text-body-xs text-fg-muted">Sector</span>
                  <p className="text-body-sm font-medium text-fg">{target.sector}</p>
                </div>
              )}
              {target.programType && (
                <div>
                  <span className="text-body-xs text-fg-muted">Program Type</span>
                  <p className="text-body-sm font-medium text-fg">{target.programType}</p>
                </div>
              )}
              {target.expectedStart && (
                <div>
                  <span className="text-body-xs text-fg-muted">Expected Start</span>
                  <p className="text-body-sm font-medium text-fg">{target.expectedStart}</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      ) : (
        <EmptyState
          variant="generic"
          title="No target university set"
          description="Set a target university to track your application progress and requirements."
        />
      )}

      {/* Search */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-heading-md font-semibold text-fg">Search Universities</h2>
              <p className="text-body-sm text-fg-muted">
                Search for your target university or paste an NCES IPEDS URL to auto-populate data
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowUrlInput(!showUrlInput)}
              className="flex items-center gap-2"
            >
              <Link2 className="w-4 h-4" />
              {showUrlInput ? 'Hide' : 'Paste URL'}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* URL Input (shown when toggle is on) */}
            {showUrlInput && (
              <UrlInputField
                value={urlInput}
                onChange={setUrlInput}
                onParse={(parsed) => {
                  // Handle parsed URL data - need to fetch enriched data separately
                  // For now, just log it - enrichment would need to be done via API
                  console.log('Parsed URL:', parsed)
                }}
                placeholder="Paste NCES IPEDS data center URL or Zoom meeting link..."
              />
            )}

            {/* Search Input - Using SmartUniversityInput for auto-suggest */}
            <SmartUniversityInput
              value={searchQuery}
              onChange={(value) => {
                setSearchQuery(value)
                handleSearch(value)
              }}
              onUniversitySelect={(suggestion) => {
                // Auto-select when suggestion is chosen
                const result: SearchResult = {
                  id: suggestion.value,
                  name: suggestion.label.split(',')[0] ?? suggestion.label, // Extract name from label
                  city: suggestion.metadata?.city || '',
                  state: suggestion.metadata?.state || '',
                  sector: suggestion.metadata?.sector || '',
                  level: suggestion.metadata?.level || '',
                }
                handleSelectUniversity(result)
              }}
              placeholder="Search universities..."
              autoSuggest={true}
            />

            {/* Search Results */}
            {isSearching && (
              <div className="text-center py-8">
                <p className="text-body-sm text-fg-muted">Searching...</p>
              </div>
            )}

            {!isSearching && searchResults.length > 0 && (
              <div className="space-y-2">
                {searchResults.map((result) => (
                  <UniversitySearchResult
                    key={result.id}
                    result={result}
                    onSelect={handleSelectUniversity}
                  />
                ))}
              </div>
            )}

            {!isSearching && searchQuery.length >= 2 && searchResults.length === 0 && (
              <div className="text-center py-8">
                <p className="text-body-sm text-fg-muted">No universities found</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

