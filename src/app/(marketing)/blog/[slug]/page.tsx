/**
 * Blog Post Page
 *
 * Individual blog post page with:
 * - Full post content rendered from MDX
 * - Author information
 * - Related posts
 * - Share functionality
 * - Reading time
 */

import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { Calendar, Clock, ArrowLeft, Twitter, Linkedin, Facebook, Tag, Copy } from 'lucide-react'
import { Button, Badge, Card, CardContent, CardHeader } from '@/interface/components/ui'
import { formatDistanceToNow, parseISO, format } from 'date-fns'
import { MDXRemote } from 'next-mdx-remote/rsc'
import { getPostBySlug, getRelatedPosts, getAllPostSlugs } from '@/lib/blog/blog-utils'
import { mdxComponents } from '@/lib/blog/mdx-components'

// ============================================================================
// Generate Static Params
// ============================================================================

export async function generateStaticParams() {
  const slugs = getAllPostSlugs()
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
  const post = getPostBySlug(slug)

  if (!post) {
    return {
      title: 'Post Not Found',
    }
  }

  return {
    title: post.title,
    description: post.excerpt,
    openGraph: {
      title: post.title,
      description: post.excerpt,
      type: 'article',
      publishedTime: post.publishedAt,
      authors: [post.author],
      tags: post.tags,
    },
    twitter: {
      card: 'summary_large_image',
      title: post.title,
      description: post.excerpt,
    },
  }
}

// ============================================================================
// Share Button Component
// ============================================================================

function ShareButton({
  href,
  icon: Icon,
  label,
}: {
  href: string
  icon: React.ElementType
  label: string
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center gap-2 px-4 py-2 rounded-lg bg-surface-tertiary hover:bg-surface-hover transition-colors text-body-sm text-fg"
      aria-label={`Share on ${label}`}
    >
      <Icon className="w-4 h-4" />
      {label}
    </a>
  )
}

// ============================================================================
// Blog Post Page Component
// ============================================================================

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const post = getPostBySlug(slug)

  if (!post) {
    notFound()
  }

  const relatedPosts = getRelatedPosts(slug, 3)

  // Generate share URLs
  const shareUrl = `https://doculet.com/blog/${post.slug}`
  const shareText = encodeURIComponent(post.title)
  const encodedUrl = encodeURIComponent(shareUrl)

  return (
    <div className="min-h-screen bg-surface">
      {/* Header */}
      <section className="border-b border-border-light bg-surface-secondary">
        <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
          <Link href="/blog">
            <Button variant="outline" size="sm" className="flex items-center gap-2 mb-6">
              <ArrowLeft className="w-4 h-4" />
              Back to Blog
            </Button>
          </Link>
          <div className="flex items-center gap-3 mb-4 flex-wrap">
            <Badge variant="secondary">{post.category}</Badge>
            <span className="text-body-sm text-fg-muted">
              {formatDistanceToNow(parseISO(post.publishedAt), { addSuffix: true })}
            </span>
          </div>
          <h1 className="text-heading-2xl font-semibold text-fg mb-4">{post.title}</h1>
          <p className="text-body-lg text-fg-muted mb-6">{post.excerpt}</p>
          <div className="flex items-center gap-6 text-body-sm text-fg-muted flex-wrap">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              {format(parseISO(post.publishedAt), 'MMMM d, yyyy')}
            </div>
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4" />
              {post.readingTime}
            </div>
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-brand-primary-subtle flex items-center justify-center">
                <span className="text-brand text-xs font-semibold">
                  {post.author.charAt(0).toUpperCase()}
                </span>
              </div>
              <span>By {post.author}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Content */}
      <article className="py-12">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          {/* MDX Content */}
          <div className="prose prose-lg max-w-none">
            <MDXRemote source={post.content} components={mdxComponents} />
          </div>

          {/* Tags */}
          {post.tags && post.tags.length > 0 && (
            <div className="mt-8 pt-8 border-t border-border-light">
              <div className="flex items-center gap-2 flex-wrap">
                <Tag className="w-4 h-4 text-fg-muted" />
                {post.tags.map((tag) => (
                  <Badge key={tag} variant="secondary">
                    #{tag}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* Share */}
          <div className="mt-8 pt-8 border-t border-border-light">
            <h3 className="text-heading-sm font-semibold text-fg mb-4">Share this post</h3>
            <div className="flex items-center gap-3 flex-wrap">
              <ShareButton
                href={`https://twitter.com/intent/tweet?text=${shareText}&url=${encodedUrl}`}
                icon={Twitter}
                label="Twitter"
              />
              <ShareButton
                href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`}
                icon={Linkedin}
                label="LinkedIn"
              />
              <ShareButton
                href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
                icon={Facebook}
                label="Facebook"
              />
              <button
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-surface-tertiary hover:bg-surface-hover transition-colors text-body-sm text-fg"
                onClick={() => {
                  navigator.clipboard.writeText(shareUrl)
                }}
                aria-label="Copy link"
              >
                <Copy className="w-4 h-4" />
                Copy Link
              </button>
            </div>
          </div>

          {/* Author */}
          <div className="mt-12 pt-8 border-t border-border-light">
            <h3 className="text-heading-sm font-semibold text-fg mb-4">About the author</h3>
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-full bg-brand-primary-subtle flex items-center justify-center flex-shrink-0">
                <span className="text-brand font-semibold">
                  {post.author.charAt(0).toUpperCase()}
                </span>
              </div>
              <div>
                <h4 className="font-semibold text-fg mb-1">{post.author}</h4>
                <p className="text-body-sm text-fg-muted">
                  Contributing author at Doculet, sharing insights on document verification, security, and technology.
                </p>
              </div>
            </div>
          </div>
        </div>
      </article>

      {/* Related Posts */}
      {relatedPosts.length > 0 && (
        <section className="py-16 bg-surface-secondary border-t border-border-light">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2 className="text-heading-lg font-semibold text-fg mb-8">Related Posts</h2>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {relatedPosts.map((relatedPost) => (
                <Link key={relatedPost.slug} href={`/blog/${relatedPost.slug}`}>
                  <Card className="h-full hover:border-brand-primary transition-colors cursor-pointer">
                    <CardHeader>
                      <div className="flex items-center gap-3 mb-3">
                        <Badge variant="secondary" className="text-body-xs">
                          {relatedPost.category}
                        </Badge>
                      </div>
                      <h3 className="text-heading-md font-semibold text-fg mb-2">
                        {relatedPost.title}
                      </h3>
                      <p className="text-body-sm text-fg-muted line-clamp-2">
                        {relatedPost.excerpt}
                      </p>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center gap-4 text-body-xs text-fg-muted">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {relatedPost.readingTime}
                        </span>
                      </div>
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
