/**
 * Share Link Mapper
 *
 * Maps ShareLink entity to ShareLinkDTO.
 */

import { BaseMapper } from '@/application/shared/mappers'
import type { ShareLink } from '@/domain/document/entities/share-link'
import type { ShareLinkDTO, ShareLinkSummaryDTO } from '../dto'

/**
 * Maps ShareLink entity to full ShareLinkDTO
 */
export class ShareLinkMapper extends BaseMapper<ShareLink, ShareLinkDTO> {
  toDto(shareLink: ShareLink): ShareLinkDTO {
    const settings = shareLink.settings

    return {
      id: shareLink.id.value,
      documentId: shareLink.documentId,
      token: shareLink.token.value,
      name: shareLink.name,

      // Access settings
      expiresAt: this.toIsoString(settings.access.expiresAt),
      maxViews: settings.access.maxViews ?? null,
      requiresEmail: settings.access.requiresEmail,
      requiresPassword: settings.access.requiresPassword,
      allowedDomains: settings.access.allowedDomains,

      // Display settings
      showVerificationBadge: settings.display.showVerificationBadge,
      showTrustScore: settings.display.showTrustScore,
      showDocumentDetails: settings.display.showDocumentDetails,

      // Usage stats
      viewCount: shareLink.viewCount,
      lastAccessedAt: this.toIsoString(shareLink.lastAccessedAt),

      // Status
      isActive: shareLink.isActive,
      isExpired: shareLink.isExpired,
      revokedAt: this.toIsoString(shareLink.revokedAt),
      revokedBy: shareLink.revokedBy ?? null,

      // Timestamps
      createdAt: shareLink.createdAt.toISOString(),
      createdBy: shareLink.createdBy,
    }
  }
}

/**
 * Maps ShareLink entity to summary DTO for list views
 */
export class ShareLinkSummaryMapper extends BaseMapper<ShareLink, ShareLinkSummaryDTO> {
  toDto(shareLink: ShareLink): ShareLinkSummaryDTO {
    return {
      id: shareLink.id.value,
      token: shareLink.token.value,
      name: shareLink.name,
      viewCount: shareLink.viewCount,
      isActive: shareLink.isActive,
      expiresAt: this.toIsoString(shareLink.settings.access.expiresAt),
      createdAt: shareLink.createdAt.toISOString(),
    }
  }
}

/**
 * Singleton instances for convenience
 */
export const shareLinkMapper = new ShareLinkMapper()
export const shareLinkSummaryMapper = new ShareLinkSummaryMapper()
