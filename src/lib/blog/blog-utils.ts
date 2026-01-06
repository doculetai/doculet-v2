/**
 * Blog Utilities
 *
 * Utility functions for reading and processing blog posts from MDX files.
 */

import fs from 'fs'
import path from 'path'
import matter from 'gray-matter'
import readingTime from 'reading-time'
import type { BlogPost, BlogPostFrontmatter, BlogCategory } from './types'

const BLOG_CONTENT_PATH = path.join(process.cwd(), 'content', 'blog')

/**
 * Get all blog posts sorted by date (newest first)
 */
export function getAllPosts(): BlogPost[] {
  if (!fs.existsSync(BLOG_CONTENT_PATH)) {
    return []
  }

  const files = fs.readdirSync(BLOG_CONTENT_PATH)
  const mdxFiles = files.filter((file) => file.endsWith('.mdx'))

  const posts = mdxFiles.map((filename) => {
    const slug = filename.replace('.mdx', '')
    return getPostBySlug(slug)
  }).filter((post): post is BlogPost => post !== null)

  // Sort by date (newest first)
  return posts.sort((a, b) => {
    return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
  })
}

/**
 * Get a single post by its slug
 */
export function getPostBySlug(slug: string): BlogPost | null {
  try {
    const filePath = path.join(BLOG_CONTENT_PATH, `${slug}.mdx`)

    if (!fs.existsSync(filePath)) {
      return null
    }

    const fileContents = fs.readFileSync(filePath, 'utf8')
    const { data, content } = matter(fileContents)
    const frontmatter = data as BlogPostFrontmatter

    // Calculate reading time
    const stats = readingTime(content)

    return {
      slug,
      title: frontmatter.title,
      excerpt: frontmatter.excerpt,
      author: frontmatter.author,
      publishedAt: frontmatter.publishedAt,
      category: frontmatter.category,
      featured: frontmatter.featured ?? false,
      tags: frontmatter.tags ?? [],
      coverImage: frontmatter.coverImage,
      content,
      readingTime: stats.text,
    }
  } catch {
    return null
  }
}

/**
 * Get all posts in a specific category
 */
export function getPostsByCategory(category: string): BlogPost[] {
  const allPosts = getAllPosts()
  return allPosts.filter(
    (post) => post.category.toLowerCase() === category.toLowerCase()
  )
}

/**
 * Get featured posts
 */
export function getFeaturedPosts(): BlogPost[] {
  const allPosts = getAllPosts()
  return allPosts.filter((post) => post.featured)
}

/**
 * Get all unique categories with post counts
 */
export function getAllCategories(): BlogCategory[] {
  const allPosts = getAllPosts()
  const categoryMap = new Map<string, number>()

  allPosts.forEach((post) => {
    const count = categoryMap.get(post.category) ?? 0
    categoryMap.set(post.category, count + 1)
  })

  return Array.from(categoryMap.entries()).map(([name, count]) => ({
    name,
    slug: name.toLowerCase().replace(/\s+/g, '-'),
    count,
  }))
}

/**
 * Get all unique tags from all posts
 */
export function getAllTags(): string[] {
  const allPosts = getAllPosts()
  const tagSet = new Set<string>()

  allPosts.forEach((post) => {
    post.tags?.forEach((tag) => tagSet.add(tag))
  })

  return Array.from(tagSet).sort()
}

/**
 * Get related posts based on category and tags
 */
export function getRelatedPosts(currentSlug: string, limit = 3): BlogPost[] {
  const currentPost = getPostBySlug(currentSlug)
  if (!currentPost) return []

  const allPosts = getAllPosts()

  // Score posts based on shared category and tags
  const scoredPosts = allPosts
    .filter((post) => post.slug !== currentSlug)
    .map((post) => {
      let score = 0

      // Same category = 2 points
      if (post.category === currentPost.category) {
        score += 2
      }

      // Shared tags = 1 point each
      const currentTags = new Set(currentPost.tags ?? [])
      post.tags?.forEach((tag) => {
        if (currentTags.has(tag)) {
          score += 1
        }
      })

      return { post, score }
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ post }) => post)

  // If not enough related posts, fill with recent posts
  if (scoredPosts.length < limit) {
    const slugsToExclude = new Set([
      currentSlug,
      ...scoredPosts.map((p) => p.slug),
    ])
    const additionalPosts = allPosts
      .filter((post) => !slugsToExclude.has(post.slug))
      .slice(0, limit - scoredPosts.length)

    return [...scoredPosts, ...additionalPosts]
  }

  return scoredPosts
}

/**
 * Search posts by query (searches title, excerpt, and content)
 */
export function searchPosts(query: string): BlogPost[] {
  if (!query.trim()) return []

  const allPosts = getAllPosts()
  const searchTerms = query.toLowerCase().split(/\s+/)

  return allPosts.filter((post) => {
    const searchableText = [
      post.title,
      post.excerpt,
      post.content,
      post.category,
      ...(post.tags ?? []),
    ]
      .join(' ')
      .toLowerCase()

    return searchTerms.every((term) => searchableText.includes(term))
  })
}

/**
 * Get all post slugs (for generateStaticParams)
 */
export function getAllPostSlugs(): string[] {
  if (!fs.existsSync(BLOG_CONTENT_PATH)) {
    return []
  }

  const files = fs.readdirSync(BLOG_CONTENT_PATH)
  return files
    .filter((file) => file.endsWith('.mdx'))
    .map((file) => file.replace('.mdx', ''))
}
