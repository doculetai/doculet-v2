/**
 * JSON-LD Schema Generators
 *
 * Functions to generate structured data for SEO.
 * Follows schema.org specifications for rich search results.
 */

// ============================================================================
// TYPES
// ============================================================================

export interface OrganizationSchema {
  '@context': 'https://schema.org'
  '@type': 'Organization'
  name: string
  url: string
  logo: string
  description?: string
  sameAs?: string[]
  contactPoint?: ContactPointSchema[]
  address?: PostalAddressSchema
  foundingDate?: string
  numberOfEmployees?: string
}

export interface ContactPointSchema {
  '@type': 'ContactPoint'
  telephone?: string
  email?: string
  contactType: string
  areaServed?: string | string[]
  availableLanguage?: string | string[]
}

export interface PostalAddressSchema {
  '@type': 'PostalAddress'
  streetAddress?: string
  addressLocality: string
  addressRegion?: string
  postalCode?: string
  addressCountry: string
}

export interface WebSiteSchema {
  '@context': 'https://schema.org'
  '@type': 'WebSite'
  name: string
  url: string
  description?: string
  publisher?: {
    '@type': 'Organization'
    name: string
    logo?: string
  }
  potentialAction?: SearchActionSchema
}

export interface SearchActionSchema {
  '@type': 'SearchAction'
  target: {
    '@type': 'EntryPoint'
    urlTemplate: string
  }
  'query-input': string
}

export interface ProductSchema {
  '@context': 'https://schema.org'
  '@type': 'Product' | 'SoftwareApplication'
  name: string
  description: string
  image?: string
  brand?: {
    '@type': 'Brand'
    name: string
  }
  offers?: OfferSchema | OfferSchema[]
  aggregateRating?: AggregateRatingSchema
  applicationCategory?: string
  operatingSystem?: string
}

export interface OfferSchema {
  '@type': 'Offer'
  name?: string
  description?: string
  price: string | number
  priceCurrency: string
  priceValidUntil?: string
  availability?: string
  url?: string
  seller?: {
    '@type': 'Organization'
    name: string
  }
}

export interface AggregateRatingSchema {
  '@type': 'AggregateRating'
  ratingValue: number
  bestRating?: number
  worstRating?: number
  ratingCount: number
  reviewCount?: number
}

export interface FAQPageSchema {
  '@context': 'https://schema.org'
  '@type': 'FAQPage'
  mainEntity: FAQItemSchema[]
}

export interface FAQItemSchema {
  '@type': 'Question'
  name: string
  acceptedAnswer: {
    '@type': 'Answer'
    text: string
  }
}

export interface BreadcrumbListSchema {
  '@context': 'https://schema.org'
  '@type': 'BreadcrumbList'
  itemListElement: BreadcrumbItemSchema[]
}

export interface BreadcrumbItemSchema {
  '@type': 'ListItem'
  position: number
  name: string
  item?: string
}

// ============================================================================
// CONSTANTS
// ============================================================================

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://doculet.com'
const SITE_NAME = 'Doculet'
const LOGO_URL = `${SITE_URL}/logo.svg`

// ============================================================================
// SCHEMA GENERATORS
// ============================================================================

/**
 * Generate Organization schema
 */
export function generateOrganizationSchema(
  options: {
    includeContactPoint?: boolean
    includeAddress?: boolean
  } = {}
): OrganizationSchema {
  const schema: OrganizationSchema = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SITE_NAME,
    url: SITE_URL,
    logo: LOGO_URL,
    description:
      'Secure identity verification, document authentication, and sponsorship management for students, sponsors, and universities across Nigeria.',
    sameAs: [
      'https://twitter.com/doculet',
      'https://linkedin.com/company/doculet',
      'https://facebook.com/doculet',
    ],
  }

  if (options.includeContactPoint) {
    schema.contactPoint = [
      {
        '@type': 'ContactPoint',
        email: 'support@doculet.com',
        contactType: 'customer service',
        areaServed: 'NG',
        availableLanguage: 'English',
      },
      {
        '@type': 'ContactPoint',
        email: 'sales@doculet.com',
        contactType: 'sales',
        areaServed: 'NG',
        availableLanguage: 'English',
      },
    ]
  }

  if (options.includeAddress) {
    schema.address = {
      '@type': 'PostalAddress',
      addressLocality: 'Lagos',
      addressRegion: 'Lagos State',
      addressCountry: 'NG',
    }
  }

  return schema
}

/**
 * Generate WebSite schema
 */
export function generateWebSiteSchema(
  options: {
    includeSearch?: boolean
  } = {}
): WebSiteSchema {
  const schema: WebSiteSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    url: SITE_URL,
    description:
      'Secure document verification and credential management platform for Nigeria.',
    publisher: {
      '@type': 'Organization',
      name: SITE_NAME,
      logo: LOGO_URL,
    },
  }

  if (options.includeSearch) {
    schema.potentialAction = {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${SITE_URL}/search?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    }
  }

  return schema
}

/**
 * Generate Product schema for SaaS offering
 */
export function generateProductSchema(
  plan?: 'basic' | 'premium'
): ProductSchema {
  const baseProduct: ProductSchema = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'Doculet Document Verification Platform',
    description:
      'AI-powered document verification, identity authentication, and sponsorship management platform.',
    image: LOGO_URL,
    brand: {
      '@type': 'Brand',
      name: SITE_NAME,
    },
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web Browser',
  }

  if (plan === 'basic') {
    baseProduct.offers = {
      '@type': 'Offer',
      name: 'Basic Plan',
      description: 'Essential verification for individuals and small teams',
      price: '15000',
      priceCurrency: 'NGN',
      availability: 'https://schema.org/InStock',
      url: `${SITE_URL}/pricing`,
      seller: {
        '@type': 'Organization',
        name: SITE_NAME,
      },
    }
  } else if (plan === 'premium') {
    baseProduct.offers = {
      '@type': 'Offer',
      name: 'Premium Plan',
      description: 'Advanced features for organizations and institutions',
      price: '50000',
      priceCurrency: 'NGN',
      availability: 'https://schema.org/InStock',
      url: `${SITE_URL}/pricing`,
      seller: {
        '@type': 'Organization',
        name: SITE_NAME,
      },
    }
  } else {
    // Both plans
    baseProduct.offers = [
      {
        '@type': 'Offer',
        name: 'Basic Plan',
        description: 'Essential verification for individuals and small teams',
        price: '15000',
        priceCurrency: 'NGN',
        availability: 'https://schema.org/InStock',
        url: `${SITE_URL}/pricing`,
        seller: {
          '@type': 'Organization',
          name: SITE_NAME,
        },
      },
      {
        '@type': 'Offer',
        name: 'Premium Plan',
        description: 'Advanced features for organizations and institutions',
        price: '50000',
        priceCurrency: 'NGN',
        availability: 'https://schema.org/InStock',
        url: `${SITE_URL}/pricing`,
        seller: {
          '@type': 'Organization',
          name: SITE_NAME,
        },
      },
    ]
  }

  return baseProduct
}

/**
 * Generate FAQ schema from questions and answers
 */
export function generateFAQSchema(
  faqs: Array<{ question: string; answer: string }>
): FAQPageSchema {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  }
}

/**
 * Generate BreadcrumbList schema
 */
export function generateBreadcrumbSchema(
  items: Array<{ name: string; url?: string }>
): BreadcrumbListSchema {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      ...(item.url && { item: `${SITE_URL}${item.url}` }),
    })),
  }
}

/**
 * Generate combined schemas for a page
 */
export function generatePageSchemas(
  schemas: Array<
    | OrganizationSchema
    | WebSiteSchema
    | ProductSchema
    | FAQPageSchema
    | BreadcrumbListSchema
  >
): string {
  return JSON.stringify(schemas)
}
