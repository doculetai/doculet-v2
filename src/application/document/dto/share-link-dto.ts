/**
 * Share Link DTOs
 *
 * Read models for share link API responses.
 */

/**
 * Full share link details
 */
export interface ShareLinkDTO {
  id: string
  documentId: string
  token: string
  name: string | null

  // Access settings
  expiresAt: string | null
  maxViews: number | null
  requiresEmail: boolean
  requiresPassword: boolean
  allowedDomains: string[]

  // Display settings
  showVerificationBadge: boolean
  showTrustScore: boolean
  showDocumentDetails: boolean

  // Usage stats
  viewCount: number
  lastAccessedAt: string | null

  // Status
  isActive: boolean
  isExpired: boolean
  revokedAt: string | null
  revokedBy: string | null

  // Timestamps
  createdAt: string
  createdBy: string
}

/**
 * Minimal share link for list views
 */
export interface ShareLinkSummaryDTO {
  id: string
  token: string
  name: string | null
  viewCount: number
  isActive: boolean
  expiresAt: string | null
  createdAt: string
}

/**
 * Share link access attempt result
 */
export interface ShareLinkAccessDTO {
  allowed: boolean
  reason?: string
  documentId?: string
  requiresEmail: boolean
  requiresPassword: boolean
}

/**
 * View record for share link access history
 */
export interface ShareLinkViewDTO {
  viewedAt: string
  viewerEmail: string | null
  viewerIp: string | null
  userAgent: string | null
}
