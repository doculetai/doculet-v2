/**
 * Blog Index Page
 *
 * Blog listing page with:
 * - Featured post
 * - Recent posts grid
 * - Category filtering
 * - Search functionality
 * - RSS feed link
 */

import type { Metadata } from 'next'
import Link from 'next/link'
import { Calendar, Clock, ArrowRight, Rss, Search, Tag } from 'lucide-react'
import { Button, Card, CardContent, CardHeader, Badge, Input } from '@/interface/components/ui'
import { getAllPosts, getAllCategories, getFeaturedPosts } from '@/lib/blog/blog-utils'
import { formatDistanceToNow, parseISO, format } from 'date-fns'

export const metadata: Metadata = {
  title: 'Blog',
  description: 'Latest news, updates, and insights from Doculet',
  openGraph: {
    title: 'Blog | Doculet',
    description: 'Latest news, updates, and insights from Doculet',
  },
}

// ============================================================================
// Blog Index Page Component
// ============================================================================

export default function BlogPage() {
  const allPosts = getAllPosts()
  const featuredPosts = getFeaturedPosts()
  const categories = getAllCategories()

  const featuredPost = featuredPosts[0] ?? allPosts[0]

  // Guard against empty posts array
  if (!featuredPost) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-heading-xl font-semibold text-fg mb-4">No Blog Posts Yet</h1>
          <p className="text-fg-muted mb-6">Check back soon for updates and insights.</p>
          <Link href="/">
            <Button>Return Home</Button>
          </Link>
        </div>
      </div>
    )
  }

  const recentPosts = allPosts.filter((post) => post.slug !== featuredPost.slug).slice(0, 6)

  return (
    <div className="min-h-screen bg-surface">
      {/* Hero Section */}
      <section className="border-b border-border-light bg-surface-secondary">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="flex flex-col items-center justify-between gap-8 md:flex-row">
            <div>
              <h1 className="text-heading-2xl font-semibold text-fg mb-4">Blog</h1>
              <p className="text-body-lg text-fg-muted max-w-2xl">
                Latest news, updates, and insights from the Doculet team
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Link href="/blog/feed.xml">
                <Button variant="outline" className="flex items-center gap-2">
                  <Rss className="w-4 h-4" />
                  RSS Feed
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Search and Categories */}
      <section className="border-b border-border-light">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            {/* Search */}
            <div className="relative max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-fg-muted" />
              <Input
                type="search"
                placeholder="Search articles..."
                className="pl-10"
              />
            </div>

            {/* Categories */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-body-sm text-fg-muted mr-2">Categories:</span>
              <Badge variant="secondary" className="cursor-pointer hover:bg-surface-hover">
                All ({allPosts.length})
              </Badge>
              {categories.map((category) => (
                <Badge
                  key={category.slug}
                  variant="secondary"
                  className="cursor-pointer hover:bg-surface-hover"
                >
                  {category.name} ({category.count})
                </Badge>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Featured Post */}
      <section className="border-b border-border-light bg-surface-secondary">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="mb-6">
            <h2 className="text-heading-lg font-semibold text-fg mb-2">Featured Post</h2>
            <p className="text-body-sm text-fg-muted">Our latest and most important updates</p>
          </div>
          <Link href={`/blog/${featuredPost.slug}`}>
            <Card className="hover:border-brand-primary transition-colors cursor-pointer">
              <CardContent className="pt-6">
                <div className="flex flex-col gap-6 md:flex-row">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-3">
                      <Badge variant="secondary">{featuredPost.category}</Badge>
                      <span className="text-body-xs text-fg-muted">
                        {formatDistanceToNow(parseISO(featuredPost.publishedAt), { addSuffix: true })}
                      </span>
                    </div>
                    <h3 className="text-heading-xl font-semibold text-fg mb-3">
                      {featuredPost.title}
                    </h3>
                    <p className="text-body-md text-fg-muted mb-4">{featuredPost.excerpt}</p>
                    <div className="flex items-center gap-4 text-body-sm text-fg-muted">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-4 h-4" />
                        {format(parseISO(featuredPost.publishedAt), 'MMMM d, yyyy')}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-4 h-4" />
                        {featuredPost.readingTime}
                      </span>
                      <span>By {featuredPost.author}</span>
                    </div>
                    {featuredPost.tags && featuredPost.tags.length > 0 && (
                      <div className="flex items-center gap-2 mt-4">
                        <Tag className="w-4 h-4 text-fg-muted" />
                        <div className="flex gap-2">
                          {featuredPost.tags.slice(0, 3).map((tag) => (
                            <span key={tag} className="text-body-xs text-fg-muted">
                              #{tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
        </div>
      </section>

      {/* Recent Posts */}
      <section className="py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <h2 className="text-heading-lg font-semibold text-fg mb-2">Recent Posts</h2>
            <p className="text-body-sm text-fg-muted">Explore our latest articles and updates</p>
          </div>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {recentPosts.map((post) => (
              <Link key={post.slug} href={`/blog/${post.slug}`}>
                <Card className="h-full hover:border-brand-primary transition-colors cursor-pointer">
                  <CardHeader>
                    <div className="flex items-center gap-3 mb-3">
                      <Badge variant="secondary" className="text-body-xs">
                        {post.category}
                      </Badge>
                      <span className="text-body-xs text-fg-muted">
                        {formatDistanceToNow(parseISO(post.publishedAt), { addSuffix: true })}
                      </span>
                    </div>
                    <h3 className="text-heading-md font-semibold text-fg mb-2">{post.title}</h3>
                    <p className="text-body-sm text-fg-muted line-clamp-3">{post.excerpt}</p>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4 text-body-xs text-fg-muted">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {post.readingTime}
                        </span>
                        <span>By {post.author}</span>
                      </div>
                      <ArrowRight className="w-4 h-4 text-brand" />
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>

          {/* Load More */}
          {allPosts.length > 7 && (
            <div className="mt-12 text-center">
              <Button variant="outline">Load More Posts</Button>
            </div>
          )}
        </div>
      </section>

      {/* Newsletter CTA */}
      <section className="py-16 bg-surface-secondary border-t border-border-light">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Card className="bg-brand-primary-subtle border-brand-primary/20">
            <CardContent className="pt-6 text-center">
              <h2 className="text-heading-xl font-semibold text-fg mb-4">
                Stay Updated
              </h2>
              <p className="text-body-md text-fg-muted mb-6 max-w-2xl mx-auto">
                Subscribe to our newsletter for the latest updates, tips, and insights delivered to your inbox.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4 max-w-md mx-auto">
                <Input
                  type="email"
                  placeholder="Enter your email"
                  className="flex-1"
                />
                <Button className="w-full sm:w-auto">Subscribe</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  )
}
