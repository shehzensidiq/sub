import { NextResponse } from 'next/server'
import connectDB from '@/lib/mongodb'
import Subscription from '@/lib/models/Subscription'
import { authenticateUser } from '@/lib/middleware/auth'

// POST - Pause a subscription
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

    // Find subscription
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

    // Check if already paused
    if (subscription.status === 'paused') {
      return NextResponse.json({
        success: false,
        message: 'Subscription is already paused'
      }, { status: 400 })
    }

    // Check if subscription is canceled
    if (subscription.status === 'canceled' || subscription.status === 'expired') {
      return NextResponse.json({
        success: false,
        message: `Cannot pause a ${subscription.status} subscription`
      }, { status: 400 })
    }

    // Update subscription status to paused
    subscription.status = 'paused'
    subscription.events = subscription.events || []
    subscription.events.push({
      type: 'PAUSED',
      at: new Date(),
      meta: {
        pausedBy: user._id
      }
    })

    await subscription.save()

    return NextResponse.json({
      success: true,
      message: 'Subscription paused successfully',
      subscription
    })

  } catch (error) {
    console.error('Error pausing subscription:', error)
    return NextResponse.json({
      success: false,
      message: 'Internal server error'
    }, { status: 500 })
  }
}
