/**
 * Help Search Page
 *
 * Search results page for help articles with:
 * - Search query display
 * - Filtered results
 * - Category filters
 * - No results state
 */

import type { Metadata } from 'next'
import Link from 'next/link'
import { Search, Book, ArrowRight, X } from 'lucide-react'
import { Button, Card, CardContent, Badge, Input } from '@/interface/components/ui'
import { searchArticles, getCategories } from '@/lib/help/help-utils'
import { redirect } from 'next/navigation'

export const metadata: Metadata = {
  title: 'Search Help | Help Center',
  description: 'Search results for help articles',
}

// ============================================================================
// Help Search Page Component
// ============================================================================

interface SearchPageProps {
  searchParams: Promise<{ q?: string; category?: string }>
}

export default async function HelpSearchPage({ searchParams }: SearchPageProps) {
  const params = await searchParams
  const query = params.q?.trim() || ''
  const categoryFilter = params.category || ''

  // Redirect to help center if no query
  if (!query) {
    redirect('/help')
  }

  // Search articles
  const searchResults = searchArticles(query)
  const categories = getCategories()

  // Filter by category if specified
  const filteredResults = categoryFilter
    ? searchResults.filter((result) => result.article.categorySlug === categoryFilter)
    : searchResults

  // Get category info
  const selectedCategory = categoryFilter
    ? categories.find((cat) => cat.slug === categoryFilter)
    : null

  return (
    <div className="min-h-screen bg-surface">
      {/* Header */}
      <section className="border-b border-border-light bg-surface-secondary">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <Link href="/help">
            <Button variant="outline" size="sm" className="flex items-center gap-2 mb-6">
              <ArrowRight className="w-4 h-4 rotate-180" />
              Back to Help Center
            </Button>
          </Link>
          <div className="max-w-3xl">
            <h1 className="text-heading-2xl font-semibold text-fg mb-4">Search Results</h1>
            <form action="/help/search" method="get" className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-fg-muted" />
              <Input
                type="search"
                name="q"
                defaultValue={query}
                placeholder="Search for help..."
                className="pl-12 pr-4 py-3 text-body-md"
              />
              <Button type="submit" className="absolute right-2 top-1/2 -translate-y-1/2" size="sm">
                Search
              </Button>
            </form>
            {query && (
              <p className="text-body-sm text-fg-muted mt-3">
                {filteredResults.length === 0
                  ? 'No results found'
                  : `Found ${filteredResults.length} ${filteredResults.length === 1 ? 'result' : 'results'} for "${query}"`}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Filters */}
      {categories.length > 0 && (
        <section className="border-b border-border-light">
          <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-body-sm text-fg-muted">Filter by category:</span>
              <Link
                href={`/help/search?q=${encodeURIComponent(query)}`}
                className={`
                  px-3 py-1.5 rounded-lg text-body-sm font-medium transition-colors
                  ${!categoryFilter
                    ? 'bg-brand text-white'
                    : 'bg-surface-tertiary text-fg hover:bg-surface-hover'}
                `}
              >
                All
              </Link>
              {categories.map((category) => (
                <Link
                  key={category.slug}
                  href={`/help/search?q=${encodeURIComponent(query)}&category=${category.slug}`}
                  className={`
                    px-3 py-1.5 rounded-lg text-body-sm font-medium transition-colors
                    ${categoryFilter === category.slug
                      ? 'bg-brand text-white'
                      : 'bg-surface-tertiary text-fg hover:bg-surface-hover'}
                  `}
                >
                  {category.name} ({category.articleCount})
                </Link>
              ))}
            </div>
            {selectedCategory && (
              <div className="mt-3 flex items-center gap-2">
                <Badge variant="secondary">{selectedCategory.name}</Badge>
                <Link
                  href={`/help/search?q=${encodeURIComponent(query)}`}
                  className="text-body-sm text-fg-muted hover:text-fg flex items-center gap-1"
                >
                  <X className="w-3 h-3" />
                  Clear filter
                </Link>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Results */}
      <section className="py-12">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          {filteredResults.length === 0 ? (
            <div className="text-center py-16">
              <Search className="w-16 h-16 text-fg-muted mx-auto mb-4 opacity-50" />
              <h2 className="text-heading-lg font-semibold text-fg mb-2">No results found</h2>
              <p className="text-body-md text-fg-muted mb-6">
                We couldn&apos;t find any articles matching &quot;{query}&quot;
                {categoryFilter && ` in ${selectedCategory?.name}`}.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <Link href="/help">
                  <Button variant="outline">Browse All Articles</Button>
                </Link>
                <Link href="/contact">
                  <Button>Contact Support</Button>
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredResults.map((result) => {
                const category = categories.find((cat) => cat.slug === result.article.categorySlug)
                return (
                  <Link key={result.article.slug} href={`/help/${result.article.slug}`}>
                    <Card className="hover:border-brand-primary transition-colors cursor-pointer">
                      <CardContent className="pt-6">
                        <div className="flex items-start gap-4">
                          <div className="w-10 h-10 rounded-lg bg-brand-primary-subtle flex items-center justify-center text-brand flex-shrink-0">
                            <Book className="w-5 h-5" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-2 flex-wrap">
                              {category && (
                                <Badge variant="secondary" className="text-body-xs">
                                  {category.name}
                                </Badge>
                              )}
                              <span className="text-body-xs text-fg-muted">
                                Relevance: {result.score}%
                              </span>
                            </div>
                            <h3 className="text-heading-md font-semibold text-fg mb-2">
                              {result.article.title}
                            </h3>
                            <p className="text-body-sm text-fg-muted line-clamp-2 mb-3">
                              {result.matchedText}
                            </p>
                            <div className="flex items-center gap-2 text-body-sm text-brand">
                              <span>Read article</span>
                              <ArrowRight className="w-4 h-4" />
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                )
              })}
            </div>
          )}
        </div>
      </section>

      {/* Related Categories */}
      {filteredResults.length > 0 && (
        <section className="py-16 bg-surface-secondary border-t border-border-light">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2 className="text-heading-lg font-semibold text-fg mb-6">Browse by Category</h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {categories.slice(0, 3).map((category) => (
                <Link key={category.slug} href={`/help/search?category=${category.slug}`}>
                  <Card className="h-full hover:border-brand-primary transition-colors cursor-pointer">
                    <CardContent className="pt-6">
                      <div className="w-10 h-10 rounded-lg bg-brand-primary-subtle flex items-center justify-center text-brand mb-4">
                        <Book className="w-5 h-5" />
                      </div>
                      <h3 className="font-semibold text-fg mb-2">{category.name}</h3>
                      <p className="text-body-sm text-fg-muted mb-3">{category.description}</p>
                      <p className="text-body-xs text-fg-muted">
                        {category.articleCount} {category.articleCount === 1 ? 'article' : 'articles'}
                      </p>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
