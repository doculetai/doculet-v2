/**
 * Document Sharing Policy
 *
 * Evaluates sharing permissions and restrictions for documents.
 * Determines if a document can be shared based on document status,
 * requester role, and access requirements.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'
import type { DocumentType, UserRole } from '@/domain/shared/types'

/**
 * Document verification status for sharing evaluation
 */
export type DocumentVerificationStatus = 'pending' | 'verified' | 'rejected' | 'expired'

/**
 * Requested access level
 */
export type AccessLevel = 'view' | 'download' | 'full'

/**
 * Document metadata for sharing evaluation
 */
export interface DocumentInfo {
  /** Document ID */
  documentId: string
  /** Document type */
  documentType: DocumentType
  /** Verification status */
  verificationStatus: DocumentVerificationStatus
  /** Document owner's user ID */
  ownerId: string
  /** Is document already shared */
  isShared: boolean
  /** Creation date */
  createdAt: Date
  /** Expiration date if any */
  expiresAt?: Date
  /** Contains sensitive PII */
  containsSensitivePii: boolean
  /** Document value (for high-value restrictions) */
  documentValue?: number
  /** Trust score of the verification */
  trustScore?: number
}

/**
 * Input context for sharing evaluation
 */
export interface DocumentSharingContext {
  /** Document information */
  document: DocumentInfo
  /** Requested access level */
  requestedAccess: AccessLevel
  /** Role of the person requesting access */
  requesterRole: UserRole
  /** User ID of the requester (if known) */
  requesterId?: string
  /** Is requester the document owner */
  isOwner: boolean
  /** Current date for evaluation */
  currentDate?: Date
  /** Sharing limits used this month */
  monthlyShareCount: number
  /** Maximum monthly shares allowed */
  monthlyShareLimit: number
  /** Whether requester has verified identity */
  requesterHasVerifiedIdentity: boolean
  /** Email domain of the requester (for institutional access) */
  requesterEmailDomain?: string
  /** Whether document has been flagged */
  documentIsFlagged: boolean
}

/**
 * Sharing criterion evaluation
 */
export interface SharingCriterion {
  name: string
  passed: boolean
  required: boolean
  description: string
  actualValue?: string | number | boolean
  requiredValue?: string | number | boolean
}

/**
 * Restriction on sharing
 */
export interface SharingRestriction {
  type: 'status' | 'role' | 'limit' | 'access' | 'security' | 'expiry'
  description: string
  resolution?: string
  severity: 'warning' | 'blocking'
}

/**
 * Result of sharing evaluation
 */
export interface DocumentSharingResult {
  /** Whether sharing is allowed */
  canShare: boolean
  /** Restrictions that may apply */
  restrictions: SharingRestriction[]
  /** Detailed criteria evaluation */
  criteria: SharingCriterion[]
  /** Recommended expiry date for share link */
  recommendedExpiryDate?: Date
  /** Maximum allowed expiry date */
  maxExpiryDate?: Date
  /** Human-readable reason */
  reason: string
  /** Allowed access levels */
  allowedAccessLevels: AccessLevel[]
  /** Warnings to display */
  warnings: string[]
}

/**
 * Configuration thresholds
 */
const SHARING_CONFIG = {
  /** Maximum share expiry in days by access level */
  maxExpiryDays: {
    view: 90,
    download: 30,
    full: 14,
  } as Record<AccessLevel, number>,

  /** Recommended share expiry in days */
  recommendedExpiryDays: 30,

  /** Document types that cannot be shared */
  restrictedTypes: ['identity_document'] as DocumentType[],

  /** High value threshold for extra restrictions */
  highValueThreshold: 10000000, // 10M NGN

  /** Trust score minimum for sharing */
  minTrustScoreForSharing: 60,

  /** Roles that can access full documents */
  fullAccessRoles: ['university', 'admin'] as UserRole[],

  /** Roles that require verified identity for access */
  identityRequiredRoles: ['sponsor'] as UserRole[],
} as const

/**
 * Policy for determining document sharing permissions
 */
export class DocumentSharingPolicy {
  /**
   * Evaluate sharing permissions for a document
   */
  static evaluate(context: DocumentSharingContext): Result<DocumentSharingResult, ValidationError> {
    const currentDate = context.currentDate ?? new Date()
    const criteria: SharingCriterion[] = []
    const restrictions: SharingRestriction[] = []
    const warnings: string[] = []

    // Criterion 1: Owner Check (owners can always share their own documents)
    if (context.isOwner) {
      criteria.push({
        name: 'Document Ownership',
        passed: true,
        required: false,
        description: 'Requester owns this document',
        actualValue: true,
        requiredValue: true,
      })
    }

    // Criterion 2: Document Status
    const isVerified = context.document.verificationStatus === 'verified'
    criteria.push({
      name: 'Document Verified',
      passed: isVerified,
      required: true,
      description: 'Document must be verified to share',
      actualValue: context.document.verificationStatus,
      requiredValue: 'verified',
    })
    if (!isVerified) {
      restrictions.push({
        type: 'status',
        description: `Document is ${context.document.verificationStatus}`,
        resolution: context.document.verificationStatus === 'pending'
          ? 'Wait for verification to complete'
          : 'Submit a new document for verification',
        severity: 'blocking',
      })
    }

    // Criterion 3: Document Not Expired
    const isExpired = context.document.expiresAt
      ? currentDate > context.document.expiresAt
      : false
    criteria.push({
      name: 'Document Not Expired',
      passed: !isExpired,
      required: true,
      description: 'Document must not be expired',
      actualValue: isExpired,
      requiredValue: false,
    })
    if (isExpired) {
      restrictions.push({
        type: 'expiry',
        description: 'Document has expired',
        resolution: 'Upload a new document',
        severity: 'blocking',
      })
    }

    // Criterion 4: Document Not Flagged
    criteria.push({
      name: 'Document Not Flagged',
      passed: !context.documentIsFlagged,
      required: true,
      description: 'Document must not be flagged for review',
      actualValue: context.documentIsFlagged,
      requiredValue: false,
    })
    if (context.documentIsFlagged) {
      restrictions.push({
        type: 'security',
        description: 'Document has been flagged for review',
        resolution: 'Contact support for assistance',
        severity: 'blocking',
      })
    }

    // Criterion 5: Document Type Restrictions
    const isRestrictedType = SHARING_CONFIG.restrictedTypes.includes(context.document.documentType)
    criteria.push({
      name: 'Document Type Allowed',
      passed: !isRestrictedType,
      required: true,
      description: 'Document type must be shareable',
      actualValue: context.document.documentType,
      requiredValue: 'shareable type',
    })
    if (isRestrictedType) {
      restrictions.push({
        type: 'security',
        description: `${context.document.documentType} documents cannot be shared for security reasons`,
        severity: 'blocking',
      })
    }

    // Criterion 6: Monthly Share Limit
    const withinShareLimit = context.monthlyShareCount < context.monthlyShareLimit
    criteria.push({
      name: 'Within Share Limit',
      passed: withinShareLimit,
      required: true,
      description: 'Must not exceed monthly share limit',
      actualValue: context.monthlyShareCount,
      requiredValue: context.monthlyShareLimit,
    })
    if (!withinShareLimit) {
      restrictions.push({
        type: 'limit',
        description: `Monthly share limit reached (${context.monthlyShareCount}/${context.monthlyShareLimit})`,
        resolution: 'Upgrade your plan for more shares or wait until next month',
        severity: 'blocking',
      })
    }

    // Criterion 7: Trust Score (if available)
    if (context.document.trustScore !== undefined) {
      const hasAdequateTrust = context.document.trustScore >= SHARING_CONFIG.minTrustScoreForSharing
      criteria.push({
        name: 'Adequate Trust Score',
        passed: hasAdequateTrust,
        required: false, // Warning only
        description: 'Document should have adequate trust score',
        actualValue: context.document.trustScore,
        requiredValue: SHARING_CONFIG.minTrustScoreForSharing,
      })
      if (!hasAdequateTrust) {
        warnings.push(`Low trust score (${context.document.trustScore}%) may affect recipient's confidence`)
      }
    }

    // Criterion 8: High Value Document Restrictions
    if (context.document.documentValue &&
        context.document.documentValue > SHARING_CONFIG.highValueThreshold) {
      const isPrivilegedRole = SHARING_CONFIG.fullAccessRoles.includes(context.requesterRole)
      criteria.push({
        name: 'High Value Access',
        passed: context.isOwner || isPrivilegedRole,
        required: false,
        description: 'High-value documents have restricted access',
        actualValue: context.requesterRole,
        requiredValue: 'owner or privileged role',
      })
      if (!context.isOwner && !isPrivilegedRole) {
        restrictions.push({
          type: 'security',
          description: 'High-value document - additional verification required',
          resolution: 'Request access through formal verification process',
          severity: 'warning',
        })
      }
    }

    // Criterion 9: Identity Verification for Certain Roles
    const requiresIdentity = SHARING_CONFIG.identityRequiredRoles.includes(context.requesterRole)
    if (requiresIdentity && !context.isOwner) {
      criteria.push({
        name: 'Requester Identity Verified',
        passed: context.requesterHasVerifiedIdentity,
        required: true,
        description: `${context.requesterRole} role requires verified identity`,
        actualValue: context.requesterHasVerifiedIdentity,
        requiredValue: true,
      })
      if (!context.requesterHasVerifiedIdentity) {
        restrictions.push({
          type: 'access',
          description: 'Requester must have verified identity',
          resolution: 'Complete identity verification first',
          severity: 'blocking',
        })
      }
    }

    // Determine allowed access levels
    const allowedAccessLevels = this.determineAllowedAccessLevels(context)

    // Check if requested access is allowed
    const accessAllowed = allowedAccessLevels.includes(context.requestedAccess)
    criteria.push({
      name: 'Access Level Allowed',
      passed: accessAllowed,
      required: true,
      description: 'Requested access level must be permitted',
      actualValue: context.requestedAccess,
      requiredValue: allowedAccessLevels.join(' or '),
    })
    if (!accessAllowed && allowedAccessLevels.length > 0) {
      restrictions.push({
        type: 'access',
        description: `${context.requestedAccess} access not available for ${context.requesterRole} role`,
        resolution: `Request ${allowedAccessLevels[0]} access instead`,
        severity: 'blocking',
      })
    }

    // Calculate expiry dates
    const maxExpiryDate = this.calculateMaxExpiryDate(context.requestedAccess, currentDate)
    const recommendedExpiryDate = this.calculateRecommendedExpiryDate(currentDate)

    // Calculate overall result
    const blockingRestrictions = restrictions.filter(r => r.severity === 'blocking')
    const canShare = blockingRestrictions.length === 0 && accessAllowed

    const reason = this.generateReason(canShare, restrictions, context)

    return Result.ok({
      canShare,
      restrictions,
      criteria,
      recommendedExpiryDate,
      maxExpiryDate,
      reason,
      allowedAccessLevels,
      warnings,
    })
  }

  /**
   * Determine allowed access levels based on context
   */
  private static determineAllowedAccessLevels(context: DocumentSharingContext): AccessLevel[] {
    const levels: AccessLevel[] = []

    // Owners can grant any access
    if (context.isOwner) {
      return ['view', 'download', 'full']
    }

    // Always allow view access for verified documents
    if (context.document.verificationStatus === 'verified') {
      levels.push('view')
    }

    // Download access for certain roles
    if (['university', 'sponsor', 'admin'].includes(context.requesterRole)) {
      levels.push('download')
    }

    // Full access for privileged roles
    if (SHARING_CONFIG.fullAccessRoles.includes(context.requesterRole)) {
      levels.push('full')
    }

    return levels
  }

  /**
   * Calculate maximum expiry date
   */
  private static calculateMaxExpiryDate(accessLevel: AccessLevel, currentDate: Date): Date {
    const maxDays = SHARING_CONFIG.maxExpiryDays[accessLevel]
    const maxDate = new Date(currentDate)
    maxDate.setDate(maxDate.getDate() + maxDays)
    return maxDate
  }

  /**
   * Calculate recommended expiry date
   */
  private static calculateRecommendedExpiryDate(currentDate: Date): Date {
    const recommendedDate = new Date(currentDate)
    recommendedDate.setDate(recommendedDate.getDate() + SHARING_CONFIG.recommendedExpiryDays)
    return recommendedDate
  }

  /**
   * Generate human-readable reason
   */
  private static generateReason(
    canShare: boolean,
    restrictions: SharingRestriction[],
    context: DocumentSharingContext
  ): string {
    if (canShare) {
      if (context.isOwner) {
        return 'You can share this document.'
      }
      return `Document can be shared with ${context.requestedAccess} access.`
    }

    const blockingRestrictions = restrictions.filter(r => r.severity === 'blocking')
    if (blockingRestrictions.length === 1) {
      return blockingRestrictions[0]?.description ?? 'Sharing not allowed.'
    }

    if (blockingRestrictions.length > 1) {
      return `Sharing not allowed: ${blockingRestrictions.length} requirements not met.`
    }

    return 'Sharing not allowed.'
  }

  /**
   * Check if a document type can be shared
   */
  static canShareDocumentType(documentType: DocumentType): {
    canShare: boolean
    reason: string
  } {
    const isRestricted = SHARING_CONFIG.restrictedTypes.includes(documentType)
    return {
      canShare: !isRestricted,
      reason: isRestricted
        ? `${documentType} documents are restricted for security`
        : `${documentType} documents can be shared`,
    }
  }

  /**
   * Get maximum expiry days for access level
   */
  static getMaxExpiryDays(accessLevel: AccessLevel): number {
    return SHARING_CONFIG.maxExpiryDays[accessLevel]
  }

  /**
   * Get sharing configuration
   */
  static getConfig(): typeof SHARING_CONFIG {
    return { ...SHARING_CONFIG }
  }
}
