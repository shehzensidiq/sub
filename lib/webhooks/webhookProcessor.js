import crypto from 'crypto'
import { log } from '../logging/logger.js'
import { AppError } from '../errors/errorHandler.js'
import { Subscription } from '../models/Subscription.js'
import { trackSubscriptionEvents } from '../monitoring/analytics.js'
import { cache } from '../cache/cacheManager.js'

// Webhook verification utilities
export const webhookVerification = {
  // Stripe webhook signature verification
  verifyStripeSignature: (payload, signature, secret) => {
    try {
      const elements = signature.split(',')
      const signatureObj = elements.reduce((acc, element) => {
        const [key, value] = element.split('=')
        acc[key] = value
        return acc
      }, {})

      if (!signatureObj.t || !signatureObj.v1) {
        throw new Error('Invalid signature format')
      }

      const timestamp = signatureObj.t
      const expectedSignature = signatureObj.v1

      // Check timestamp (should be within 5 minutes)
      const currentTime = Math.floor(Date.now() / 1000)
      if (Math.abs(currentTime - parseInt(timestamp)) > 300) {
        throw new Error('Timestamp outside of tolerance')
      }

      // Verify signature
      const payloadString = timestamp + '.' + payload
      const computedSignature = crypto
        .createHmac('sha256', secret)
        .update(payloadString)
        .digest('hex')

      if (computedSignature !== expectedSignature) {
        throw new Error('Signature verification failed')
      }

      return true
    } catch (error) {
      log.error('Stripe webhook signature verification failed', error)
      return false
    }
  },

  // PayPal webhook signature verification
  verifyPayPalSignature: (payload, headers, webhookId, secret) => {
    try {
      const authAlgo = headers['PAYPAL-AUTH-ALGO']
      const transmission = headers['PAYPAL-TRANSMISSION-ID']
      const certId = headers['PAYPAL-CERT-ID']
      const signature = headers['PAYPAL-TRANSMISSION-SIG']
      const timestamp = headers['PAYPAL-TRANSMISSION-TIME']

      if (!authAlgo || !transmission || !certId || !signature || !timestamp) {
        throw new Error('Missing required headers')
      }

      // Create expected signature string
      const expectedString = `${authAlgo}|${transmission}|${certId}|${timestamp}|${webhookId}|${crypto.createHash('sha256').update(payload).digest('base64')}`

      // For production, you would verify against PayPal's public key
      // This is a simplified version
      const computedSignature = crypto
        .createHmac('sha256', secret)
        .update(expectedString)
        .digest('base64')

      return computedSignature === signature
    } catch (error) {
      log.error('PayPal webhook signature verification failed', error)
      return false
    }
  },

  // Generic HMAC signature verification
  verifyHmacSignature: (payload, signature, secret, algorithm = 'sha256') => {
    try {
      const computedSignature = crypto
        .createHmac(algorithm, secret)
        .update(payload)
        .digest('hex')

      const expectedSignature = signature.replace(/^sha256=/, '')
      
      return crypto.timingSafeEqual(
        Buffer.from(computedSignature),
        Buffer.from(expectedSignature)
      )
    } catch (error) {
      log.error('HMAC signature verification failed', error)
      return false
    }
  }
}

// Webhook handlers for different services
export const webhookHandlers = {
  // Stripe webhook handler
  stripe: async (event) => {
    try {
      log.info('Processing Stripe webhook', { type: event.type, id: event.id })

      switch (event.type) {
        case 'invoice.payment_succeeded':
          await handleStripePaymentSuccess(event.data.object)
          break

        case 'invoice.payment_failed':
          await handleStripePaymentFailed(event.data.object)
          break

        case 'customer.subscription.updated':
          await handleStripeSubscriptionUpdated(event.data.object)
          break

        case 'customer.subscription.deleted':
          await handleStripeSubscriptionCanceled(event.data.object)
          break

        case 'invoice.upcoming':
          await handleStripeUpcomingInvoice(event.data.object)
          break

        default:
          log.info('Unhandled Stripe webhook event type', { type: event.type })
      }

      return { success: true, processed: true }
    } catch (error) {
      log.error('Error processing Stripe webhook', error, { eventType: event.type, eventId: event.id })
      throw new AppError('Failed to process Stripe webhook', 500)
    }
  },

  // PayPal webhook handler
  paypal: async (event) => {
    try {
      log.info('Processing PayPal webhook', { event_type: event.event_type, id: event.id })

      switch (event.event_type) {
        case 'BILLING.SUBSCRIPTION.ACTIVATED':
          await handlePayPalSubscriptionActivated(event.resource)
          break

        case 'BILLING.SUBSCRIPTION.CANCELLED':
          await handlePayPalSubscriptionCanceled(event.resource)
          break

        case 'PAYMENT.SALE.COMPLETED':
          await handlePayPalPaymentCompleted(event.resource)
          break

        case 'PAYMENT.SALE.DENIED':
          await handlePayPalPaymentFailed(event.resource)
          break

        default:
          log.info('Unhandled PayPal webhook event type', { type: event.event_type })
      }

      return { success: true, processed: true }
    } catch (error) {
      log.error('Error processing PayPal webhook', error, { eventType: event.event_type, eventId: event.id })
      throw new AppError('Failed to process PayPal webhook', 500)
    }
  },

  // Apple App Store webhook handler
  appStore: async (notification) => {
    try {
      log.info('Processing App Store webhook', { 
        notificationType: notification.notificationType,
        subtype: notification.subtype 
      })

      switch (notification.notificationType) {
        case 'DID_RENEW':
          await handleAppStoreRenewal(notification)
          break

        case 'DID_FAIL_TO_RENEW':
          await handleAppStoreFailedRenewal(notification)
          break

        case 'DID_CANCEL':
          await handleAppStoreCancellation(notification)
          break

        case 'EXPIRED':
          await handleAppStoreExpiration(notification)
          break

        default:
          log.info('Unhandled App Store webhook notification type', { 
            type: notification.notificationType 
          })
      }

      return { success: true, processed: true }
    } catch (error) {
      log.error('Error processing App Store webhook', error, { 
        notificationType: notification.notificationType 
      })
      throw new AppError('Failed to process App Store webhook', 500)
    }
  },

  // Google Play webhook handler
  googlePlay: async (message) => {
    try {
      const data = JSON.parse(Buffer.from(message.data, 'base64').toString())
      
      log.info('Processing Google Play webhook', { 
        packageName: data.packageName,
        notificationType: data.notificationType 
      })

      switch (data.notificationType) {
        case 1: // SUBSCRIPTION_RECOVERED
          await handleGooglePlaySubscriptionRecovered(data)
          break

        case 2: // SUBSCRIPTION_RENEWED
          await handleGooglePlaySubscriptionRenewed(data)
          break

        case 3: // SUBSCRIPTION_CANCELED
          await handleGooglePlaySubscriptionCanceled(data)
          break

        case 4: // SUBSCRIPTION_PURCHASED
          await handleGooglePlaySubscriptionPurchased(data)
          break

        case 12: // SUBSCRIPTION_EXPIRED
          await handleGooglePlaySubscriptionExpired(data)
          break

        default:
          log.info('Unhandled Google Play webhook notification type', { 
            type: data.notificationType 
          })
      }

      return { success: true, processed: true }
    } catch (error) {
      log.error('Error processing Google Play webhook', error)
      throw new AppError('Failed to process Google Play webhook', 500)
    }
  }
}

// Individual webhook event handlers

// Stripe handlers
async function handleStripePaymentSuccess(invoice) {
  const subscriptionId = invoice.subscription
  const subscription = await Subscription.findOne({ 
    'externalIds.stripe': subscriptionId 
  })

  if (subscription) {
    // Update next billing date
    const periodEnd = new Date(invoice.period_end * 1000)
    subscription.nextBillingDate = periodEnd
    subscription.lastPaymentDate = new Date()
    subscription.lastPaymentAmount = invoice.amount_paid / 100 // Convert from cents
    await subscription.save()

    // Create success notification
    await Notification.create({
      userId: subscription.userId,
      type: 'payment_success',
      title: 'Payment Processed Successfully',
      message: `Your ${subscription.service.name} subscription has been renewed for $${(invoice.amount_paid / 100).toFixed(2)}.`,
      metadata: {
        subscriptionId: subscription._id,
        amount: invoice.amount_paid / 100,
        invoiceId: invoice.id
      }
    })

    // Track analytics
    trackSubscriptionEvents.paymentProcessed(
      subscription.userId,
      subscription._id,
      invoice.amount_paid / 100,
      invoice.currency.toUpperCase(),
      'success'
    )

    // Invalidate caches
    await cache.subscriptions.invalidateUser(subscription.userId)

    log.info('Stripe payment success processed', {
      subscriptionId: subscription._id,
      amount: invoice.amount_paid / 100,
      currency: invoice.currency
    })
  }
}

async function handleStripePaymentFailed(invoice) {
  const subscriptionId = invoice.subscription
  const subscription = await Subscription.findOne({ 
    'externalIds.stripe': subscriptionId 
  })

  if (subscription) {
    // Create failure notification
    await Notification.create({
      userId: subscription.userId,
      type: 'payment_failed',
      title: 'Payment Failed',
      message: `Payment for your ${subscription.service.name} subscription failed. Please update your payment method.`,
      priority: 'high',
      metadata: {
        subscriptionId: subscription._id,
        failureReason: invoice.last_finalization_error?.message,
        invoiceId: invoice.id
      }
    })

    // Track analytics
    trackSubscriptionEvents.paymentFailed(
      subscription.userId,
      subscription._id,
      invoice.amount_due / 100,
      invoice.currency.toUpperCase(),
      invoice.last_finalization_error?.message || 'Unknown error'
    )

    log.warn('Stripe payment failure processed', {
      subscriptionId: subscription._id,
      reason: invoice.last_finalization_error?.message
    })
  }
}

async function handleStripeSubscriptionUpdated(stripeSubscription) {
  const subscription = await Subscription.findOne({ 
    'externalIds.stripe': stripeSubscription.id 
  })

  if (subscription) {
    // Update subscription details
    const updates = {}
    
    if (stripeSubscription.cancel_at_period_end && !subscription.cancelAtPeriodEnd) {
      updates.cancelAtPeriodEnd = true
      updates.cancellationDate = new Date(stripeSubscription.current_period_end * 1000)
    }

    if (!stripeSubscription.cancel_at_period_end && subscription.cancelAtPeriodEnd) {
      updates.cancelAtPeriodEnd = false
      updates.cancellationDate = null
    }

    if (Object.keys(updates).length > 0) {
      await Subscription.updateOne({ _id: subscription._id }, updates)

      // Create notification for cancellation
      if (updates.cancelAtPeriodEnd) {
        await Notification.create({
          userId: subscription.userId,
          type: 'subscription_canceling',
          title: 'Subscription Canceling',
          message: `Your ${subscription.service.name} subscription will be canceled at the end of the current billing period.`,
          metadata: {
            subscriptionId: subscription._id,
            cancellationDate: updates.cancellationDate
          }
        })
      }

      // Invalidate caches
      await cache.subscriptions.invalidateUser(subscription.userId)
    }
  }
}

async function handleStripeSubscriptionCanceled(stripeSubscription) {
  const subscription = await Subscription.findOne({ 
    'externalIds.stripe': stripeSubscription.id 
  })

  if (subscription) {
    subscription.isActive = false
    subscription.canceledAt = new Date()
    await subscription.save()

    // Create cancellation notification
    await Notification.create({
      userId: subscription.userId,
      type: 'subscription_canceled',
      title: 'Subscription Canceled',
      message: `Your ${subscription.service.name} subscription has been canceled.`,
      metadata: {
        subscriptionId: subscription._id,
        canceledAt: new Date()
      }
    })

    // Track analytics
    trackSubscriptionEvents.deleted(subscription.userId, subscription)

    // Invalidate caches
    await cache.subscriptions.invalidateUser(subscription.userId)

    log.info('Stripe subscription canceled', {
      subscriptionId: subscription._id,
      serviceName: subscription.service.name
    })
  }
}

async function handleStripeUpcomingInvoice(invoice) {
  const subscriptionId = invoice.subscription
  const subscription = await Subscription.findOne({ 
    'externalIds.stripe': subscriptionId 
  })

  if (subscription && subscription.reminderEnabled) {
    const dueDate = new Date(invoice.period_end * 1000)
    const daysUntilDue = Math.ceil((dueDate - new Date()) / (1000 * 60 * 60 * 24))

    // Create upcoming payment reminder
    await Notification.create({
      userId: subscription.userId,
      type: 'subscription_due',
      title: 'Upcoming Payment',
      message: `Your ${subscription.service.name} subscription will be charged $${(invoice.amount_due / 100).toFixed(2)} in ${daysUntilDue} days.`,
      scheduledFor: new Date(Date.now() + 24 * 60 * 60 * 1000), // Send tomorrow
      metadata: {
        subscriptionId: subscription._id,
        amount: invoice.amount_due / 100,
        dueDate,
        daysUntilDue
      }
    })

    // Track analytics
    trackSubscriptionEvents.reminderSent(
      subscription.userId,
      subscription._id,
      'upcoming_payment',
      daysUntilDue
    )
  }
}

// PayPal handlers (similar pattern)
async function handlePayPalSubscriptionActivated(resource) {
  // Implementation for PayPal subscription activation
  log.info('PayPal subscription activated', { subscriptionId: resource.id })
}

async function handlePayPalSubscriptionCanceled(resource) {
  // Implementation for PayPal subscription cancellation
  log.info('PayPal subscription canceled', { subscriptionId: resource.id })
}

async function handlePayPalPaymentCompleted(resource) {
  // Implementation for PayPal payment completion
  log.info('PayPal payment completed', { paymentId: resource.id })
}

async function handlePayPalPaymentFailed(resource) {
  // Implementation for PayPal payment failure
  log.info('PayPal payment failed', { paymentId: resource.id })
}

// App Store handlers
async function handleAppStoreRenewal(notification) {
  log.info('App Store renewal processed', { 
    originalTransactionId: notification.data?.unified_receipt?.latest_receipt_info?.[0]?.original_transaction_id 
  })
}

async function handleAppStoreFailedRenewal(notification) {
  log.info('App Store renewal failed', { 
    originalTransactionId: notification.data?.unified_receipt?.latest_receipt_info?.[0]?.original_transaction_id 
  })
}

async function handleAppStoreCancellation(notification) {
  log.info('App Store subscription canceled', { 
    originalTransactionId: notification.data?.unified_receipt?.latest_receipt_info?.[0]?.original_transaction_id 
  })
}

async function handleAppStoreExpiration(notification) {
  log.info('App Store subscription expired', { 
    originalTransactionId: notification.data?.unified_receipt?.latest_receipt_info?.[0]?.original_transaction_id 
  })
}

// Google Play handlers
async function handleGooglePlaySubscriptionRecovered(data) {
  log.info('Google Play subscription recovered', { 
    subscriptionId: data.subscriptionNotification?.subscriptionId 
  })
}

async function handleGooglePlaySubscriptionRenewed(data) {
  log.info('Google Play subscription renewed', { 
    subscriptionId: data.subscriptionNotification?.subscriptionId 
  })
}

async function handleGooglePlaySubscriptionCanceled(data) {
  log.info('Google Play subscription canceled', { 
    subscriptionId: data.subscriptionNotification?.subscriptionId 
  })
}

async function handleGooglePlaySubscriptionPurchased(data) {
  log.info('Google Play subscription purchased', { 
    subscriptionId: data.subscriptionNotification?.subscriptionId 
  })
}

async function handleGooglePlaySubscriptionExpired(data) {
  log.info('Google Play subscription expired', { 
    subscriptionId: data.subscriptionNotification?.subscriptionId 
  })
}

// Webhook processing queue for reliability
class WebhookQueue {
  constructor() {
    this.queue = []
    this.processing = false
    this.maxRetries = 3
    this.retryDelay = 5000 // 5 seconds
  }

  async add(webhookData) {
    this.queue.push({
      ...webhookData,
      id: crypto.randomUUID(),
      timestamp: new Date(),
      retries: 0
    })

    if (!this.processing) {
      this.process()
    }
  }

  async process() {
    this.processing = true

    while (this.queue.length > 0) {
      const webhook = this.queue.shift()

      try {
        await this.processWebhook(webhook)
        log.info('Webhook processed successfully', { 
          id: webhook.id, 
          provider: webhook.provider 
        })
      } catch (error) {
        webhook.retries++
        
        if (webhook.retries < this.maxRetries) {
          // Add back to queue for retry
          webhook.nextRetry = new Date(Date.now() + this.retryDelay * webhook.retries)
          this.queue.push(webhook)
          
          log.warn('Webhook processing failed, will retry', {
            id: webhook.id,
            retries: webhook.retries,
            nextRetry: webhook.nextRetry,
            error: error.message
          })
        } else {
          log.error('Webhook processing failed after max retries', error, {
            id: webhook.id,
            provider: webhook.provider,
            retries: webhook.retries
          })
        }
      }

      // Small delay between processing
      await new Promise(resolve => setTimeout(resolve, 100))
    }

    this.processing = false
  }

  async processWebhook(webhook) {
    const handler = webhookHandlers[webhook.provider]
    if (!handler) {
      throw new Error(`No handler found for provider: ${webhook.provider}`)
    }

    return handler(webhook.data)
  }
}

export const webhookQueue = new WebhookQueue()

// Main webhook processor
export const processWebhook = async (provider, data, signature = null, headers = {}) => {
  try {
    // Verify signature if provided
    if (signature) {
      let isValid = false
      
      switch (provider) {
        case 'stripe':
          isValid = webhookVerification.verifyStripeSignature(
            JSON.stringify(data),
            signature,
            process.env.STRIPE_WEBHOOK_SECRET
          )
          break
        
        case 'paypal':
          isValid = webhookVerification.verifyPayPalSignature(
            JSON.stringify(data),
            headers,
            process.env.PAYPAL_WEBHOOK_ID,
            process.env.PAYPAL_WEBHOOK_SECRET
          )
          break
        
        default:
          isValid = webhookVerification.verifyHmacSignature(
            JSON.stringify(data),
            signature,
            process.env[`${provider.toUpperCase()}_WEBHOOK_SECRET`]
          )
      }

      if (!isValid) {
        throw new AppError('Webhook signature verification failed', 401)
      }
    }

    // Add to processing queue
    await webhookQueue.add({
      provider,
      data,
      signature,
      headers
    })

    return { success: true, queued: true }
  } catch (error) {
    log.error('Webhook processing error', error, { provider })
    throw error
  }
}

export default {
  webhookVerification,
  webhookHandlers,
  webhookQueue,
  processWebhook
}
