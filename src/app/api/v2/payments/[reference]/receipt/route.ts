/**
 * Payment Receipt Download API Route
 *
 * GET /api/v2/payments/[reference]/receipt - Download payment receipt as PDF
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { GetPaymentByReferenceQuery } from '@/application/payment'
import type { PaymentDTO } from '@/application/payment/dto/payment-dto'
import {
  requireAuth,
  handleError,
  validateParams,
} from '@/app/api/v2/_shared'
import { z } from 'zod'

// Path params schema
const paymentParamsSchema = z.object({
  reference: z.string().min(1, 'Payment reference is required'),
})

/**
 * GET /api/v2/payments/[reference]/receipt
 *
 * Generate and download payment receipt as PDF.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ reference: string }> }
) {
  try {
    const user = await requireAuth(req)
    const { reference } = validateParams(paymentParamsSchema, await params)

    const mediator = await getMediator()
    const result = await mediator.query(
      new GetPaymentByReferenceQuery(reference, user.id)
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    const payment = result.value as PaymentDTO

    // Only allow receipt download for successful payments
    if (payment.status !== 'success') {
      return new Response(
        JSON.stringify({
          success: false,
          error: {
            message: 'Receipt is only available for successful payments',
            code: 'RECEIPT_UNAVAILABLE',
          },
        }),
        {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        }
      )
    }

    // Generate receipt HTML
    const receiptHtml = generateReceiptHTML(payment)

    // For now, return HTML. In production, use a PDF library like puppeteer or pdfkit
    // TODO: Implement PDF generation using pdfkit or similar
    return new Response(receiptHtml, {
      headers: {
        'Content-Type': 'text/html',
        'Content-Disposition': `attachment; filename="receipt-${reference}.html"`,
      },
    })
  } catch (error) {
    return handleError(error)
  }
}

/**
 * Generate receipt HTML (temporary - should be PDF in production)
 */
function generateReceiptHTML(payment: {
  reference: string
  amountKobo: number
  email: string
  status: string
  paymentMethod?: string
  completedAt?: string
  initiatedAt: string
}): string {
  const amount = (payment.amountKobo / 100).toLocaleString('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: 0,
  })

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Payment Receipt - ${payment.reference}</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      max-width: 800px;
      margin: 40px auto;
      padding: 20px;
      color: #333;
    }
    .header {
      border-bottom: 2px solid #000;
      padding-bottom: 20px;
      margin-bottom: 30px;
    }
    .header h1 {
      margin: 0;
      font-size: 24px;
    }
    .receipt-details {
      margin: 30px 0;
    }
    .detail-row {
      display: flex;
      justify-content: space-between;
      padding: 10px 0;
      border-bottom: 1px solid #eee;
    }
    .detail-label {
      font-weight: 600;
      color: #666;
    }
    .amount {
      font-size: 32px;
      font-weight: bold;
      text-align: center;
      margin: 30px 0;
      padding: 20px;
      background: #f5f5f5;
      border-radius: 8px;
    }
    .footer {
      margin-top: 40px;
      padding-top: 20px;
      border-top: 1px solid #eee;
      font-size: 12px;
      color: #666;
      text-align: center;
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>Payment Receipt</h1>
    <p>Doculet Platform</p>
  </div>
  
  <div class="receipt-details">
    <div class="detail-row">
      <span class="detail-label">Reference:</span>
      <span>${payment.reference}</span>
    </div>
    <div class="detail-row">
      <span class="detail-label">Email:</span>
      <span>${payment.email}</span>
    </div>
    <div class="detail-row">
      <span class="detail-label">Payment Method:</span>
      <span>${payment.paymentMethod || 'N/A'}</span>
    </div>
    <div class="detail-row">
      <span class="detail-label">Date:</span>
      <span>${new Date(payment.completedAt || payment.initiatedAt).toLocaleString('en-NG')}</span>
    </div>
    <div class="detail-row">
      <span class="detail-label">Status:</span>
      <span>${payment.status.toUpperCase()}</span>
    </div>
  </div>
  
  <div class="amount">
    ${amount}
  </div>
  
  <div class="footer">
    <p>This is an official receipt for your payment.</p>
    <p>Generated on ${new Date().toLocaleString('en-NG')}</p>
  </div>
</body>
</html>
  `.trim()
}

