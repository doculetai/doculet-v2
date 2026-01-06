/**
 * Help Center Types
 *
 * Type definitions for help articles and categories.
 */

export interface HelpArticleFrontmatter {
  title: string
  excerpt: string
  category: string
  lastUpdated: string
  order?: number
}

export interface HelpArticle extends HelpArticleFrontmatter {
  slug: string
  content: string
  categorySlug: string
}

export interface HelpCategory {
  slug: string
  name: string
  description: string
  icon: string
  articleCount: number
}

export interface HelpSearchResult {
  article: HelpArticle
  matchedText: string
  score: number
}

// Category configuration
export const HELP_CATEGORIES: Record<string, Omit<HelpCategory, 'articleCount'>> = {
  'getting-started': {
    slug: 'getting-started',
    name: 'Getting Started',
    description: 'Learn the basics of using Doculet',
    icon: 'Book',
  },
  'verification': {
    slug: 'verification',
    name: 'Verification',
    description: 'Document and identity verification guides',
    icon: 'Shield',
  },
  'account-security': {
    slug: 'account-security',
    name: 'Account Security',
    description: 'Keep your account safe and secure',
    icon: 'Lock',
  },
  'payments': {
    slug: 'payments',
    name: 'Payments & Credits',
    description: 'Understanding billing and credits',
    icon: 'CreditCard',
  },
  'sponsorship': {
    slug: 'sponsorship',
    name: 'Sponsorship',
    description: 'How sponsorship works on Doculet',
    icon: 'Users',
  },
  'troubleshooting': {
    slug: 'troubleshooting',
    name: 'Troubleshooting',
    description: 'Common issues and solutions',
    icon: 'HelpCircle',
  },
}
