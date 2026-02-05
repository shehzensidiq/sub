import { NextResponse } from 'next/server'
import { processWebhook } from '../../../../lib/webhooks/webhookProcessor.js'
import { errorHandler, asyncHandler } from '../../../../lib/errors/errorHandler.js'
import { log } from '../../../../lib/logging/logger.js'

export const POST = asyncHandler(async (req) => {
  try {
    const provider = req.nextUrl.searchParams.get('provider')
    
    if (!provider) {
      return NextResponse.json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Provider parameter is required'
        }
      }, { status: 400 })
    }

    // Get the raw body for signature verification
    const body = await req.text()
    let parsedBody

    try {
      parsedBody = JSON.parse(body)
    } catch (error) {
      return NextResponse.json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid JSON payload'
        }
      }, { status: 400 })
    }

    // Get signature from headers
    const signature = req.headers.get('stripe-signature') || 
                     req.headers.get('x-hub-signature-256') ||
                     req.headers.get('paypal-transmission-sig')

    // Get all headers for verification
    const headers = {}
    req.headers.forEach((value, key) => {
      headers[key.toUpperCase()] = value
    })

    // Log webhook received
    log.info('Webhook received', {
      provider,
      hasSignature: !!signature,
      bodySize: body.length,
      eventType: parsedBody.type || parsedBody.event_type || parsedBody.notificationType
    })

    // Process the webhook
    const result = await processWebhook(provider, parsedBody, signature, headers)

    return NextResponse.json({
      success: true,
      message: 'Webhook processed successfully',
      data: result
    }, { status: 200 })

  } catch (error) {
    log.error('Webhook processing failed', error, {
      url: req.url,
      method: req.method
    })

    // For webhooks, we should return 200 to prevent retries for non-recoverable errors
    if (error.statusCode === 401 || error.statusCode === 400) {
      return NextResponse.json({
        success: false,
        error: {
          code: error.errorCode || 'WEBHOOK_ERROR',
          message: error.message
        }
      }, { status: error.statusCode })
    }

    // For other errors, return 500 so the webhook provider will retry
    return NextResponse.json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Internal server error processing webhook'
      }
    }, { status: 500 })
  }
})

// Handle GET requests for webhook verification (some providers require this)
export const GET = asyncHandler(async (req) => {
  const challenge = req.nextUrl.searchParams.get('hub.challenge')
  const token = req.nextUrl.searchParams.get('hub.verify_token')
  
  // Facebook/Meta webhook verification
  if (challenge && token === process.env.WEBHOOK_VERIFY_TOKEN) {
    return new Response(challenge, { status: 200 })
  }

  return NextResponse.json({
    success: true,
    message: 'Webhook endpoint is active',
    timestamp: new Date().toISOString()
  }, { status: 200 })
})
