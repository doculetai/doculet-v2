/**
 * OCR Infrastructure Types
 *
 * Type definitions for OCR processing with Tesseract.js
 */

/**
 * Bounding box for a word or text element
 */
export interface WordBoundingBox {
  /** The recognized text */
  text: string;
  /** X coordinate (pixels from left) */
  x: number;
  /** Y coordinate (pixels from top) */
  y: number;
  /** Width of bounding box in pixels */
  width: number;
  /** Height of bounding box in pixels */
  height: number;
  /** Confidence score 0-100 */
  confidence: number;
  /** Baseline information for text alignment */
  baseline?: {
    x0: number;
    y0: number;
    x1: number;
    y1: number;
  };
}

/**
 * A paragraph extracted from OCR
 */
export interface OCRParagraph {
  /** Full paragraph text */
  text: string;
  /** Confidence score 0-100 */
  confidence: number;
  /** Bounding box coordinates */
  bbox: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  /** Words in this paragraph */
  words: WordBoundingBox[];
  /** Line breaks within paragraph */
  lines: Array<{
    text: string;
    words: WordBoundingBox[];
    bbox: {
      x: number;
      y: number;
      width: number;
      height: number;
    };
  }>;
}

/**
 * A block of text (larger unit than paragraph)
 */
export interface OCRBlock {
  /** Block text content */
  text: string;
  /** Confidence score 0-100 */
  confidence: number;
  /** Block type (text, image, separator, etc.) */
  blockType: 'text' | 'image' | 'separator' | 'equation' | 'table' | 'unknown';
  /** Bounding box coordinates */
  bbox: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  /** Paragraphs in this block */
  paragraphs: OCRParagraph[];
}

/**
 * Complete OCR result for a single page/image
 */
export interface OCRResult {
  /** Full extracted text */
  text: string;
  /** Overall confidence score 0-100 */
  confidence: number;
  /** All recognized words with bounding boxes */
  words: WordBoundingBox[];
  /** Paragraphs extracted */
  paragraphs: OCRParagraph[];
  /** Text blocks */
  blocks: OCRBlock[];
  /** Page number (1-indexed, for multi-page documents) */
  pageNumber?: number;
  /** Image dimensions */
  dimensions: {
    width: number;
    height: number;
  };
  /** Processing metadata */
  metadata: {
    /** Language used for recognition */
    language: string;
    /** Processing duration in milliseconds */
    processingTimeMs: number;
    /** DPI of processed image */
    dpi?: number;
    /** Whether preprocessing was applied */
    preprocessed: boolean;
  };
  /** Quality assessment */
  quality: OCRQualityAssessment;
}

/**
 * Quality assessment for OCR result
 */
export interface OCRQualityAssessment {
  /** Overall quality score 0-100 */
  overallScore: number;
  /** Detected blur level (0 = sharp, 100 = very blurry) */
  blurLevel: number;
  /** Whether image orientation was detected/corrected */
  orientationCorrected: boolean;
  /** Detected orientation in degrees (0, 90, 180, 270) */
  detectedOrientation: number;
  /** Contrast quality 0-100 */
  contrastScore: number;
  /** Noise level 0-100 (0 = clean, 100 = very noisy) */
  noiseLevel: number;
  /** Issues detected during processing */
  issues: OCRQualityIssue[];
}

/**
 * Quality issue detected during OCR
 */
export interface OCRQualityIssue {
  /** Type of issue */
  type:
    | 'low_confidence'
    | 'blur'
    | 'noise'
    | 'skew'
    | 'low_contrast'
    | 'partial_text'
    | 'orientation';
  /** Severity: low, medium, high */
  severity: 'low' | 'medium' | 'high';
  /** Human-readable description */
  description: string;
  /** Affected region if applicable */
  affectedRegion?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
}

/**
 * Supported OCR languages
 */
export type OCRLanguage = 'eng' | 'fra' | 'eng+fra' | 'deu' | 'spa' | 'ita';

/**
 * Preprocessing options
 */
export interface OCRPreprocessingOptions {
  /** Enable contrast enhancement */
  enhanceContrast?: boolean;
  /** Contrast enhancement level 0-100 */
  contrastLevel?: number;
  /** Enable deskewing */
  deskew?: boolean;
  /** Enable noise removal */
  removeNoise?: boolean;
  /** Noise removal strength 0-100 */
  noiseReductionLevel?: number;
  /** Enable binarization (black/white conversion) */
  binarize?: boolean;
  /** Binarization threshold 0-255 (auto if not specified) */
  binarizeThreshold?: number;
  /** Enable sharpening */
  sharpen?: boolean;
  /** Target DPI for processing */
  targetDpi?: number;
  /** Normalize image size */
  normalizeSize?: boolean;
  /** Maximum dimension for processing */
  maxDimension?: number;
}

/**
 * OCR processing options
 */
export interface OCROptions {
  /** Recognition language(s) */
  language?: OCRLanguage;
  /** Target DPI for processing */
  dpi?: number;
  /** Preprocessing options */
  preprocessing?: OCRPreprocessingOptions;
  /** Page segmentation mode */
  pageSegMode?: PageSegmentationMode;
  /** OCR engine mode */
  ocrEngineMode?: OCREngineMode;
  /** Whether to detect orientation and script */
  detectOrientation?: boolean;
  /** Timeout in milliseconds */
  timeout?: number;
  /** Whether to return word-level bounding boxes */
  includeWordBoxes?: boolean;
  /** Whether to include paragraph information */
  includeParagraphs?: boolean;
  /** Whether to include block information */
  includeBlocks?: boolean;
}

/**
 * Page segmentation modes (matches Tesseract PSM)
 */
export enum PageSegmentationMode {
  /** Orientation and script detection only */
  OSD_ONLY = 0,
  /** Automatic page segmentation with OSD */
  AUTO_OSD = 1,
  /** Automatic page segmentation, no OSD/OCR */
  AUTO_ONLY = 2,
  /** Fully automatic page segmentation, no OSD (default) */
  AUTO = 3,
  /** Assume single column of text */
  SINGLE_COLUMN = 4,
  /** Assume single uniform block of vertically aligned text */
  SINGLE_BLOCK_VERT_TEXT = 5,
  /** Assume single uniform block of text */
  SINGLE_BLOCK = 6,
  /** Treat image as single text line */
  SINGLE_LINE = 7,
  /** Treat image as single word */
  SINGLE_WORD = 8,
  /** Treat image as single word in circle */
  CIRCLE_WORD = 9,
  /** Treat image as single character */
  SINGLE_CHAR = 10,
  /** Sparse text: find as much text as possible in no particular order */
  SPARSE_TEXT = 11,
  /** Sparse text with OSD */
  SPARSE_TEXT_OSD = 12,
  /** Raw line: treat image as single text line, no hacks */
  RAW_LINE = 13,
}

/**
 * OCR engine modes
 */
export enum OCREngineMode {
  /** Legacy engine only */
  TESSERACT_ONLY = 0,
  /** Neural nets LSTM engine only */
  LSTM_ONLY = 1,
  /** Legacy + LSTM */
  TESSERACT_LSTM_COMBINED = 2,
  /** Default, based on what is available */
  DEFAULT = 3,
}

/**
 * OCR error codes
 */
export enum OCRErrorCode {
  /** Image format not supported */
  UNSUPPORTED_FORMAT = 'UNSUPPORTED_FORMAT',
  /** Image too large to process */
  IMAGE_TOO_LARGE = 'IMAGE_TOO_LARGE',
  /** Image too small or low quality */
  IMAGE_TOO_SMALL = 'IMAGE_TOO_SMALL',
  /** Processing timeout */
  TIMEOUT = 'TIMEOUT',
  /** Worker initialization failed */
  WORKER_INIT_FAILED = 'WORKER_INIT_FAILED',
  /** Language data not available */
  LANGUAGE_NOT_AVAILABLE = 'LANGUAGE_NOT_AVAILABLE',
  /** Preprocessing failed */
  PREPROCESSING_FAILED = 'PREPROCESSING_FAILED',
  /** OCR engine error */
  ENGINE_ERROR = 'ENGINE_ERROR',
  /** PDF parsing error */
  PDF_PARSE_ERROR = 'PDF_PARSE_ERROR',
  /** Memory allocation error */
  MEMORY_ERROR = 'MEMORY_ERROR',
  /** Unknown error */
  UNKNOWN = 'UNKNOWN',
}

/**
 * OCR Error class
 */
export class OCRError extends Error {
  /** Error code */
  readonly code: OCRErrorCode;
  /** Original error if wrapped */
  readonly cause?: Error;
  /** Additional context */
  readonly context?: Record<string, unknown>;

  constructor(
    code: OCRErrorCode,
    message: string,
    options?: {
      cause?: Error;
      context?: Record<string, unknown>;
    }
  ) {
    super(message);
    this.name = 'OCRError';
    this.code = code;
    this.cause = options?.cause;
    this.context = options?.context;

    // Maintain proper stack trace
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, OCRError);
    }
  }

  /**
   * Create error from unknown exception
   */
  static fromUnknown(error: unknown, context?: Record<string, unknown>): OCRError {
    if (error instanceof OCRError) {
      return error;
    }

    if (error instanceof Error) {
      // Check for specific error patterns
      if (error.message.includes('timeout')) {
        return new OCRError(OCRErrorCode.TIMEOUT, error.message, { cause: error, context });
      }
      if (error.message.includes('memory') || error.message.includes('allocation')) {
        return new OCRError(OCRErrorCode.MEMORY_ERROR, error.message, { cause: error, context });
      }
      return new OCRError(OCRErrorCode.UNKNOWN, error.message, { cause: error, context });
    }

    return new OCRError(OCRErrorCode.UNKNOWN, String(error), { context });
  }

  /**
   * Check if error is recoverable
   */
  isRecoverable(): boolean {
    return [OCRErrorCode.TIMEOUT, OCRErrorCode.MEMORY_ERROR, OCRErrorCode.WORKER_INIT_FAILED].includes(
      this.code
    );
  }

  /**
   * Get user-friendly error message
   */
  getUserMessage(): string {
    switch (this.code) {
      case OCRErrorCode.UNSUPPORTED_FORMAT:
        return 'The image format is not supported. Please use JPEG, PNG, or WebP.';
      case OCRErrorCode.IMAGE_TOO_LARGE:
        return 'The image is too large to process. Please use a smaller image.';
      case OCRErrorCode.IMAGE_TOO_SMALL:
        return 'The image is too small or low quality for text extraction.';
      case OCRErrorCode.TIMEOUT:
        return 'Text extraction took too long. Please try with a simpler image.';
      case OCRErrorCode.LANGUAGE_NOT_AVAILABLE:
        return 'The requested language is not available for text recognition.';
      case OCRErrorCode.PREPROCESSING_FAILED:
        return 'Failed to prepare the image for text extraction.';
      case OCRErrorCode.PDF_PARSE_ERROR:
        return 'Failed to parse the PDF document.';
      default:
        return 'An error occurred during text extraction. Please try again.';
    }
  }
}

/**
 * Worker pool statistics
 */
export interface WorkerPoolStats {
  /** Total workers in pool */
  totalWorkers: number;
  /** Currently active workers */
  activeWorkers: number;
  /** Workers waiting for tasks */
  idleWorkers: number;
  /** Tasks waiting in queue */
  queuedTasks: number;
  /** Total tasks processed */
  totalTasksProcessed: number;
  /** Average processing time in ms */
  averageProcessingTimeMs: number;
}
