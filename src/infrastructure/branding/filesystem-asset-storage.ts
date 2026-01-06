/**
 * Filesystem Asset Storage
 *
 * Fallback implementation for storing assets in the local filesystem (/public folder).
 * Used when CDN is not configured.
 */

import 'server-only'

import { promises as fs } from 'fs'
import path from 'path'

export interface IAssetStorage {
  uploadLogo(file: { buffer: Buffer; mimeType: string; originalName: string }): Promise<string>
  uploadFavicon(file: { buffer: Buffer; mimeType: string }, path: string): Promise<string>
  getAssetUrl(assetPath: string): string
  deleteAsset(assetPath: string): Promise<void>
}

/**
 * Filesystem implementation of asset storage
 */
export class FilesystemAssetStorage implements IAssetStorage {
  private readonly publicDir: string

  constructor(publicDir: string = path.join(process.cwd(), 'public')) {
    this.publicDir = publicDir
  }

  async uploadLogo(file: { buffer: Buffer; mimeType: string; originalName: string }): Promise<string> {
    const extension = this.getExtension(file.mimeType, file.originalName)
    const fileName = `logo${extension}`
    const filePath = path.join(this.publicDir, fileName)

    await fs.writeFile(filePath, file.buffer)

    return `/${fileName}`
  }

  async uploadFavicon(file: { buffer: Buffer; mimeType: string }, faviconPath: string): Promise<string> {
    const filePath = path.join(this.publicDir, faviconPath.replace(/^\//, ''))

    // Ensure directory exists
    const dir = path.dirname(filePath)
    await fs.mkdir(dir, { recursive: true })

    await fs.writeFile(filePath, file.buffer)

    return `/${faviconPath.replace(/^\//, '')}`
  }

  getAssetUrl(assetPath: string): string {
    // Return path relative to public folder
    return assetPath.startsWith('/') ? assetPath : `/${assetPath}`
  }

  async deleteAsset(assetPath: string): Promise<void> {
    const filePath = path.join(this.publicDir, assetPath.replace(/^\//, ''))
    try {
      await fs.unlink(filePath)
    } catch (error) {
      // Ignore if file doesn't exist
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        throw error
      }
    }
  }

  private getExtension(mimeType: string, originalName: string): string {
    const mimeToExt: Record<string, string> = {
      'image/png': '.png',
      'image/svg+xml': '.svg',
      'image/jpeg': '.jpg',
      'image/jpg': '.jpg',
    }

    if (mimeToExt[mimeType]) {
      return mimeToExt[mimeType]
    }

    // Fallback to original file extension
    const ext = path.extname(originalName)
    return ext || '.png'
  }
}

