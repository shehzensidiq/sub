import { NextResponse } from 'next/server'
import connectDB from '@/lib/mongodb'
import Subscription from '@/lib/models/Subscription'
import { authenticateUser } from '@/lib/middleware/auth'

// POST - Unpause (resume) a subscription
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

    // Check if subscription is paused
    if (subscription.status !== 'paused') {
      return NextResponse.json({
        success: false,
        message: 'Subscription is not paused'
      }, { status: 400 })
    }

    // Update subscription status to active
    subscription.status = 'active'
    subscription.events = subscription.events || []
    subscription.events.push({
      type: 'RESUMED',
      at: new Date(),
      meta: {
        resumedBy: user._id
      }
    })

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
      message: 'Internal server error'
    }, { status: 500 })
  }
}
