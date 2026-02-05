import { NextResponse } from 'next/server'
import connectDB from '@/lib/mongodb'
import Subscription from '@/lib/models/Subscription'
import Payment from '@/lib/models/Payment'
import { authenticateUser } from '@/lib/middleware/auth'
import { calculateNextBillingDate } from '@/lib/dateUtils'

// POST - Mark subscription as paid and record payment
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
      paymentDate = new Date(),
      paymentMethod = 'other',
      notes = ''
    } = body

    // Find subscription and verify ownership
    const subscription = await Subscription.findOne({ 
      _id: id, 
      userId: user._id 
    }).populate('category')

    if (!subscription) {
      return NextResponse.json({
        success: false,
        message: 'Subscription not found'
      }, { status: 404 })
    }

    // Check if subscription is active
    if (subscription.status !== 'active') {
      return NextResponse.json({
        success: false,
        message: 'Can only mark active subscriptions as paid'
      }, { status: 400 })
    }

    // Create payment record
    const payment = new Payment({
      userId: user._id,
      subscriptionId: subscription._id,
      amount: subscription.cost.amount,
      currency: subscription.cost.currency,
      paymentDate: new Date(paymentDate),
      dueDate: subscription.nextBillingDate,
      status: 'completed',
      paymentMethod,
      serviceName: subscription.serviceName,
      billingCycle: subscription.billingCycle,
      category: subscription.category?.name || 'Other',
      notes
    })

    await payment.save()

    // Update subscription's next billing date
    const currentNextBillingDate = subscription.nextBillingDate
    const newNextBillingDate = calculateNextBillingDate(
      currentNextBillingDate, 
      subscription.billingCycle
    )
    
    subscription.nextBillingDate = newNextBillingDate
    
    // Add event to subscription history
    subscription.events.push({
      type: 'RENEWED',
      at: new Date(),
      meta: {
        paymentId: payment._id,
        amount: payment.amount,
        currency: payment.currency,
        previousBillingDate: currentNextBillingDate
      }
    })

    await subscription.save()

    return NextResponse.json({
      success: true,
      message: 'Payment recorded successfully',
      payment: {
        _id: payment._id,
        amount: payment.amount,
        currency: payment.currency,
        paymentDate: payment.paymentDate,
        dueDate: payment.dueDate
      },
      subscription: {
        _id: subscription._id,
        nextBillingDate: subscription.nextBillingDate
      }
    }, { status: 201 })

  } catch (error) {
    console.error('Error recording payment:', error)
    return NextResponse.json({
      success: false,
      message: 'Internal server error',
      error: error.message
    }, { status: 500 })
  }
}
