/**
 * Report Generator
 *
 * Generates branded PDF reports using the PDF branding service.
 */

import 'server-only'

import { PDFDocument, rgb } from 'pdf-lib'
import type { PDFBrandingSpec } from '@/domain/shared/branding/value-objects/pdf-branding'
import { PDFBrandingService } from '@/infrastructure/branding/pdf-branding-service'

export interface ReportData {
  title: string
  generatedAt: string
  sections: Array<{
    title: string
    content: string
    data?: Array<{ label: string; value: string }>
  }>
}

export class ReportGenerator {
  private readonly pdfBrandingService: PDFBrandingService

  constructor() {
    this.pdfBrandingService = new PDFBrandingService()
  }

  /**
   * Generate a branded report PDF
   */
  async generateReport(data: ReportData, branding: PDFBrandingSpec): Promise<Buffer> {
    const pdf = await PDFDocument.create()
    const page = pdf.addPage([595, 842]) // A4 size
    const { width, height } = page.getSize()

    // Add header
    await this.pdfBrandingService.addBrandedHeader(pdf, page, branding)

    // Add footer
    await this.pdfBrandingService.addBrandedFooter(pdf, page, branding, 1, 1)

    // Add watermark
    await this.pdfBrandingService.addWatermark(pdf, page, branding)

    const primaryColor = branding.getPrimaryColorRGB()
    const secondaryColor = branding.getSecondaryColorRGB()
    const helveticaFont = await pdf.embedFont('Helvetica')
    const helveticaBoldFont = await pdf.embedFont('Helvetica-Bold')

    let yPosition = height - 120

    // Title
    page.drawText(data.title, {
      x: 40,
      y: yPosition,
      size: 24,
      font: helveticaBoldFont,
      color: rgb(primaryColor.r, primaryColor.g, primaryColor.b),
    })

    yPosition -= 40

    // Generated at
    page.drawText(`Generated: ${data.generatedAt}`, {
      x: 40,
      y: yPosition,
      size: 10,
      font: helveticaFont,
      color: rgb(secondaryColor.r, secondaryColor.g, secondaryColor.b),
    })

    yPosition -= 40

    // Sections
    for (const section of data.sections) {
      if (yPosition < 100) {
        // Add new page if needed
        const newPage = pdf.addPage([595, 842])
        await this.pdfBrandingService.addBrandedHeader(pdf, newPage, branding)
        await this.pdfBrandingService.addBrandedFooter(pdf, newPage, branding, pdf.getPageCount(), pdf.getPageCount())
        await this.pdfBrandingService.addWatermark(pdf, newPage, branding)
        yPosition = height - 120
      }

      // Section title
      page.drawText(section.title, {
        x: 40,
        y: yPosition,
        size: 16,
        font: helveticaBoldFont,
        color: rgb(primaryColor.r, primaryColor.g, primaryColor.b),
      })

      yPosition -= 30

      // Section content
      if (section.content) {
        const lines = this.wrapText(section.content, width - 80, 12)
        for (const line of lines) {
          if (yPosition < 100) break
          page.drawText(line, {
            x: 40,
            y: yPosition,
            size: 12,
            font: helveticaFont,
            color: rgb(secondaryColor.r, secondaryColor.g, secondaryColor.b),
          })
          yPosition -= 15
        }
      }

      // Section data
      if (section.data) {
        yPosition -= 10
        for (const item of section.data) {
          if (yPosition < 100) break
          page.drawText(`${item.label}: ${item.value}`, {
            x: 50,
            y: yPosition,
            size: 11,
            font: helveticaFont,
            color: rgb(secondaryColor.r, secondaryColor.g, secondaryColor.b),
          })
          yPosition -= 15
        }
      }

      yPosition -= 20
    }

    const pdfBytes = await pdf.save()
    return Buffer.from(pdfBytes)
  }

  /**
   * Wrap text to fit within width
   */
  private wrapText(text: string, maxWidth: number, fontSize: number): string[] {
    // Simple word wrapping (in production, use a proper text measurement library)
    const words = text.split(' ')
    const lines: string[] = []
    let currentLine = ''

    for (const word of words) {
      const testLine = currentLine ? `${currentLine} ${word}` : word
      // Approximate width (Helvetica ~0.6 * fontSize per character)
      const estimatedWidth = testLine.length * fontSize * 0.6

      if (estimatedWidth > maxWidth && currentLine) {
        lines.push(currentLine)
        currentLine = word
      } else {
        currentLine = testLine
      }
    }

    if (currentLine) {
      lines.push(currentLine)
    }

    return lines
  }
}

