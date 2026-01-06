/**
 * CDN Asset Storage
 *
 * Implementation for storing assets in CDN (Cloudflare R2, S3, etc.).
 * Falls back to FilesystemAssetStorage if CDN is not configured.
 */

import type { IAssetStorage } from './filesystem-asset-storage'
import { FilesystemAssetStorage } from './filesystem-asset-storage'

export interface CDNConfig {
  provider: 'r2' | 's3' | 'cloudflare'
  endpoint?: string
  bucket: string
  accessKeyId: string
  secretAccessKey: string
  region?: string
  publicUrl: string
}

/**
 * CDN implementation of asset storage
 * Currently falls back to filesystem - CDN integration can be added later
 */
export class CDNAssetStorage implements IAssetStorage {
  private readonly fallback: FilesystemAssetStorage
  private readonly config?: CDNConfig

  constructor(config?: CDNConfig) {
    this.config = config
    this.fallback = new FilesystemAssetStorage()
  }

  async uploadLogo(file: { buffer: Buffer; mimeType: string; originalName: string }): Promise<string> {
    // If CDN is not configured, use filesystem fallback
    if (!this.config) {
      return this.fallback.uploadLogo(file)
    }

    // TODO: Implement actual CDN upload
    // For now, fallback to filesystem
    return this.fallback.uploadLogo(file)
  }

  async uploadFavicon(file: { buffer: Buffer; mimeType: string }, faviconPath: string): Promise<string> {
    // If CDN is not configured, use filesystem fallback
    if (!this.config) {
      return this.fallback.uploadFavicon(file, faviconPath)
    }

    // TODO: Implement actual CDN upload
    // For now, fallback to filesystem
    return this.fallback.uploadFavicon(file, faviconPath)
  }

  getAssetUrl(assetPath: string): string {
    // If CDN is configured, return CDN URL
    if (this.config) {
      // Remove leading slash if present
      const cleanPath = assetPath.startsWith('/') ? assetPath.slice(1) : assetPath
      return `${this.config.publicUrl}/${cleanPath}`
    }

    // Otherwise, use filesystem URL
    return this.fallback.getAssetUrl(assetPath)
  }

  async deleteAsset(assetPath: string): Promise<void> {
    // If CDN is not configured, use filesystem fallback
    if (!this.config) {
      return this.fallback.deleteAsset(assetPath)
    }

    // TODO: Implement actual CDN deletion
    // For now, fallback to filesystem
    return this.fallback.deleteAsset(assetPath)
  }
}

