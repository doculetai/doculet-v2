/**
 * Invoice Generator
 *
 * Generates branded PDF invoices using the PDF branding service.
 */

import 'server-only'

import { PDFDocument, rgb } from 'pdf-lib'
import type { PDFBrandingSpec } from '@/domain/shared/branding/value-objects/pdf-branding'
import { PDFBrandingService } from '@/infrastructure/branding/pdf-branding-service'

export interface InvoiceData {
  invoiceNumber: string
  issueDate: string
  dueDate: string
  from: {
    name: string
    address: string
    email?: string
    phone?: string
  }
  to: {
    name: string
    address: string
    email?: string
    phone?: string
  }
  items: Array<{
    description: string
    quantity: number
    unitPrice: number
    total: number
  }>
  subtotal: number
  tax?: number
  total: number
  currency: string
  notes?: string
}

export class InvoiceGenerator {
  private readonly pdfBrandingService: PDFBrandingService

  constructor() {
    this.pdfBrandingService = new PDFBrandingService()
  }

  /**
   * Generate a branded invoice PDF
   */
  async generateInvoice(data: InvoiceData, branding: PDFBrandingSpec): Promise<Buffer> {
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

    // Invoice title and number
    page.drawText('INVOICE', {
      x: 40,
      y: yPosition,
      size: 32,
      font: helveticaBoldFont,
      color: rgb(primaryColor.r, primaryColor.g, primaryColor.b),
    })

    page.drawText(`Invoice #${data.invoiceNumber}`, {
      x: width - 200,
      y: yPosition,
      size: 14,
      font: helveticaFont,
      color: rgb(secondaryColor.r, secondaryColor.g, secondaryColor.b),
    })

    yPosition -= 50

    // From and To addresses
    page.drawText('From:', {
      x: 40,
      y: yPosition,
      size: 12,
      font: helveticaBoldFont,
      color: rgb(primaryColor.r, primaryColor.g, primaryColor.b),
    })

    yPosition -= 20
    page.drawText(data.from.name, {
      x: 40,
      y: yPosition,
      size: 11,
      font: helveticaFont,
      color: rgb(secondaryColor.r, secondaryColor.g, secondaryColor.b),
    })
    yPosition -= 15
    page.drawText(data.from.address, {
      x: 40,
      y: yPosition,
      size: 10,
      font: helveticaFont,
      color: rgb(secondaryColor.r, secondaryColor.g, secondaryColor.b),
    })

    if (data.from.email) {
      yPosition -= 15
      page.drawText(data.from.email, {
        x: 40,
        y: yPosition,
        size: 10,
        font: helveticaFont,
        color: rgb(secondaryColor.r, secondaryColor.g, secondaryColor.b),
      })
    }

    // To address (right side)
    let toYPosition = height - 170
    page.drawText('To:', {
      x: width - 200,
      y: toYPosition,
      size: 12,
      font: helveticaBoldFont,
      color: rgb(primaryColor.r, primaryColor.g, primaryColor.b),
    })

    toYPosition -= 20
    page.drawText(data.to.name, {
      x: width - 200,
      y: toYPosition,
      size: 11,
      font: helveticaFont,
      color: rgb(secondaryColor.r, secondaryColor.g, secondaryColor.b),
    })
    toYPosition -= 15
    page.drawText(data.to.address, {
      x: width - 200,
      y: toYPosition,
      size: 10,
      font: helveticaFont,
      color: rgb(secondaryColor.r, secondaryColor.g, secondaryColor.b),
    })

    // Invoice details
    yPosition = height - 320
    page.drawText(`Issue Date: ${data.issueDate}`, {
      x: 40,
      y: yPosition,
      size: 10,
      font: helveticaFont,
      color: rgb(secondaryColor.r, secondaryColor.g, secondaryColor.b),
    })
    yPosition -= 15
    page.drawText(`Due Date: ${data.dueDate}`, {
      x: 40,
      y: yPosition,
      size: 10,
      font: helveticaFont,
      color: rgb(secondaryColor.r, secondaryColor.g, secondaryColor.b),
    })

    // Items table header
    yPosition = height - 380
    page.drawRectangle({
      x: 40,
      y: yPosition - 20,
      width: width - 80,
      height: 25,
      color: rgb(primaryColor.r, primaryColor.g, primaryColor.b),
      opacity: 0.1,
    })

    page.drawText('Description', {
      x: 50,
      y: yPosition - 5,
      size: 11,
      font: helveticaBoldFont,
      color: rgb(primaryColor.r, primaryColor.g, primaryColor.b),
    })
    page.drawText('Qty', {
      x: width - 300,
      y: yPosition - 5,
      size: 11,
      font: helveticaBoldFont,
      color: rgb(primaryColor.r, primaryColor.g, primaryColor.b),
    })
    page.drawText('Price', {
      x: width - 200,
      y: yPosition - 5,
      size: 11,
      font: helveticaBoldFont,
      color: rgb(primaryColor.r, primaryColor.g, primaryColor.b),
    })
    page.drawText('Total', {
      x: width - 100,
      y: yPosition - 5,
      size: 11,
      font: helveticaBoldFont,
      color: rgb(primaryColor.r, primaryColor.g, primaryColor.b),
    })

    yPosition -= 35

    // Items
    for (const item of data.items) {
      if (yPosition < 200) break

      page.drawText(item.description, {
        x: 50,
        y: yPosition,
        size: 10,
        font: helveticaFont,
        color: rgb(secondaryColor.r, secondaryColor.g, secondaryColor.b),
      })
      page.drawText(String(item.quantity), {
        x: width - 300,
        y: yPosition,
        size: 10,
        font: helveticaFont,
        color: rgb(secondaryColor.r, secondaryColor.g, secondaryColor.b),
      })
      page.drawText(`${data.currency} ${item.unitPrice.toFixed(2)}`, {
        x: width - 200,
        y: yPosition,
        size: 10,
        font: helveticaFont,
        color: rgb(secondaryColor.r, secondaryColor.g, secondaryColor.b),
      })
      page.drawText(`${data.currency} ${item.total.toFixed(2)}`, {
        x: width - 100,
        y: yPosition,
        size: 10,
        font: helveticaFont,
        color: rgb(secondaryColor.r, secondaryColor.g, secondaryColor.b),
      })

      yPosition -= 20
    }

    // Totals
    yPosition = 250
    page.drawText(`Subtotal: ${data.currency} ${data.subtotal.toFixed(2)}`, {
      x: width - 150,
      y: yPosition,
      size: 11,
      font: helveticaFont,
      color: rgb(secondaryColor.r, secondaryColor.g, secondaryColor.b),
    })

    if (data.tax) {
      yPosition -= 20
      page.drawText(`Tax: ${data.currency} ${data.tax.toFixed(2)}`, {
        x: width - 150,
        y: yPosition,
        size: 11,
        font: helveticaFont,
        color: rgb(secondaryColor.r, secondaryColor.g, secondaryColor.b),
      })
    }

    yPosition -= 30
    page.drawRectangle({
      x: width - 150,
      y: yPosition - 5,
      width: 110,
      height: 25,
      color: rgb(primaryColor.r, primaryColor.g, primaryColor.b),
      opacity: 0.1,
    })

    page.drawText(`Total: ${data.currency} ${data.total.toFixed(2)}`, {
      x: width - 150,
      y: yPosition,
      size: 14,
      font: helveticaBoldFont,
      color: rgb(primaryColor.r, primaryColor.g, primaryColor.b),
    })

    // Notes
    if (data.notes) {
      yPosition -= 50
      page.drawText('Notes:', {
        x: 40,
        y: yPosition,
        size: 11,
        font: helveticaBoldFont,
        color: rgb(primaryColor.r, primaryColor.g, primaryColor.b),
      })
      yPosition -= 20
      page.drawText(data.notes, {
        x: 40,
        y: yPosition,
        size: 10,
        font: helveticaFont,
        color: rgb(secondaryColor.r, secondaryColor.g, secondaryColor.b),
      })
    }

    const pdfBytes = await pdf.save()
    return Buffer.from(pdfBytes)
  }
}

