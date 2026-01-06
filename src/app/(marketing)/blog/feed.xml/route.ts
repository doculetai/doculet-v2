/**
 * RSS Feed Route
 *
 * Generates an RSS feed for the blog with all posts.
 */

// @ts-expect-error - rss package doesn't have type definitions
import RSS from 'rss'
import { getAllPosts } from '@/lib/blog/blog-utils'

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://doculet.com'

export async function GET() {
  const posts = getAllPosts()

  const feed = new RSS({
    title: 'Doculet Blog',
    description: 'Latest news, updates, and insights from Doculet - the trusted document verification platform',
    site_url: SITE_URL,
    feed_url: `${SITE_URL}/blog/feed.xml`,
    language: 'en',
    pubDate: posts[0]?.publishedAt ? new Date(posts[0].publishedAt) : new Date(),
    copyright: `Copyright ${new Date().getFullYear()} Doculet. All rights reserved.`,
    image_url: `${SITE_URL}/logo.svg`,
    managingEditor: 'blog@doculet.com (Doculet Team)',
    webMaster: 'webmaster@doculet.com (Doculet Team)',
    categories: ['Document Verification', 'FinTech', 'EdTech', 'Security', 'Technology'],
    ttl: 60, // Time to live in minutes
  })

  posts.forEach((post) => {
    feed.item({
      title: post.title,
      description: post.excerpt,
      url: `${SITE_URL}/blog/${post.slug}`,
      guid: `${SITE_URL}/blog/${post.slug}`,
      categories: post.tags ?? [post.category],
      author: post.author,
      date: new Date(post.publishedAt),
    })
  })

  return new Response(feed.xml({ indent: true }), {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600',
    },
  })
}
