/**
 * PDF Branding Service
 *
 * Infrastructure service for adding branding to PDF documents.
 */

import 'server-only'

import { PDFDocument, rgb, PDFPage } from 'pdf-lib'
import type { PDFBrandingSpec } from '@/domain/shared/branding/value-objects/pdf-branding'
import { promises as fs } from 'fs'
import path from 'path'

export interface CertificateData {
  recipientName: string
  certificateType: string
  issueDate: string
  certificateId: string
  verificationUrl?: string
}

export class PDFBrandingService {
  private readonly publicDir: string

  constructor(publicDir: string = path.join(process.cwd(), 'public')) {
    this.publicDir = publicDir
  }

  /**
   * Add branded header to PDF page
   */
  async addBrandedHeader(
    pdf: PDFDocument,
    page: PDFPage,
    branding: PDFBrandingSpec
  ): Promise<void> {
    if (!branding.header.enabled) {
      return
    }

    const { width, height } = page.getSize()
    const primaryColor = branding.getPrimaryColorRGB()

    // Load logo image
    const logoPath = path.join(this.publicDir, branding.header.logo.path.replace(/^\//, ''))
    const logoBuffer = await fs.readFile(logoPath)
    const logoImage = await pdf.embedPng(logoBuffer)

    // Calculate logo dimensions maintaining aspect ratio
    const logoAspectRatio = branding.header.logo.width / branding.header.logo.height
    const maxLogoHeight = 40
    const logoHeight = maxLogoHeight
    const logoWidth = logoHeight * logoAspectRatio

    // Draw header background
    page.drawRectangle({
      x: 0,
      y: height - 60,
      width: width,
      height: 60,
      color: rgb(primaryColor.r, primaryColor.g, primaryColor.b),
      opacity: 0.05,
    })

    // Draw logo
    page.drawImage(logoImage, {
      x: 40,
      y: height - 30 - logoHeight / 2,
      width: logoWidth,
      height: logoHeight,
    })
  }

  /**
   * Add branded footer to PDF page
   */
  async addBrandedFooter(
    pdf: PDFDocument,
    page: PDFPage,
    branding: PDFBrandingSpec,
    pageNumber: number,
    totalPages?: number
  ): Promise<void> {
    if (!branding.footer.enabled) {
      return
    }

    const secondaryColor = branding.getSecondaryColorRGB()

    // Draw footer text
    const footerText = totalPages
      ? `${branding.footer.text} | Page ${pageNumber} of ${totalPages}`
      : `${branding.footer.text} | Page ${pageNumber}`

    // Note: pdf-lib doesn't have built-in font loading for custom fonts
    // We'll use the default font for now
    // In production, you'd want to embed custom fonts
    page.drawText(footerText, {
      x: 40,
      y: 30,
      size: 10,
      color: rgb(secondaryColor.r, secondaryColor.g, secondaryColor.b),
      font: await pdf.embedFont('Helvetica'),
    })
  }

  /**
   * Add watermark to PDF page
   */
  async addWatermark(
    pdf: PDFDocument,
    page: PDFPage,
    branding: PDFBrandingSpec
  ): Promise<void> {
    if (!branding.watermark.enabled) {
      return
    }

    const { width, height } = page.getSize()
    const primaryColor = branding.getPrimaryColorRGB()

    // Draw watermark text (rotated and centered)
    // Note: pdf-lib doesn't support rotation in drawText directly
    // Using transformation matrix approach would be needed for rotation
    // For now, drawing without rotation (can be enhanced later)
    page.drawText(branding.watermark.text, {
      x: width / 2,
      y: height / 2,
      size: 72,
      color: rgb(primaryColor.r, primaryColor.g, primaryColor.b),
      opacity: branding.watermark.opacity,
      font: await pdf.embedFont('Helvetica-Bold'),
    })
  }

  /**
   * Create branded certificate PDF
   */
  async createBrandedCertificate(
    data: CertificateData,
    branding: PDFBrandingSpec
  ): Promise<Buffer> {
    const pdf = await PDFDocument.create()
    const page = pdf.addPage([595, 842]) // A4 size
    const { width, height } = page.getSize()

    const primaryColor = branding.getPrimaryColorRGB()
    const secondaryColor = branding.getSecondaryColorRGB()

    // Add header
    await this.addBrandedHeader(pdf, page, branding)

    // Add footer
    await this.addBrandedFooter(pdf, page, branding, 1, 1)

    // Add watermark
    await this.addWatermark(pdf, page, branding)

    // Certificate content
    const helveticaFont = await pdf.embedFont('Helvetica')
    const helveticaBoldFont = await pdf.embedFont('Helvetica-Bold')

    // Title
    page.drawText('CERTIFICATE OF VERIFICATION', {
      x: width / 2,
      y: height - 150,
      size: 32,
      font: helveticaBoldFont,
      color: rgb(primaryColor.r, primaryColor.g, primaryColor.b),
    })

    // Recipient name
    page.drawText(`This is to certify that`, {
      x: width / 2,
      y: height - 220,
      size: 14,
      font: helveticaFont,
      color: rgb(secondaryColor.r, secondaryColor.g, secondaryColor.b),
    })

    page.drawText(data.recipientName, {
      x: width / 2,
      y: height - 260,
      size: 24,
      font: helveticaBoldFont,
      color: rgb(primaryColor.r, primaryColor.g, primaryColor.b),
    })

    // Certificate type
    page.drawText(`has successfully verified their ${data.certificateType}`, {
      x: width / 2,
      y: height - 300,
      size: 14,
      font: helveticaFont,
      color: rgb(secondaryColor.r, secondaryColor.g, secondaryColor.b),
    })

    // Issue date
    page.drawText(`Issued on: ${data.issueDate}`, {
      x: width / 2,
      y: height - 360,
      size: 12,
      font: helveticaFont,
      color: rgb(secondaryColor.r, secondaryColor.g, secondaryColor.b),
    })

    // Certificate ID
    page.drawText(`Certificate ID: ${data.certificateId}`, {
      x: width / 2,
      y: height - 390,
      size: 10,
      font: helveticaFont,
      color: rgb(secondaryColor.r, secondaryColor.g, secondaryColor.b),
    })

    // Verification URL if provided
    if (data.verificationUrl) {
      page.drawText(`Verify at: ${data.verificationUrl}`, {
        x: width / 2,
        y: height - 420,
        size: 10,
        font: helveticaFont,
        color: rgb(primaryColor.r, primaryColor.g, primaryColor.b),
      })
    }

    const pdfBytes = await pdf.save()
    return Buffer.from(pdfBytes)
  }
}

