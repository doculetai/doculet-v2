/**
 * Help Center Utilities
 *
 * Utility functions for reading and processing help articles from MDX files.
 */

import fs from 'fs'
import path from 'path'
import matter from 'gray-matter'
import type { HelpArticle, HelpArticleFrontmatter, HelpCategory, HelpSearchResult } from './types'
import { HELP_CATEGORIES } from './types'

const HELP_CONTENT_PATH = path.join(process.cwd(), 'content', 'help')

/**
 * Get all help articles
 */
export function getAllArticles(): HelpArticle[] {
  if (!fs.existsSync(HELP_CONTENT_PATH)) {
    return []
  }

  const articles: HelpArticle[] = []

  // Read all category directories
  const categoryDirs = fs.readdirSync(HELP_CONTENT_PATH)

  categoryDirs.forEach((categorySlug) => {
    const categoryPath = path.join(HELP_CONTENT_PATH, categorySlug)

    // Skip if not a directory
    if (!fs.statSync(categoryPath).isDirectory()) {
      return
    }

    // Read all MDX files in category
    const files = fs.readdirSync(categoryPath)
    const mdxFiles = files.filter((file) => file.endsWith('.mdx'))

    mdxFiles.forEach((filename) => {
      const slug = filename.replace('.mdx', '')
      const article = getArticleBySlug(slug, categorySlug)
      if (article) {
        articles.push(article)
      }
    })
  })

  // Sort by order (if specified) then by title
  return articles.sort((a, b) => {
    const orderA = a.order ?? 999
    const orderB = b.order ?? 999
    if (orderA !== orderB) {
      return orderA - orderB
    }
    return a.title.localeCompare(b.title)
  })
}

/**
 * Get a single article by its slug
 */
export function getArticleBySlug(slug: string, categorySlug?: string): HelpArticle | null {
  if (!fs.existsSync(HELP_CONTENT_PATH)) {
    return null
  }

  // If categorySlug is provided, look directly in that directory
  if (categorySlug) {
    const filePath = path.join(HELP_CONTENT_PATH, categorySlug, `${slug}.mdx`)
    return readArticleFile(filePath, slug, categorySlug)
  }

  // Otherwise, search through all category directories
  const categoryDirs = fs.readdirSync(HELP_CONTENT_PATH)

  for (const catSlug of categoryDirs) {
    const categoryPath = path.join(HELP_CONTENT_PATH, catSlug)

    if (!fs.statSync(categoryPath).isDirectory()) {
      continue
    }

    const filePath = path.join(categoryPath, `${slug}.mdx`)
    const article = readArticleFile(filePath, slug, catSlug)
    if (article) {
      return article
    }
  }

  return null
}

/**
 * Read and parse an article file
 */
function readArticleFile(filePath: string, slug: string, categorySlug: string): HelpArticle | null {
  try {
    if (!fs.existsSync(filePath)) {
      return null
    }

    const fileContents = fs.readFileSync(filePath, 'utf8')
    const { data, content } = matter(fileContents)
    const frontmatter = data as HelpArticleFrontmatter

    return {
      slug,
      categorySlug,
      title: frontmatter.title,
      excerpt: frontmatter.excerpt,
      category: frontmatter.category,
      lastUpdated: frontmatter.lastUpdated,
      order: frontmatter.order,
      content,
    }
  } catch {
    return null
  }
}

/**
 * Get all articles in a specific category
 */
export function getArticlesByCategory(categorySlug: string): HelpArticle[] {
  const allArticles = getAllArticles()
  return allArticles.filter((article) => article.categorySlug === categorySlug)
}

/**
 * Search articles by query (searches title, excerpt, and content)
 */
export function searchArticles(query: string): HelpSearchResult[] {
  if (!query.trim()) return []

  const allArticles = getAllArticles()
  const searchTerms = query.toLowerCase().split(/\s+/)

  const results: HelpSearchResult[] = []

  allArticles.forEach((article) => {
    const titleLower = article.title.toLowerCase()
    const excerptLower = article.excerpt.toLowerCase()
    const contentLower = article.content.toLowerCase()

    let score = 0
    let matchedText = ''

    // Check title matches (highest weight)
    searchTerms.forEach((term) => {
      if (titleLower.includes(term)) {
        score += 10
        matchedText = article.title
      }
    })

    // Check excerpt matches
    searchTerms.forEach((term) => {
      if (excerptLower.includes(term)) {
        score += 5
        if (!matchedText) {
          matchedText = article.excerpt
        }
      }
    })

    // Check content matches
    searchTerms.forEach((term) => {
      if (contentLower.includes(term)) {
        score += 1

        // Extract surrounding context for match
        if (!matchedText) {
          const index = contentLower.indexOf(term)
          const start = Math.max(0, index - 50)
          const end = Math.min(article.content.length, index + term.length + 50)
          matchedText = '...' + article.content.slice(start, end).trim() + '...'
        }
      }
    })

    if (score > 0) {
      results.push({
        article,
        matchedText: matchedText || article.excerpt,
        score,
      })
    }
  })

  // Sort by score (highest first)
  return results.sort((a, b) => b.score - a.score)
}

/**
 * Get all categories with article counts
 */
export function getCategories(): HelpCategory[] {
  const allArticles = getAllArticles()

  // Count articles per category
  const categoryCounts = new Map<string, number>()
  allArticles.forEach((article) => {
    const count = categoryCounts.get(article.categorySlug) ?? 0
    categoryCounts.set(article.categorySlug, count + 1)
  })

  // Build category list
  return Object.entries(HELP_CATEGORIES).map(([slug, category]) => ({
    ...category,
    articleCount: categoryCounts.get(slug) ?? 0,
  }))
}

/**
 * Get popular/featured articles
 */
export function getPopularArticles(limit = 4): HelpArticle[] {
  const allArticles = getAllArticles()

  // For now, return articles with lowest order numbers (most important)
  return allArticles
    .sort((a, b) => (a.order ?? 999) - (b.order ?? 999))
    .slice(0, limit)
}

/**
 * Get related articles based on category
 */
export function getRelatedArticles(currentSlug: string, limit = 3): HelpArticle[] {
  const currentArticle = getArticleBySlug(currentSlug)
  if (!currentArticle) return []

  const categoryArticles = getArticlesByCategory(currentArticle.categorySlug)
  return categoryArticles
    .filter((article) => article.slug !== currentSlug)
    .slice(0, limit)
}

/**
 * Get all article slugs (for generateStaticParams)
 */
export function getAllArticleSlugs(): string[] {
  const allArticles = getAllArticles()
  return allArticles.map((article) => article.slug)
}

/**
 * Get category by slug
 */
export function getCategoryBySlug(slug: string): HelpCategory | null {
  const category = HELP_CATEGORIES[slug]
  if (!category) return null

  const allArticles = getAllArticles()
  const articleCount = allArticles.filter((article) => article.categorySlug === slug).length

  return {
    ...category,
    articleCount,
  }
}
