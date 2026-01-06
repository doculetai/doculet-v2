/**
 * Certificate Generator
 *
 * Generates branded PDF certificates using the PDF branding service.
 */

import 'server-only'

import type { PDFBrandingSpec } from '@/domain/shared/branding/value-objects/pdf-branding'
import { PDFBrandingService, type CertificateData } from '@/infrastructure/branding/pdf-branding-service'

export class CertificateGenerator {
  private readonly pdfBrandingService: PDFBrandingService

  constructor() {
    this.pdfBrandingService = new PDFBrandingService()
  }

  /**
   * Generate a branded certificate PDF
   */
  async generateCertificate(
    data: CertificateData,
    branding: PDFBrandingSpec
  ): Promise<Buffer> {
    return this.pdfBrandingService.createBrandedCertificate(data, branding)
  }
}

