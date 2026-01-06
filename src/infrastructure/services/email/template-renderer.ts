/**
 * Email Template Renderer
 *
 * Safe {{variable}} interpolation for email templates.
 * Escapes HTML to prevent XSS in email content.
 */

/**
 * Escape HTML entities to prevent XSS
 */
function escapeHtml(text: string): string {
  const htmlEntities: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }
  return String(text).replace(/[&<>"']/g, (char) => htmlEntities[char] || char)
}

/**
 * Render a template string with data interpolation
 * Supports {{variable}} and {{variable|raw}} syntax
 *
 * @param template - Template string with {{variable}} placeholders
 * @param data - Data object with values to interpolate
 * @returns Rendered string with values substituted
 */
export function renderTemplate(
  template: string,
  data: Record<string, unknown>
): string {
  // Match {{variable}} or {{variable|raw}}
  return template.replace(/\{\{(\w+)(?:\|raw)?\}\}/g, (match, key) => {
    const value = data[key]
    const isRaw = match.includes('|raw')

    if (value === undefined || value === null) {
      return ''
    }

    const stringValue = String(value)

    // If |raw modifier is used, don't escape HTML
    if (isRaw) {
      return stringValue
    }

    return escapeHtml(stringValue)
  })
}

/**
 * Render a template with conditional sections
 * Supports {{#if variable}}...{{/if}} syntax
 *
 * @param template - Template string with conditional blocks
 * @param data - Data object for condition evaluation
 * @returns Rendered string with conditionals resolved
 */
export function renderConditionals(
  template: string,
  data: Record<string, unknown>
): string {
  // Match {{#if variable}}content{{/if}}
  return template.replace(
    /\{\{#if\s+(\w+)\}\}([\s\S]*?)\{\{\/if\}\}/g,
    (_, key, content) => {
      const value = data[key]
      // Truthy check: not null, undefined, false, 0, or empty string
      if (value !== undefined && value !== null && value !== false && value !== 0 && value !== '') {
        return content
      }
      return ''
    }
  )
}

/**
 * Full template rendering with both conditionals and interpolation
 */
export function render(
  template: string,
  data: Record<string, unknown>
): string {
  // First resolve conditionals, then interpolate variables
  const withConditionals = renderConditionals(template, data)
  return renderTemplate(withConditionals, data)
}

/**
 * Create a plain text version from HTML
 * Strips HTML tags and converts common elements to text equivalents
 */
export function htmlToPlainText(html: string): string {
  return html
    // Convert line breaks
    .replace(/<br\s*\/?>/gi, '\n')
    // Convert paragraphs to double newlines
    .replace(/<\/p>/gi, '\n\n')
    // Convert headers to emphasized text
    .replace(/<h[1-6][^>]*>([^<]*)<\/h[1-6]>/gi, '\n$1\n')
    // Convert links to text with URL
    .replace(/<a[^>]+href="([^"]*)"[^>]*>([^<]*)<\/a>/gi, '$2 ($1)')
    // Convert list items
    .replace(/<li[^>]*>/gi, '  - ')
    .replace(/<\/li>/gi, '\n')
    // Remove all other tags
    .replace(/<[^>]+>/g, '')
    // Decode HTML entities
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    // Clean up whitespace
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}
