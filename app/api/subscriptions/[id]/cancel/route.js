import { NextResponse } from 'next/server'
import connectDB from '@/lib/mongodb'
import Subscription from '@/lib/models/Subscription'
import { authenticateUser } from '@/lib/middleware/auth'
import { parseDate, calculateNextBillingDate } from '@/lib/dateUtils'
import { convertToUTC, convertFromUTC, startOfDayInTimezone, getUserTimezone } from '@/lib/timezoneUtils'

/**
 * POST - Cancel a subscription
 * Supports:
 * - mode: IMMEDIATE or PERIOD_END
 * - cancelEffectiveDate: Optional specific date when cancellation should take effect
 * - cancelReason: Optional reason for cancellation
 */
export async function POST(request, { params }) {
  try {
    // Authenticate user
    const { user, error } = await authenticateUser(request)
    
    if (!user) {
      return NextResponse.json({
        success: false,
        message: error || 'Not authenticated'
      }, { status: 401 })
    }

    await connectDB()

    const { id } = params
    const body = await request.json()
    const { 
      mode, 
      cancelEffectiveDate = null, 
      cancelReason = null 
    } = body

    // Validate mode if provided
    if (mode && !['IMMEDIATE', 'PERIOD_END', 'CUSTOM'].includes(mode)) {
      return NextResponse.json({
        success: false,
        message: 'Invalid cancellation mode. Must be IMMEDIATE, PERIOD_END, or CUSTOM'
      }, { status: 400 })
    }

    // Find subscription and verify ownership
    const subscription = await Subscription.findOne({ 
      _id: id, 
      userId: user._id 
    })

    if (!subscription) {
      return NextResponse.json({
        success: false,
        message: 'Subscription not found'
      }, { status: 404 })
    }

    // Check if already canceled
    if (subscription.status === 'canceled') {
      return NextResponse.json({
        success: true,
        message: 'Subscription is already canceled',
        subscription
      })
    }

    // Get the timezone (use user timezone or default if not specified)
    const timezone = subscription.timezone || getUserTimezone()
    
    // Current time in UTC
    const now = new Date()
    
    // Determine the effective cancel date based on mode
    let effectiveDate

    if (mode === 'IMMEDIATE' || !mode) {
      // Start of today in subscription's timezone, then convert to UTC
      effectiveDate = startOfDayInTimezone(now, timezone)
    } else if (mode === 'PERIOD_END') {
      // PERIOD_END mode - use current period end (nextBillingDate)
      if (subscription.trial && subscription.trial.isTrialActive && subscription.trial.trialEndDate) {
        // If in trial, use trial end date
        effectiveDate = parseDate(subscription.trial.trialEndDate, timezone)
      } else {
        // Otherwise use next billing date
        effectiveDate = subscription.nextBillingDate 
          ? parseDate(subscription.nextBillingDate, timezone)
          : calculateNextBillingDate(subscription.startDate, subscription.billingCycle, timezone)
      }
    } else {
      // CUSTOM mode - use provided date
      if (!cancelEffectiveDate) {
        return NextResponse.json({
          success: false,
          message: 'cancelEffectiveDate is required when mode is CUSTOM'
        }, { status: 400 })
      }
      
      effectiveDate = parseDate(cancelEffectiveDate, timezone)
      
      if (!effectiveDate) {
        return NextResponse.json({
          success: false,
          message: 'Invalid cancelEffectiveDate format'
        }, { status: 400 })
      }
    }

    // Update subscription
    subscription.status = 'canceled'
    subscription.canceledAt = now
    subscription.cancelEffectiveDate = effectiveDate
    
    // Add cancel reason if provided
    if (cancelReason) {
      subscription.cancelReason = cancelReason
    }
    
    // Add event to history
    subscription.events = subscription.events || []
    subscription.events.push({
      type: 'CANCELED',
      at: now,
      meta: {
        mode: mode || 'IMMEDIATE',
        cancelEffectiveDate: effectiveDate,
        cancelReason: cancelReason
      }
    })

    // Save changes
    await subscription.save()

    return NextResponse.json({
      success: true,
      message: 'Subscription canceled successfully',
      subscription
    })

  } catch (error) {
    console.error('Error canceling subscription:', error)
    return NextResponse.json({
      success: false,
      message: 'Internal server error',
      error: error.message
    }, { status: 500 })
  }
}
