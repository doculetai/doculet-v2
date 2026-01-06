/**
 * Favicon Generator Service
 *
 * Generates favicon sizes from a source image.
 */

import sharp from 'sharp'
import path from 'path'

export interface IFaviconGenerator {
  generateSizes(
    file: { buffer: Buffer; mimeType: string },
    sizes: Array<{ width: number; height: number }>
  ): Promise<Array<{ width: number; height: number; path: string }>>
  generateAppleTouchIcon(file: { buffer: Buffer; mimeType: string }): Promise<string>
}

/**
 * Favicon generator using sharp
 */
export class FaviconGeneratorService implements IFaviconGenerator {
  private readonly outputDir: string

  constructor(outputDir: string = path.join(process.cwd(), 'public')) {
    this.outputDir = outputDir
  }

  async generateSizes(
    file: { buffer: Buffer; mimeType: string },
    sizes: Array<{ width: number; height: number }>
  ): Promise<Array<{ width: number; height: number; path: string }>> {
    const results: Array<{ width: number; height: number; path: string }> = []

    for (const size of sizes) {
      const fileName = `favicon-${size.width}x${size.height}.png`
      const filePath = path.join(this.outputDir, fileName)

      // Resize image
      await sharp(file.buffer)
        .resize(size.width, size.height, {
          fit: 'contain',
          background: { r: 255, g: 255, b: 255, alpha: 0 },
        })
        .png()
        .toFile(filePath)

      results.push({
        width: size.width,
        height: size.height,
        path: `/${fileName}`,
      })
    }

    return results
  }

  async generateAppleTouchIcon(file: { buffer: Buffer; mimeType: string }): Promise<string> {
    const fileName = 'apple-touch-icon.png'
    const filePath = path.join(this.outputDir, fileName)

    // Generate 180x180 apple touch icon
    await sharp(file.buffer)
      .resize(180, 180, {
        fit: 'contain',
        background: { r: 255, g: 255, b: 255, alpha: 0 },
      })
      .png()
      .toFile(filePath)

    return `/${fileName}`
  }
}

