/**
 * JSON-LD Structured Data Component
 *
 * Renders JSON-LD structured data for SEO.
 * Supports single schema or array of schemas.
 */

import type {
  OrganizationSchema,
  WebSiteSchema,
  ProductSchema,
  FAQPageSchema,
  BreadcrumbListSchema,
} from '@/lib/seo/schemas'

// ============================================================================
// TYPES
// ============================================================================

type Schema =
  | OrganizationSchema
  | WebSiteSchema
  | ProductSchema
  | FAQPageSchema
  | BreadcrumbListSchema

interface JsonLdProps {
  /**
   * Single schema or array of schemas to render
   */
  data: Schema | Schema[]
}

// ============================================================================
// COMPONENT
// ============================================================================

/**
 * Renders JSON-LD structured data in a script tag
 *
 * @example
 * // Single schema
 * <JsonLd data={generateOrganizationSchema()} />
 *
 * @example
 * // Multiple schemas
 * <JsonLd data={[
 *   generateOrganizationSchema(),
 *   generateWebSiteSchema(),
 * ]} />
 */
export function JsonLd({ data }: JsonLdProps) {
  // If array, render each schema separately for better parsing
  if (Array.isArray(data)) {
    return (
      <>
        {data.map((schema, index) => (
          <script
            key={index}
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify(schema, null, 0),
            }}
          />
        ))}
      </>
    )
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data, null, 0),
      }}
    />
  )
}

export default JsonLd
