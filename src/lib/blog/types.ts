/**
 * Blog Types
 *
 * Type definitions for blog posts and related entities.
 */

export interface BlogPostFrontmatter {
  title: string
  excerpt: string
  author: string
  publishedAt: string
  category: string
  featured?: boolean
  tags?: string[]
  coverImage?: string
}

export interface BlogPost extends BlogPostFrontmatter {
  slug: string
  content: string
  readingTime: string
}

export interface BlogCategory {
  name: string
  slug: string
  count: number
}

export interface BlogAuthor {
  name: string
  avatar?: string
  bio?: string
}
