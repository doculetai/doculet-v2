/**
 * Help Center Page
 *
 * Public help center with:
 * - Search functionality
 * - Category sections
 * - Popular articles
 * - Contact support
 */

import type { Metadata } from 'next'
import Link from 'next/link'
import {
  Search,
  Book,
  Shield,
  Lock,
  CreditCard,
  Users,
  HelpCircle,
  ArrowRight,
} from 'lucide-react'
import { Button, Card, CardContent, CardHeader, Input } from '@/interface/components/ui'
import { getCategories, getPopularArticles, getArticlesByCategory } from '@/lib/help/help-utils'

export const metadata: Metadata = {
  title: 'Help Center',
  description: 'Get help with Doculet - FAQs, guides, and support resources',
  openGraph: {
    title: 'Help Center | Doculet',
    description: 'Get help with Doculet - FAQs, guides, and support resources',
  },
}

// ============================================================================
// Icon Map
// ============================================================================

const iconMap: Record<string, React.ElementType> = {
  Book,
  Shield,
  Lock,
  CreditCard,
  Users,
  HelpCircle,
}

// ============================================================================
// Help Center Page Component
// ============================================================================

export default function HelpPage() {
  const categories = getCategories()
  const popularArticles = getPopularArticles(4)

  // Get all articles for each category
  const categoriesWithArticles = categories.map((category) => ({
    ...category,
    articles: getArticlesByCategory(category.slug).slice(0, 3),
  }))

  return (
    <div className="min-h-screen bg-surface">
      {/* Hero Section */}
      <section className="border-b border-border-light bg-surface-secondary">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="max-w-3xl mx-auto text-center">
            <h1 className="text-heading-2xl font-semibold text-fg mb-4">How can we help?</h1>
            <p className="text-body-lg text-fg-muted mb-8">
              Search our help center or browse by category to find answers to your questions
            </p>
            <form action="/help/search" method="get" className="relative max-w-2xl mx-auto">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-fg-muted" />
              <Input
                type="search"
                name="q"
                placeholder="Search for help..."
                className="pl-12 pr-4 py-3 text-body-md"
              />
              <Button
                type="submit"
                className="absolute right-2 top-1/2 -translate-y-1/2"
                size="sm"
              >
                Search
              </Button>
            </form>
          </div>
        </div>
      </section>

      {/* Popular Articles */}
      {popularArticles.length > 0 && (
        <section className="py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-12">
              <h2 className="text-heading-xl font-semibold text-fg mb-4">Popular Articles</h2>
              <p className="text-body-md text-fg-muted">Most frequently viewed guides</p>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
              {popularArticles.map((article) => (
                <Link key={article.slug} href={`/help/${article.slug}`}>
                  <Card className="h-full hover:border-brand-primary transition-colors cursor-pointer">
                    <CardContent className="pt-6">
                      <div className="w-10 h-10 rounded-lg bg-brand-primary-subtle flex items-center justify-center text-brand mb-4">
                        <HelpCircle className="w-5 h-5" />
                      </div>
                      <h3 className="font-semibold text-fg mb-2 line-clamp-2">{article.title}</h3>
                      <p className="text-body-sm text-fg-muted line-clamp-2 mb-3">
                        {article.excerpt}
                      </p>
                      <div className="flex items-center gap-2 text-body-sm text-brand">
                        <span>Read article</span>
                        <ArrowRight className="w-4 h-4" />
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Categories */}
      <section className="py-16 bg-surface-secondary">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-12">
            <h2 className="text-heading-xl font-semibold text-fg mb-4">Browse by Category</h2>
            <p className="text-body-md text-fg-muted">Find help organized by topic</p>
          </div>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {categoriesWithArticles
              .filter((category) => category.articleCount > 0)
              .map((category) => {
                const Icon = iconMap[category.icon] || HelpCircle

                return (
                  <Card key={category.slug} className="hover:border-brand-primary transition-colors">
                    <CardHeader>
                      <div className="w-12 h-12 rounded-lg bg-brand-primary-subtle flex items-center justify-center text-brand mb-4">
                        <Icon className="w-6 h-6" />
                      </div>
                      <h3 className="text-heading-md font-semibold text-fg mb-2">
                        {category.name}
                      </h3>
                      <p className="text-body-sm text-fg-muted mb-4">{category.description}</p>
                      <p className="text-body-xs text-fg-muted">
                        {category.articleCount} {category.articleCount === 1 ? 'article' : 'articles'}
                      </p>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        {category.articles.map((article) => (
                          <Link
                            key={article.slug}
                            href={`/help/${article.slug}`}
                            className="block p-3 rounded-lg bg-surface-tertiary hover:bg-surface-hover transition-colors"
                          >
                            <h4 className="font-medium text-fg mb-1 line-clamp-1">
                              {article.title}
                            </h4>
                            <p className="text-body-xs text-fg-muted line-clamp-1">
                              {article.excerpt}
                            </p>
                          </Link>
                        ))}
                      </div>
                      {category.articleCount > 3 && (
                        <Link
                          href={`/help/search?category=${category.slug}`}
                          className="block mt-4 text-body-sm text-brand hover:underline"
                        >
                          View all {category.articleCount} articles
                        </Link>
                      )}
                    </CardContent>
                  </Card>
                )
              })}
          </div>
        </div>
      </section>

      {/* Quick Links */}
      <section className="py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <Card>
              <CardContent className="pt-6 text-center">
                <div className="w-12 h-12 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-blue-600 dark:text-blue-400 mx-auto mb-4">
                  <Book className="w-6 h-6" />
                </div>
                <h3 className="font-semibold text-fg mb-2">Getting Started Guide</h3>
                <p className="text-body-sm text-fg-muted mb-4">
                  New to Doculet? Start here for a complete overview.
                </p>
                <Link href="/help/how-to-create-account">
                  <Button variant="outline" size="sm">
                    Read Guide
                  </Button>
                </Link>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6 text-center">
                <div className="w-12 h-12 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center text-green-600 dark:text-green-400 mx-auto mb-4">
                  <Shield className="w-6 h-6" />
                </div>
                <h3 className="font-semibold text-fg mb-2">Security Best Practices</h3>
                <p className="text-body-sm text-fg-muted mb-4">
                  Keep your account safe with our security tips.
                </p>
                <Link href="/help/two-factor-authentication">
                  <Button variant="outline" size="sm">
                    Learn More
                  </Button>
                </Link>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6 text-center">
                <div className="w-12 h-12 rounded-lg bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center text-purple-600 dark:text-purple-400 mx-auto mb-4">
                  <HelpCircle className="w-6 h-6" />
                </div>
                <h3 className="font-semibold text-fg mb-2">FAQ</h3>
                <p className="text-body-sm text-fg-muted mb-4">
                  Find quick answers to common questions.
                </p>
                <Link href="/faq">
                  <Button variant="outline" size="sm">
                    View FAQ
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Contact Support */}
      <section className="py-16 bg-surface-secondary">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Card className="bg-brand-primary-subtle border-brand-primary/20">
            <CardContent className="pt-6 text-center">
              <h2 className="text-heading-xl font-semibold text-fg mb-4">Still need help?</h2>
              <p className="text-body-md text-fg-muted mb-6 max-w-2xl mx-auto">
                Can&apos;t find what you&apos;re looking for? Our support team is here to help you with any
                questions or issues.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <Link href="/contact">
                  <Button className="flex items-center gap-2">
                    Contact Support
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
                <a href="mailto:support@doculet.com">
                  <Button variant="outline">Email: support@doculet.com</Button>
                </a>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  )
}
