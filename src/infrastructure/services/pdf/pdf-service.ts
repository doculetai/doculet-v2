/**
 * PDF Service
 *
 * Main PDF service that coordinates certificate, report, and invoice generation.
 * Integrates with PDF branding service to ensure all PDFs are properly branded.
 */

import 'server-only'

import type { PDFBrandingSpec } from '@/domain/shared/branding/value-objects/pdf-branding'
import { CertificateGenerator } from './certificate-generator'
import type { CertificateData } from '@/infrastructure/branding/pdf-branding-service'
import { ReportGenerator, type ReportData } from './report-generator'
import { InvoiceGenerator, type InvoiceData } from './invoice-generator'

export class PDFService {
  private readonly certificateGenerator: CertificateGenerator
  private readonly reportGenerator: ReportGenerator
  private readonly invoiceGenerator: InvoiceGenerator

  constructor() {
    this.certificateGenerator = new CertificateGenerator()
    this.reportGenerator = new ReportGenerator()
    this.invoiceGenerator = new InvoiceGenerator()
  }

  /**
   * Generate a branded certificate PDF
   */
  async generateCertificate(
    data: CertificateData,
    branding: PDFBrandingSpec
  ): Promise<Buffer> {
    return this.certificateGenerator.generateCertificate(data, branding)
  }

  /**
   * Generate a branded report PDF
   */
  async generateReport(data: ReportData, branding: PDFBrandingSpec): Promise<Buffer> {
    return this.reportGenerator.generateReport(data, branding)
  }

  /**
   * Generate a branded invoice PDF
   */
  async generateInvoice(data: InvoiceData, branding: PDFBrandingSpec): Promise<Buffer> {
    return this.invoiceGenerator.generateInvoice(data, branding)
  }
}

