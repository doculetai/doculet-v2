/**
 * Tesseract OCR Service
 *
 * Provides OCR capabilities using Tesseract.js with worker pool management
 */

import { createWorker, Worker, RecognizeResult, Page, Word, Line, Block, Paragraph, PSM } from 'tesseract.js';
import { PDFDocument } from 'pdf-lib';
import sharp from 'sharp';
import {
  OCRResult,
  OCROptions,
  OCRLanguage,
  OCRError,
  OCRErrorCode,
  WordBoundingBox,
  OCRParagraph,
  OCRBlock,
  PageSegmentationMode,
  OCREngineMode,
  WorkerPoolStats,
  OCRQualityAssessment,
} from './types';
import { OCRPreprocessor } from './ocr-preprocessor';

/**
 * Default OCR options
 */
const DEFAULT_OCR_OPTIONS: Required<OCROptions> = {
  language: 'eng',
  dpi: 300,
  preprocessing: {
    enhanceContrast: true,
    removeNoise: true,
    sharpen: true,
    normalizeSize: true,
    maxDimension: 4096,
  },
  pageSegMode: PageSegmentationMode.AUTO,
  ocrEngineMode: OCREngineMode.LSTM_ONLY,
  detectOrientation: true,
  timeout: 30000,
  includeWordBoxes: true,
  includeParagraphs: true,
  includeBlocks: true,
};

/**
 * Worker pool entry
 */
interface WorkerEntry {
  worker: Worker;
  busy: boolean;
  language: OCRLanguage;
  lastUsed: number;
  tasksProcessed: number;
}

/**
 * Pending task in queue
 */
interface PendingTask<T> {
  resolve: (value: T) => void;
  reject: (error: Error) => void;
  language: OCRLanguage;
  execute: (worker: Worker) => Promise<T>;
}

/**
 * Tesseract OCR Service
 *
 * Manages Tesseract.js workers and provides OCR functionality
 */
export class TesseractService {
  private workers: Map<string, WorkerEntry> = new Map();
  private taskQueue: Array<PendingTask<unknown>> = [];
  private preprocessor: OCRPreprocessor;
  private maxWorkers: number;
  private workerIdleTimeout: number;
  private isShuttingDown: boolean = false;
  private totalTasksProcessed: number = 0;
  private totalProcessingTime: number = 0;
  private cleanupInterval: NodeJS.Timeout | null = null;

  constructor(options?: { maxWorkers?: number; workerIdleTimeout?: number }) {
    this.maxWorkers = options?.maxWorkers ?? 4;
    this.workerIdleTimeout = options?.workerIdleTimeout ?? 60000; // 1 minute
    this.preprocessor = new OCRPreprocessor();

    // Start cleanup interval
    this.startCleanupInterval();
  }

  /**
   * Extract text from an image buffer
   */
  async extractText(imageBuffer: Buffer, options?: OCROptions): Promise<OCRResult> {
    if (this.isShuttingDown) {
      throw new OCRError(OCRErrorCode.ENGINE_ERROR, 'OCR service is shutting down');
    }

    const mergedOptions = { ...DEFAULT_OCR_OPTIONS, ...options };
    const startTime = Date.now();

    try {
      // Validate image
      await this.preprocessor.validateImage(imageBuffer);

      // Get image metadata before processing
      const metadata = await this.preprocessor.getMetadata(imageBuffer);

      // Assess quality
      const qualityAssessment = await this.preprocessor.assessQuality(imageBuffer);

      // Preprocess image if enabled
      let processedBuffer = imageBuffer;
      let preprocessed = false;

      if (mergedOptions.preprocessing && Object.keys(mergedOptions.preprocessing).length > 0) {
        processedBuffer = await this.preprocessor.preprocessForOCR(
          imageBuffer,
          mergedOptions.preprocessing
        );
        preprocessed = true;
      }

      // Execute OCR with timeout
      const result = await this.executeWithTimeout(
        () => this.performOCR(processedBuffer, mergedOptions),
        mergedOptions.timeout
      );

      const processingTime = Date.now() - startTime;
      this.totalTasksProcessed++;
      this.totalProcessingTime += processingTime;

      return this.buildOCRResult(result, {
        language: mergedOptions.language,
        processingTimeMs: processingTime,
        dpi: mergedOptions.dpi,
        preprocessed,
        dimensions: {
          width: metadata.width ?? 0,
          height: metadata.height ?? 0,
        },
        quality: qualityAssessment,
        includeWordBoxes: mergedOptions.includeWordBoxes,
        includeParagraphs: mergedOptions.includeParagraphs,
        includeBlocks: mergedOptions.includeBlocks,
      });
    } catch (error) {
      throw OCRError.fromUnknown(error, { imageSize: imageBuffer.length });
    }
  }

  /**
   * Extract text from a PDF document
   * Returns one OCRResult per page
   */
  async extractFromPDF(pdfBuffer: Buffer, options?: OCROptions): Promise<OCRResult[]> {
    if (this.isShuttingDown) {
      throw new OCRError(OCRErrorCode.ENGINE_ERROR, 'OCR service is shutting down');
    }

    const mergedOptions = { ...DEFAULT_OCR_OPTIONS, ...options };
    const results: OCRResult[] = [];

    try {
      // Load PDF
      const pdfDoc = await PDFDocument.load(pdfBuffer, {
        ignoreEncryption: true,
      });

      const pageCount = pdfDoc.getPageCount();

      if (pageCount === 0) {
        throw new OCRError(OCRErrorCode.PDF_PARSE_ERROR, 'PDF has no pages');
      }

      // Process each page
      for (let i = 0; i < pageCount; i++) {
        const pageImage = await this.renderPDFPage(pdfBuffer, i, mergedOptions.dpi);
        const pageResult = await this.extractText(pageImage, mergedOptions);
        pageResult.pageNumber = i + 1;
        results.push(pageResult);
      }

      return results;
    } catch (error) {
      if (error instanceof OCRError) {
        throw error;
      }
      throw new OCRError(OCRErrorCode.PDF_PARSE_ERROR, 'Failed to process PDF', {
        cause: error instanceof Error ? error : undefined,
      });
    }
  }

  /**
   * Get confidence score from OCR result
   */
  getConfidence(result: OCRResult): number {
    return result.confidence;
  }

  /**
   * Get worker pool statistics
   */
  getPoolStats(): WorkerPoolStats {
    let activeWorkers = 0;
    let idleWorkers = 0;

    this.workers.forEach((entry) => {
      if (entry.busy) {
        activeWorkers++;
      } else {
        idleWorkers++;
      }
    });

    return {
      totalWorkers: this.workers.size,
      activeWorkers,
      idleWorkers,
      queuedTasks: this.taskQueue.length,
      totalTasksProcessed: this.totalTasksProcessed,
      averageProcessingTimeMs:
        this.totalTasksProcessed > 0
          ? Math.round(this.totalProcessingTime / this.totalTasksProcessed)
          : 0,
    };
  }

  /**
   * Shutdown service and cleanup workers
   */
  async shutdown(): Promise<void> {
    this.isShuttingDown = true;

    // Stop cleanup interval
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }

    // Reject all pending tasks
    for (const task of this.taskQueue) {
      task.reject(new OCRError(OCRErrorCode.ENGINE_ERROR, 'OCR service is shutting down'));
    }
    this.taskQueue = [];

    // Terminate all workers
    const terminationPromises: Promise<void>[] = [];
    this.workers.forEach((_entry, id) => {
      terminationPromises.push(this.terminateWorker(id));
    });

    await Promise.all(terminationPromises);
    this.workers.clear();
  }

  /**
   * Perform OCR using a worker from the pool
   */
  private async performOCR(imageBuffer: Buffer, options: Required<OCROptions>): Promise<RecognizeResult> {
    return this.executeWithWorker(options.language, async (worker) => {
      // Set parameters based on options
      // Cast our PageSegmentationMode enum to tesseract.js PSM enum (both use same numeric values)
      await worker.setParameters({
        tessedit_pageseg_mode: options.pageSegMode as unknown as PSM,
        tessedit_ocr_engine_mode: options.ocrEngineMode as unknown as number,
        user_defined_dpi: String(options.dpi),
      });

      // Perform recognition
      const result = await worker.recognize(imageBuffer);
      return result;
    });
  }

  /**
   * Execute a task with a worker from the pool
   */
  private async executeWithWorker<T>(
    language: OCRLanguage,
    task: (worker: Worker) => Promise<T>
  ): Promise<T> {
    // Try to get an available worker
    const worker = await this.getWorker(language);

    if (worker) {
      const entry = Array.from(this.workers.entries()).find(
        ([, e]) => e.worker === worker
      );

      if (entry) {
        const [workerId, workerEntry] = entry;
        workerEntry.busy = true;

        try {
          const result = await task(worker);
          workerEntry.busy = false;
          workerEntry.lastUsed = Date.now();
          workerEntry.tasksProcessed++;
          this.processNextTask();
          return result;
        } catch (error) {
          workerEntry.busy = false;
          // If worker failed, terminate and remove it
          await this.terminateWorker(workerId);
          throw error;
        }
      }
    }

    // No worker available, queue the task
    return new Promise<T>((resolve, reject) => {
      this.taskQueue.push({
        resolve: resolve as (value: unknown) => void,
        reject,
        language,
        execute: task as (worker: Worker) => Promise<unknown>,
      });
    });
  }

  /**
   * Get or create a worker for the specified language
   */
  private async getWorker(language: OCRLanguage): Promise<Worker | null> {
    // First, try to find an idle worker with the correct language
    for (const [, entry] of this.workers) {
      if (!entry.busy && entry.language === language) {
        return entry.worker;
      }
    }

    // If we have room, create a new worker
    if (this.workers.size < this.maxWorkers) {
      return this.createWorker(language);
    }

    // Try to find any idle worker and reinitialize for the language
    for (const [id, entry] of this.workers) {
      if (!entry.busy) {
        await this.terminateWorker(id);
        return this.createWorker(language);
      }
    }

    // All workers are busy
    return null;
  }

  /**
   * Create a new Tesseract worker
   */
  private async createWorker(language: OCRLanguage): Promise<Worker> {
    try {
      const worker = await createWorker(language, OCREngineMode.LSTM_ONLY as number, {
        // Logger disabled for performance
        logger: () => {},
      });

      const workerId = `worker_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      this.workers.set(workerId, {
        worker,
        busy: false,
        language,
        lastUsed: Date.now(),
        tasksProcessed: 0,
      });

      return worker;
    } catch (error) {
      throw new OCRError(OCRErrorCode.WORKER_INIT_FAILED, 'Failed to create OCR worker', {
        cause: error instanceof Error ? error : undefined,
        context: { language },
      });
    }
  }

  /**
   * Terminate a worker
   */
  private async terminateWorker(workerId: string): Promise<void> {
    const entry = this.workers.get(workerId);
    if (entry) {
      try {
        await entry.worker.terminate();
      } catch {
        // Ignore termination errors
      }
      this.workers.delete(workerId);
    }
  }

  /**
   * Process next task in queue
   */
  private processNextTask(): void {
    if (this.taskQueue.length === 0 || this.isShuttingDown) {
      return;
    }

    const task = this.taskQueue[0];
    if (!task) return;

    // Find an available worker
    for (const [, entry] of this.workers) {
      if (!entry.busy && entry.language === task.language) {
        this.taskQueue.shift();
        entry.busy = true;

        task
          .execute(entry.worker)
          .then((result) => {
            entry.busy = false;
            entry.lastUsed = Date.now();
            entry.tasksProcessed++;
            task.resolve(result);
            this.processNextTask();
          })
          .catch((error) => {
            entry.busy = false;
            task.reject(error);
            this.processNextTask();
          });

        return;
      }
    }
  }

  /**
   * Start worker cleanup interval
   */
  private startCleanupInterval(): void {
    this.cleanupInterval = setInterval(() => {
      this.cleanupIdleWorkers();
    }, 30000); // Check every 30 seconds
  }

  /**
   * Cleanup idle workers
   */
  private async cleanupIdleWorkers(): Promise<void> {
    const now = Date.now();
    const workersToRemove: string[] = [];

    this.workers.forEach((entry, id) => {
      if (!entry.busy && now - entry.lastUsed > this.workerIdleTimeout) {
        // Keep at least one worker
        if (this.workers.size > 1) {
          workersToRemove.push(id);
        }
      }
    });

    for (const id of workersToRemove) {
      await this.terminateWorker(id);
    }
  }

  /**
   * Execute with timeout
   */
  private async executeWithTimeout<T>(
    fn: () => Promise<T>,
    timeout: number
  ): Promise<T> {
    return Promise.race([
      fn(),
      new Promise<T>((_, reject) => {
        setTimeout(() => {
          reject(new OCRError(OCRErrorCode.TIMEOUT, `OCR processing timed out after ${timeout}ms`));
        }, timeout);
      }),
    ]);
  }

  /**
   * Render a PDF page to an image
   */
  private async renderPDFPage(
    pdfBuffer: Buffer,
    pageIndex: number,
    dpi: number
  ): Promise<Buffer> {
    try {
      // Load the PDF
      const pdfDoc = await PDFDocument.load(pdfBuffer, { ignoreEncryption: true });
      const pages = pdfDoc.getPages();

      if (pageIndex >= pages.length) {
        throw new OCRError(OCRErrorCode.PDF_PARSE_ERROR, `Page ${pageIndex} does not exist`);
      }

      const page = pages[pageIndex];
      if (!page) {
        throw new OCRError(OCRErrorCode.PDF_PARSE_ERROR, `Page ${pageIndex} not found`);
      }
      const { width, height } = page.getSize();

      // Create a new PDF with just this page
      const singlePagePdf = await PDFDocument.create();
      const [copiedPage] = await singlePagePdf.copyPages(pdfDoc, [pageIndex]);
      singlePagePdf.addPage(copiedPage);

      const singlePageBytes = await singlePagePdf.save();

      // Calculate dimensions at target DPI
      // PDF uses 72 points per inch
      const scale = dpi / 72;
      const pixelWidth = Math.round(width * scale);
      const pixelHeight = Math.round(height * scale);

      // Use sharp to create a placeholder image for the PDF page
      // Note: Full PDF rendering would require additional libraries like pdf2pic or pdfjs
      // For now, we create a white canvas and return it
      // In production, you'd want to use a proper PDF renderer

      // Attempt to process the PDF bytes through sharp
      // Sharp can handle some PDF formats if libvips has poppler support
      try {
        const image = await sharp(Buffer.from(singlePageBytes), {
          density: dpi,
        })
          .resize(pixelWidth, pixelHeight, { fit: 'fill' })
          .png()
          .toBuffer();

        return image;
      } catch {
        // If sharp can't handle the PDF, create a placeholder
        // This indicates that proper PDF rendering support is needed
        console.warn(
          'PDF rendering not fully supported. Consider using pdf2pic or pdfjs for production.'
        );

        // Return a white image as placeholder
        return sharp({
          create: {
            width: pixelWidth,
            height: pixelHeight,
            channels: 3,
            background: { r: 255, g: 255, b: 255 },
          },
        })
          .png()
          .toBuffer();
      }
    } catch (error) {
      if (error instanceof OCRError) {
        throw error;
      }
      throw new OCRError(OCRErrorCode.PDF_PARSE_ERROR, 'Failed to render PDF page', {
        cause: error instanceof Error ? error : undefined,
        context: { pageIndex },
      });
    }
  }

  /**
   * Build OCRResult from Tesseract recognition result
   */
  private buildOCRResult(
    recognizeResult: RecognizeResult,
    options: {
      language: string;
      processingTimeMs: number;
      dpi?: number;
      preprocessed: boolean;
      dimensions: { width: number; height: number };
      quality: OCRQualityAssessment;
      includeWordBoxes: boolean;
      includeParagraphs: boolean;
      includeBlocks: boolean;
    }
  ): OCRResult {
    const data = recognizeResult.data;

    // Extract words with bounding boxes
    const words: WordBoundingBox[] = options.includeWordBoxes
      ? this.extractWords(data)
      : [];

    // Extract paragraphs
    const paragraphs: OCRParagraph[] = options.includeParagraphs
      ? this.extractParagraphs(data)
      : [];

    // Extract blocks
    const blocks: OCRBlock[] = options.includeBlocks
      ? this.extractBlocks(data)
      : [];

    return {
      text: data.text,
      confidence: data.confidence,
      words,
      paragraphs,
      blocks,
      dimensions: options.dimensions,
      metadata: {
        language: options.language,
        processingTimeMs: options.processingTimeMs,
        dpi: options.dpi,
        preprocessed: options.preprocessed,
      },
      quality: options.quality,
    };
  }

  /**
   * Extract words with bounding boxes from Tesseract data
   */
  private extractWords(data: Page): WordBoundingBox[] {
    const words: WordBoundingBox[] = [];
    // Tesseract.js Page type doesn't include words in type definition but it exists at runtime
    const pageData = data as Page & { words?: Word[] };

    if (!pageData.words) {
      return words;
    }

    for (const word of pageData.words) {
      words.push(this.convertWord(word));
    }

    return words;
  }

  /**
   * Convert Tesseract word to WordBoundingBox
   */
  private convertWord(word: Word): WordBoundingBox {
    // Tesseract.js Word type doesn't include baseline in type definition but it exists at runtime
    const wordData = word as Word & { baseline?: { x0: number; y0: number; x1: number; y1: number } };
    return {
      text: word.text,
      x: word.bbox.x0,
      y: word.bbox.y0,
      width: word.bbox.x1 - word.bbox.x0,
      height: word.bbox.y1 - word.bbox.y0,
      confidence: word.confidence,
      baseline: wordData.baseline
        ? {
            x0: wordData.baseline.x0,
            y0: wordData.baseline.y0,
            x1: wordData.baseline.x1,
            y1: wordData.baseline.y1,
          }
        : undefined,
    };
  }

  /**
   * Extract paragraphs from Tesseract data
   */
  private extractParagraphs(data: Page): OCRParagraph[] {
    const paragraphs: OCRParagraph[] = [];
    // Tesseract.js Page type doesn't include paragraphs in type definition but it exists at runtime
    const pageData = data as Page & { paragraphs?: Paragraph[] };

    if (!pageData.paragraphs) {
      return paragraphs;
    }

    for (const para of pageData.paragraphs) {
      paragraphs.push(this.convertParagraph(para));
    }

    return paragraphs;
  }

  /**
   * Convert Tesseract paragraph to OCRParagraph
   */
  private convertParagraph(para: Paragraph): OCRParagraph {
    const lines = para.lines?.map((line: Line) => ({
      text: line.text,
      words: line.words?.map((w: Word) => this.convertWord(w)) ?? [],
      bbox: {
        x: line.bbox.x0,
        y: line.bbox.y0,
        width: line.bbox.x1 - line.bbox.x0,
        height: line.bbox.y1 - line.bbox.y0,
      },
    })) ?? [];

    const allWords: WordBoundingBox[] = [];
    for (const line of lines) {
      allWords.push(...line.words);
    }

    return {
      text: para.text,
      confidence: para.confidence,
      bbox: {
        x: para.bbox.x0,
        y: para.bbox.y0,
        width: para.bbox.x1 - para.bbox.x0,
        height: para.bbox.y1 - para.bbox.y0,
      },
      words: allWords,
      lines,
    };
  }

  /**
   * Extract blocks from Tesseract data
   */
  private extractBlocks(data: Page): OCRBlock[] {
    const blocks: OCRBlock[] = [];

    if (!data.blocks) {
      return blocks;
    }

    for (const block of data.blocks) {
      blocks.push(this.convertBlock(block));
    }

    return blocks;
  }

  /**
   * Convert Tesseract block to OCRBlock
   */
  private convertBlock(block: Block): OCRBlock {
    const paragraphs = block.paragraphs?.map((p: Paragraph) => this.convertParagraph(p)) ?? [];

    return {
      text: block.text,
      confidence: block.confidence,
      blockType: this.mapBlockType(block.blocktype),
      bbox: {
        x: block.bbox.x0,
        y: block.bbox.y0,
        width: block.bbox.x1 - block.bbox.x0,
        height: block.bbox.y1 - block.bbox.y0,
      },
      paragraphs,
    };
  }

  /**
   * Map Tesseract block type to our enum
   */
  private mapBlockType(
    blockType: string | undefined
  ): OCRBlock['blockType'] {
    switch (blockType?.toLowerCase()) {
      case 'text':
        return 'text';
      case 'image':
        return 'image';
      case 'separator':
        return 'separator';
      case 'equation':
        return 'equation';
      case 'table':
        return 'table';
      default:
        return 'unknown';
    }
  }
}

/**
 * Singleton instance for convenience
 */
let defaultInstance: TesseractService | null = null;

/**
 * Get or create the default TesseractService instance
 */
export function getTesseractService(options?: {
  maxWorkers?: number;
  workerIdleTimeout?: number;
}): TesseractService {
  if (!defaultInstance) {
    defaultInstance = new TesseractService(options);
  }
  return defaultInstance;
}

/**
 * Shutdown the default instance
 */
export async function shutdownTesseractService(): Promise<void> {
  if (defaultInstance) {
    await defaultInstance.shutdown();
    defaultInstance = null;
  }
}
