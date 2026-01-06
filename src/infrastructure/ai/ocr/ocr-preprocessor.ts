/**
 * OCR Image Preprocessor
 *
 * Handles image preprocessing to improve OCR accuracy using Sharp
 */

import sharp, { Sharp, Metadata } from 'sharp';
import { OCRError, OCRErrorCode, OCRPreprocessingOptions, OCRQualityAssessment } from './types';

/**
 * Default preprocessing options
 */
const DEFAULT_PREPROCESSING_OPTIONS: Required<OCRPreprocessingOptions> = {
  enhanceContrast: true,
  contrastLevel: 50,
  deskew: false, // Deskew is complex, disable by default
  removeNoise: true,
  noiseReductionLevel: 30,
  binarize: false,
  binarizeThreshold: 128,
  sharpen: true,
  targetDpi: 300,
  normalizeSize: true,
  maxDimension: 4096,
};

/**
 * Preprocessing pipeline step
 */
interface PreprocessingStep {
  name: string;
  enabled: boolean;
  apply: (image: Sharp, metadata: Metadata) => Promise<Sharp>;
}

/**
 * OCR Image Preprocessor
 *
 * Provides image manipulation methods to improve OCR accuracy
 */
export class OCRPreprocessor {
  private options: Required<OCRPreprocessingOptions>;

  constructor(options?: OCRPreprocessingOptions) {
    this.options = { ...DEFAULT_PREPROCESSING_OPTIONS, ...options };
  }

  /**
   * Main preprocessing entry point
   * Applies configured preprocessing pipeline to improve OCR results
   */
  async preprocessForOCR(imageBuffer: Buffer, options?: OCRPreprocessingOptions): Promise<Buffer> {
    const mergedOptions = { ...this.options, ...options };

    try {
      let image = sharp(imageBuffer);
      const metadata = await image.metadata();

      if (!metadata.width || !metadata.height) {
        throw new OCRError(OCRErrorCode.PREPROCESSING_FAILED, 'Could not read image dimensions');
      }

      // Build preprocessing pipeline
      const pipeline = this.buildPipeline(mergedOptions);

      // Apply each step in order
      for (const step of pipeline) {
        if (step.enabled) {
          image = await step.apply(image, metadata);
        }
      }

      // Output as PNG for best quality (lossless)
      return await image.png({ compressionLevel: 6 }).toBuffer();
    } catch (error) {
      if (error instanceof OCRError) {
        throw error;
      }
      throw new OCRError(OCRErrorCode.PREPROCESSING_FAILED, 'Image preprocessing failed', {
        cause: error instanceof Error ? error : undefined,
        context: { options: mergedOptions },
      });
    }
  }

  /**
   * Build the preprocessing pipeline based on options
   */
  private buildPipeline(options: Required<OCRPreprocessingOptions>): PreprocessingStep[] {
    return [
      {
        name: 'normalizeSize',
        enabled: options.normalizeSize,
        apply: async (image, metadata) => this.normalizeSize(image, metadata, options.maxDimension),
      },
      {
        name: 'removeNoise',
        enabled: options.removeNoise,
        apply: async (image) => this.removeNoise(image, options.noiseReductionLevel),
      },
      {
        name: 'enhanceContrast',
        enabled: options.enhanceContrast,
        apply: async (image) => this.enhanceContrast(image, options.contrastLevel),
      },
      {
        name: 'sharpen',
        enabled: options.sharpen,
        apply: async (image) => this.sharpen(image),
      },
      {
        name: 'binarize',
        enabled: options.binarize,
        apply: async (image) => this.binarize(image, options.binarizeThreshold),
      },
    ];
  }

  /**
   * Enhance image contrast
   * Improves text visibility against background
   */
  async enhanceContrast(image: Sharp, level: number = 50): Promise<Sharp> {
    // Normalize level to -1 to 1 range (0 = no change, 1 = max contrast)
    const normalizedLevel = Math.max(0, Math.min(100, level)) / 100;

    // Apply linear contrast adjustment
    // Higher values increase the difference between light and dark
    const factor = 1 + normalizedLevel;

    return image.linear(factor, -(128 * (factor - 1)));
  }

  /**
   * Deskew image (correct rotation)
   * Note: This is a simplified implementation. Full deskew would require
   * detecting text line angles which is complex.
   */
  async deskew(image: Sharp, angle?: number): Promise<Sharp> {
    if (angle !== undefined) {
      // If angle is provided, rotate by that amount
      return image.rotate(angle, { background: { r: 255, g: 255, b: 255, alpha: 1 } });
    }

    // Without Tesseract's OSD or another detection method,
    // we can only do basic EXIF-based rotation
    return image.rotate(); // Auto-rotate based on EXIF
  }

  /**
   * Remove noise from image
   * Uses median filter for noise reduction
   */
  async removeNoise(image: Sharp, level: number = 30): Promise<Sharp> {
    // Median filter size based on noise level
    // Level 0-33: 3x3, 34-66: 5x5, 67-100: use blur
    const normalizedLevel = Math.max(0, Math.min(100, level));

    if (normalizedLevel > 66) {
      // For high noise, use slight blur followed by sharpen
      return image.blur(0.5);
    } else {
      // For lower noise, use median filter
      const size = normalizedLevel > 33 ? 5 : 3;
      return image.median(size);
    }
  }

  /**
   * Convert image to black and white (binarize)
   * Useful for documents with clear text
   */
  async binarize(image: Sharp, threshold: number = 128): Promise<Sharp> {
    // Convert to grayscale first
    const grayscale = image.grayscale();

    // Apply threshold
    // Values below threshold become black, above become white
    return grayscale.threshold(threshold);
  }

  /**
   * Sharpen image to improve text edges
   */
  async sharpen(image: Sharp): Promise<Sharp> {
    // Use unsharp mask for controlled sharpening
    // sigma: 1.0 for moderate sharpening
    // m1/m2: control the amount of sharpening
    return image.sharpen({
      sigma: 1.0,
      m1: 1.0, // Flat areas
      m2: 0.5, // Jagged areas (lower to avoid artifacts)
    });
  }

  /**
   * Normalize image size while maintaining aspect ratio
   */
  private async normalizeSize(
    image: Sharp,
    metadata: Metadata,
    maxDimension: number
  ): Promise<Sharp> {
    const { width, height } = metadata;

    if (!width || !height) {
      return image;
    }

    // Only resize if larger than max dimension
    if (width <= maxDimension && height <= maxDimension) {
      return image;
    }

    // Calculate new dimensions maintaining aspect ratio
    const aspectRatio = width / height;
    let newWidth: number;
    let newHeight: number;

    if (width > height) {
      newWidth = maxDimension;
      newHeight = Math.round(maxDimension / aspectRatio);
    } else {
      newHeight = maxDimension;
      newWidth = Math.round(maxDimension * aspectRatio);
    }

    return image.resize(newWidth, newHeight, {
      fit: 'inside',
      withoutEnlargement: true,
      kernel: 'lanczos3', // High quality downscaling
    });
  }

  /**
   * Assess image quality for OCR
   */
  async assessQuality(imageBuffer: Buffer): Promise<OCRQualityAssessment> {
    try {
      const image = sharp(imageBuffer);
      const metadata = await image.metadata();
      const stats = await image.stats();

      const issues: OCRQualityAssessment['issues'] = [];

      // Calculate blur level using Laplacian variance approximation
      // Higher variance = sharper image
      const blurLevel = await this.estimateBlurLevel(imageBuffer);

      if (blurLevel > 50) {
        issues.push({
          type: 'blur',
          severity: blurLevel > 75 ? 'high' : 'medium',
          description: `Image appears blurry (blur level: ${blurLevel})`,
        });
      }

      // Calculate contrast score from channel statistics
      const contrastScore = this.calculateContrastScore(stats.channels);

      if (contrastScore < 30) {
        issues.push({
          type: 'low_contrast',
          severity: contrastScore < 15 ? 'high' : 'medium',
          description: `Low contrast detected (score: ${contrastScore})`,
        });
      }

      // Estimate noise level
      const noiseLevel = await this.estimateNoiseLevel(imageBuffer);

      if (noiseLevel > 40) {
        issues.push({
          type: 'noise',
          severity: noiseLevel > 60 ? 'high' : 'medium',
          description: `High noise level detected (${noiseLevel})`,
        });
      }

      // Check image size
      if (metadata.width && metadata.height) {
        if (metadata.width < 100 || metadata.height < 100) {
          issues.push({
            type: 'partial_text',
            severity: 'high',
            description: 'Image is very small, may not contain readable text',
          });
        }
      }

      // Calculate overall quality score
      const overallScore = this.calculateOverallQuality(blurLevel, contrastScore, noiseLevel);

      if (overallScore < 50) {
        issues.push({
          type: 'low_confidence',
          severity: overallScore < 30 ? 'high' : 'medium',
          description: `Overall image quality is low (${overallScore}/100)`,
        });
      }

      return {
        overallScore,
        blurLevel,
        orientationCorrected: false, // Would need OSD to determine
        detectedOrientation: 0,
        contrastScore,
        noiseLevel,
        issues,
      };
    } catch (_error) {
      // Return default assessment on error
      return {
        overallScore: 50,
        blurLevel: 50,
        orientationCorrected: false,
        detectedOrientation: 0,
        contrastScore: 50,
        noiseLevel: 50,
        issues: [
          {
            type: 'low_confidence',
            severity: 'low',
            description: 'Could not fully assess image quality',
          },
        ],
      };
    }
  }

  /**
   * Estimate blur level using variance of Laplacian
   * Returns 0-100 (0 = sharp, 100 = very blurry)
   */
  private async estimateBlurLevel(imageBuffer: Buffer): Promise<number> {
    try {
      // Convert to grayscale and apply Laplacian-like filter
      const image = sharp(imageBuffer);

      // Convolve with Laplacian kernel approximation
      // Note: Sharp doesn't have direct Laplacian, so we use a workaround
      const laplacianKernel = {
        width: 3,
        height: 3,
        kernel: [0, 1, 0, 1, -4, 1, 0, 1, 0],
      };

      const processed = await image
        .grayscale()
        .convolve(laplacianKernel)
        .raw()
        .toBuffer({ resolveWithObject: true });

      // Calculate variance of the result
      const data = processed.data;
      let sum = 0;
      let sumSq = 0;

      for (let i = 0; i < data.length; i++) {
        const val = data[i] ?? 0;
        sum += val;
        sumSq += val * val;
      }

      const mean = sum / data.length;
      const variance = sumSq / data.length - mean * mean;

      // Map variance to blur level (inverse relationship)
      // Higher variance = sharper, lower variance = blurrier
      // Typical sharp image: variance > 500
      // Typical blurry image: variance < 100
      const blurLevel = Math.max(0, Math.min(100, 100 - (variance / 5)));

      return Math.round(blurLevel);
    } catch {
      return 50; // Default to medium on error
    }
  }

  /**
   * Calculate contrast score from channel statistics
   */
  private calculateContrastScore(
    channels: Array<{ min: number; max: number; mean: number; stdev: number }>
  ): number {
    if (channels.length === 0) return 50;

    // Use standard deviation as a measure of contrast
    // Higher std dev = more contrast
    const avgStdDev = channels.reduce((sum, ch) => sum + ch.stdev, 0) / channels.length;

    // Map to 0-100 scale
    // Typical good contrast: stdev > 50
    // Low contrast: stdev < 20
    const contrastScore = Math.min(100, (avgStdDev / 50) * 100);

    return Math.round(contrastScore);
  }

  /**
   * Estimate noise level using high-frequency content
   */
  private async estimateNoiseLevel(imageBuffer: Buffer): Promise<number> {
    try {
      const image = sharp(imageBuffer);

      // Apply high-pass filter to extract noise
      const highPassKernel = {
        width: 3,
        height: 3,
        kernel: [-1, -1, -1, -1, 8, -1, -1, -1, -1],
      };

      const processed = await image
        .grayscale()
        .convolve(highPassKernel)
        .raw()
        .toBuffer({ resolveWithObject: true });

      // Calculate mean of high-frequency content
      const data = processed.data;
      let sum = 0;

      for (let i = 0; i < data.length; i++) {
        sum += Math.abs((data[i] ?? 0) - 128);
      }

      const meanHighFreq = sum / data.length;

      // Map to noise level
      // Higher high-frequency content could indicate noise
      // But also edges, so this is approximate
      const noiseLevel = Math.min(100, (meanHighFreq / 30) * 100);

      return Math.round(noiseLevel);
    } catch {
      return 30; // Default to low-medium on error
    }
  }

  /**
   * Calculate overall quality score
   */
  private calculateOverallQuality(
    blurLevel: number,
    contrastScore: number,
    noiseLevel: number
  ): number {
    // Weighted combination
    // Sharpness is most important for OCR
    const sharpnessWeight = 0.4;
    const contrastWeight = 0.35;
    const noiseWeight = 0.25;

    const sharpnessScore = 100 - blurLevel;
    const cleanlinessScore = 100 - noiseLevel;

    const overall =
      sharpnessScore * sharpnessWeight +
      contrastScore * contrastWeight +
      cleanlinessScore * noiseWeight;

    return Math.round(overall);
  }

  /**
   * Convert image to grayscale
   */
  async toGrayscale(imageBuffer: Buffer): Promise<Buffer> {
    return sharp(imageBuffer).grayscale().png().toBuffer();
  }

  /**
   * Get image metadata
   */
  async getMetadata(imageBuffer: Buffer): Promise<Metadata> {
    return sharp(imageBuffer).metadata();
  }

  /**
   * Validate image is suitable for OCR
   */
  async validateImage(imageBuffer: Buffer): Promise<void> {
    const metadata = await sharp(imageBuffer).metadata();

    // Check format
    const supportedFormats = ['jpeg', 'png', 'webp', 'tiff', 'gif'];
    if (!metadata.format || !supportedFormats.includes(metadata.format)) {
      throw new OCRError(
        OCRErrorCode.UNSUPPORTED_FORMAT,
        `Image format ${metadata.format || 'unknown'} is not supported. Use JPEG, PNG, or WebP.`
      );
    }

    // Check size
    if (!metadata.width || !metadata.height) {
      throw new OCRError(OCRErrorCode.PREPROCESSING_FAILED, 'Could not determine image dimensions');
    }

    if (metadata.width < 10 || metadata.height < 10) {
      throw new OCRError(OCRErrorCode.IMAGE_TOO_SMALL, 'Image is too small for OCR processing');
    }

    // Check for extremely large images
    const maxPixels = 100_000_000; // 100 megapixels
    if (metadata.width * metadata.height > maxPixels) {
      throw new OCRError(
        OCRErrorCode.IMAGE_TOO_LARGE,
        `Image is too large (${metadata.width}x${metadata.height}). Maximum supported: ~10000x10000 pixels`
      );
    }
  }
}
