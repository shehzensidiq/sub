import { NextResponse } from 'next/server'
import connectDB from '@/lib/mongodb'
import Subscription from '@/lib/models/Subscription'
import Category from '@/lib/models/Category'
import { authenticateUser } from '@/lib/middleware/auth'
import { calculateNextBillingDate, parseDate } from '@/lib/dateUtils'

// PUT - Update subscription
export async function PUT(request, { params }) {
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
    const { serviceName, cost, currency, billingCycle, category, date, tags, serviceLogo, paymentUrl, trialDays } = body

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

    // Validate cost if provided (allow 0 for trial subscriptions)
    if (cost !== undefined) {
      const numCost = parseFloat(cost)
      if (isNaN(numCost) || numCost < 0) {
        return NextResponse.json({
          success: false,
          message: 'Cost must be a valid number'
        }, { status: 400 })
      }
      subscription.cost.amount = numCost
    }

    // Update fields
    if (serviceName) subscription.serviceName = serviceName
    if (currency) subscription.cost.currency = currency
    if (billingCycle) subscription.billingCycle = billingCycle
    if (serviceLogo !== undefined) subscription.serviceLogo = serviceLogo
    if (paymentUrl !== undefined) subscription.paymentUrl = paymentUrl
    if (category) {
      // Find or create category similar to POST endpoint
      let categoryDoc = await Category.findOne({ 
        name: category, 
        $or: [{ isSystem: true }, { userId: user._id }]
      })
      
      if (!categoryDoc) {
        categoryDoc = await Category.create({
          name: category,
          userId: user._id,
          isSystem: false
        })
      }
      subscription.category = categoryDoc._id
    }
    if (date) {
      // Ensure consistent date handling with startOfDay
      const { startOfDay, addDays } = require('date-fns');
      const newStartDate = startOfDay(parseDate(date))
      subscription.startDate = newStartDate
      
      // Handle trial billing cycle
      if (subscription.billingCycle === 'trial' || billingCycle === 'trial') {
        const trialDuration = parseInt(trialDays) || subscription.trial?.trialDuration || 7
        subscription.nextBillingDate = addDays(newStartDate, trialDuration)
        subscription.trial = {
          isTrialActive: true,
          trialEndDate: subscription.nextBillingDate,
          trialDuration: trialDuration
        }
      } else {
        subscription.nextBillingDate = calculateNextBillingDate(newStartDate, billingCycle || subscription.billingCycle)
        // Clear trial info if switching from trial to another cycle
        if (subscription.trial?.isTrialActive) {
          subscription.trial.isTrialActive = false
        }
      }
    }
    
    // Handle billing cycle change to trial without date change
    if (billingCycle === 'trial' && !date) {
      const { addDays } = require('date-fns');
      const trialDuration = parseInt(trialDays) || 7
      subscription.nextBillingDate = addDays(subscription.startDate, trialDuration)
      subscription.trial = {
        isTrialActive: true,
        trialEndDate: subscription.nextBillingDate,
        trialDuration: trialDuration
      }
    }
    
    if (tags) subscription.tags = tags

    subscription.updatedAt = new Date()
    await subscription.save()

    // Populate the category for response
    await subscription.populate('category')

    return NextResponse.json({
      success: true,
      message: 'Subscription updated successfully',
      subscription
    })

  } catch (error) {
    console.error('Error updating subscription:', error)
    return NextResponse.json({
      success: false,
      message: 'Internal server error'
    }, { status: 500 })
  }
}

// DELETE - Delete subscription (only cancelled subscriptions)
export async function DELETE(request, { params }) {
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

    // Find subscription first to check status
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

    // Only allow deletion of cancelled subscriptions
    if (subscription.status !== 'canceled') {
      return NextResponse.json({
        success: false,
        message: 'Only cancelled subscriptions can be deleted. Please cancel the subscription first.'
      }, { status: 400 })
    }

    // Delete the subscription
    await Subscription.findByIdAndDelete(id)

    return NextResponse.json({
      success: true,
      message: 'Subscription deleted successfully'
    })

  } catch (error) {
    console.error('Error deleting subscription:', error)
    return NextResponse.json({
      success: false,
      message: 'Internal server error'
    }, { status: 500 })
  }
}
