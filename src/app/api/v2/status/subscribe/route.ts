/**
 * Status Subscription API Endpoint
 *
 * POST /api/v2/status/subscribe - Subscribe to status updates
 * DELETE /api/v2/status/subscribe - Unsubscribe from status updates
 */

import { NextRequest, NextResponse } from 'next/server'
import { subscribe, unsubscribe, verifySubscriber } from '@/infrastructure/status'

export const dynamic = 'force-dynamic'

/**
 * POST /api/v2/status/subscribe
 *
 * Subscribe an email to status updates.
 *
 * Request body:
 * - email: string (required)
 * - verificationToken?: string (optional - if provided, verifies the subscription)
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()

    // If verification token is provided, verify the subscription
    if (body.verificationToken) {
      const verified = await verifySubscriber(body.verificationToken)

      if (!verified) {
        return NextResponse.json({ error: 'Invalid or expired verification token' }, { status: 400 })
      }

      return NextResponse.json({
        message: 'Email verified successfully',
        verified: true,
      })
    }

    // Otherwise, subscribe a new email
    if (!body.email || typeof body.email !== 'string') {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 })
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(body.email)) {
      return NextResponse.json({ error: 'Invalid email address' }, { status: 400 })
    }

    const result = await subscribe(body.email)

    if (!result.success) {
      return NextResponse.json({ error: 'Failed to subscribe' }, { status: 500 })
    }

    // In production, send verification email here
    // For now, we'll auto-verify in development
    if (process.env.NODE_ENV === 'development' && result.verificationToken) {
      await verifySubscriber(result.verificationToken)
      return NextResponse.json({
        message: 'Subscribed successfully (auto-verified in development)',
        verified: true,
      })
    }

    return NextResponse.json({
      message: 'Please check your email to verify your subscription',
      verified: false,
    })
  } catch (error) {
    console.error('[SubscribeAPI] Failed to subscribe', {
      error: error instanceof Error ? error.message : 'Unknown error',
    })

    return NextResponse.json({ error: 'Failed to subscribe' }, { status: 500 })
  }
}

/**
 * DELETE /api/v2/status/subscribe
 *
 * Unsubscribe from status updates.
 *
 * Query params:
 * - token: string (required - unsubscribe token)
 */
export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const token = searchParams.get('token')

    if (!token) {
      return NextResponse.json({ error: 'Unsubscribe token is required' }, { status: 400 })
    }

    const success = await unsubscribe(token)

    if (!success) {
      return NextResponse.json({ error: 'Invalid unsubscribe token or already unsubscribed' }, { status: 400 })
    }

    return NextResponse.json({
      message: 'Successfully unsubscribed from status updates',
    })
  } catch (error) {
    console.error('[SubscribeAPI] Failed to unsubscribe', {
      error: error instanceof Error ? error.message : 'Unknown error',
    })

    return NextResponse.json({ error: 'Failed to unsubscribe' }, { status: 500 })
  }
}
