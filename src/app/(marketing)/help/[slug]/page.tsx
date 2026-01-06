/**
 * Help Article Page
 *
 * Individual help article page with:
 * - Full article content rendered from MDX
 * - Related articles
 * - Category navigation
 * - Search functionality
 */

import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Book, ArrowRight } from 'lucide-react'
import { Button, Card, CardContent, CardHeader, Badge } from '@/interface/components/ui'
import { MDXRemote } from 'next-mdx-remote/rsc'
import { getArticleBySlug, getRelatedArticles, getAllArticleSlugs, getCategoryBySlug } from '@/lib/help/help-utils'
import { mdxComponents } from '@/lib/blog/mdx-components'

// ============================================================================
// Generate Static Params
// ============================================================================

export async function generateStaticParams() {
  const slugs = getAllArticleSlugs()
  return slugs.map((slug) => ({ slug }))
}

// ============================================================================
// Generate Metadata
// ============================================================================

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const article = getArticleBySlug(slug)

  if (!article) {
    return {
      title: 'Article Not Found',
    }
  }

  return {
    title: `${article.title} | Help Center`,
    description: article.excerpt,
    openGraph: {
      title: article.title,
      description: article.excerpt,
      type: 'article',
    },
  }
}

// ============================================================================
// Help Article Page Component
// ============================================================================

export default async function HelpArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const article = getArticleBySlug(slug)

  if (!article) {
    notFound()
  }

  const relatedArticles = getRelatedArticles(slug, 3)
  const category = getCategoryBySlug(article.category)

  return (
    <div className="min-h-screen bg-surface">
      {/* Header */}
      <section className="border-b border-border-light bg-surface-secondary">
        <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
          <Link href="/help">
            <Button variant="outline" size="sm" className="flex items-center gap-2 mb-6">
              <ArrowLeft className="w-4 h-4" />
              Back to Help Center
            </Button>
          </Link>
          <div className="flex items-center gap-3 mb-4 flex-wrap">
            {category && (
              <Badge variant="secondary" className="flex items-center gap-2">
                <Book className="w-3 h-3" />
                {category.name}
              </Badge>
            )}
          </div>
          <h1 className="text-heading-2xl font-semibold text-fg mb-4">{article.title}</h1>
          {article.excerpt && (
            <p className="text-body-lg text-fg-muted mb-6">{article.excerpt}</p>
          )}
        </div>
      </section>

      {/* Content */}
      <article className="py-12">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          {/* MDX Content */}
          <div className="prose prose-lg max-w-none">
            <MDXRemote source={article.content} components={mdxComponents} />
          </div>

          {/* Was this helpful? */}
          <div className="mt-12 pt-8 border-t border-border-light">
            <h3 className="text-heading-sm font-semibold text-fg mb-4">Was this article helpful?</h3>
            <div className="flex items-center gap-3">
              <Button variant="outline" size="sm">
                Yes, it helped
              </Button>
              <Button variant="outline" size="sm">
                No, I need more help
              </Button>
            </div>
          </div>
        </div>
      </article>

      {/* Related Articles */}
      {relatedArticles.length > 0 && (
        <section className="py-16 bg-surface-secondary border-t border-border-light">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2 className="text-heading-lg font-semibold text-fg mb-8">Related Articles</h2>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {relatedArticles.map((relatedArticle) => (
                <Link key={relatedArticle.slug} href={`/help/${relatedArticle.slug}`}>
                  <Card className="h-full hover:border-brand-primary transition-colors cursor-pointer">
                    <CardHeader>
                      <div className="flex items-center gap-3 mb-3">
                        {getCategoryBySlug(relatedArticle.category) && (
                          <Badge variant="secondary" className="text-body-xs">
                            {getCategoryBySlug(relatedArticle.category)?.name}
                          </Badge>
                        )}
                      </div>
                      <h3 className="text-heading-md font-semibold text-fg mb-2">
                        {relatedArticle.title}
                      </h3>
                      <p className="text-body-sm text-fg-muted line-clamp-2">
                        {relatedArticle.excerpt}
                      </p>
                    </CardHeader>
                    <CardContent>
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

      {/* Contact Support */}
      <section className="py-16 border-t border-border-light">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Card className="bg-brand-primary-subtle border-brand-primary/20">
            <CardContent className="pt-6 text-center">
              <h2 className="text-heading-xl font-semibold text-fg mb-4">Still need help?</h2>
              <p className="text-body-md text-fg-muted mb-6 max-w-2xl mx-auto">
                Can&apos;t find what you&apos;re looking for? Our support team is here to help.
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
