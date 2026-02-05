import { NextResponse } from 'next/server'
import connectDB from '@/lib/mongodb'
import Subscription from '@/lib/models/Subscription'
import { authenticateUser } from '@/lib/middleware/auth'
import { max } from 'date-fns'
import { parseDate, calculateNextBillingDate } from '@/lib/dateUtils'
import { convertToUTC, convertFromUTC, startOfDayInTimezone, getUserTimezone } from '@/lib/timezoneUtils'

/**
 * POST - Resume a canceled subscription
 * Sets status back to active, clears cancellation fields
 * Recalculates next billing date if needed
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

    // Check if subscription is canceled
    if (subscription.status !== 'canceled') {
      return NextResponse.json({
        success: true,
        message: 'Subscription is already active',
        subscription
      })
    }

    // Get the timezone (use user timezone or default if not specified)
    const timezone = subscription.timezone || getUserTimezone()
    
    // Current time 
    const now = new Date()
    const todayStart = startOfDayInTimezone(now, timezone)
    
    // Check if cancelEffectiveDate has already passed
    if (subscription.cancelEffectiveDate) {
      const effectiveDate = parseDate(subscription.cancelEffectiveDate, timezone)
      if (effectiveDate && effectiveDate < now) {
        return NextResponse.json({
          success: false,
          message: 'Subscription cannot be resumed as the cancellation effective date has already passed',
        }, { status: 400 })
      }
    }
    
    // Get the current period start (either the start date or previous billing date)
    let currentPeriodStart = parseDate(subscription.startDate, timezone)
    
    if (subscription.nextBillingDate) {
      const nextBillingDate = parseDate(subscription.nextBillingDate, timezone)
      
      // This is an approximation - in a real system, you'd store the actual period start
      currentPeriodStart = calculatePreviousBillingDate(nextBillingDate, subscription.billingCycle, timezone)
    }
    
    // Calculate new next billing date from max(todayStart, currentPeriodStart)
    // This ensures we don't generate billings for past dates
    const startPoint = currentPeriodStart ? max([todayStart, currentPeriodStart]) : todayStart
    const nextBillingDate = calculateNextBillingDate(startPoint, subscription.billingCycle, timezone)

    // Update subscription
    subscription.status = 'active'
    subscription.canceledAt = null
    subscription.cancelEffectiveDate = null
    subscription.cancelReason = null
    subscription.nextBillingDate = nextBillingDate
    
    // Add resume event
    subscription.events = subscription.events || []
    subscription.events.push({
      type: 'RESUMED',
      at: now,
      meta: {
        resumedBy: user._id,
        newNextBillingDate: nextBillingDate
      }
    })

    // Save changes
    await subscription.save()

    return NextResponse.json({
      success: true,
      message: 'Subscription resumed successfully',
      subscription
    })

  } catch (error) {
    console.error('Error resuming subscription:', error)
    return NextResponse.json({
      success: false,
      message: 'Internal server error',
      error: error.message
    }, { status: 500 })
  }
}

// Helper function to calculate previous billing date
function calculatePreviousBillingDate(date, billingCycle, timezone) {
  if (!date) return null;
  
  const parsedDate = parseDate(date, timezone);
  if (!parsedDate) return null;
  
  switch (billingCycle) {
    case 'daily':
      return new Date(parsedDate.setDate(parsedDate.getDate() - 1));
    case 'weekly':
      return new Date(parsedDate.setDate(parsedDate.getDate() - 7));
    case 'monthly':
      return new Date(parsedDate.setMonth(parsedDate.getMonth() - 1));
    case 'quarterly':
      return new Date(parsedDate.setMonth(parsedDate.getMonth() - 3));
    case 'yearly':
      return new Date(parsedDate.setFullYear(parsedDate.getFullYear() - 1));
    default:
      return null;
  }
}
