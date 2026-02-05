import { NextResponse } from 'next/server'
import connectDB from '@/lib/mongodb'
import Subscription from '@/lib/models/Subscription'
import Category from '@/lib/models/Category'
import User from '@/lib/models/User'
import { authenticateUser } from '@/lib/middleware/auth'
import { calculateNextBillingDate, parseDate } from '@/lib/dateUtils'

// GET - Fetch user's subscriptions
export async function GET(request) {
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

    const subscriptions = await Subscription.find({ userId: user._id })
      .populate('category')
      .sort({ createdAt: -1 })

    return NextResponse.json({
      success: true,
      subscriptions
    })

  } catch (error) {
    console.error('Error fetching subscriptions:', error)
    return NextResponse.json({
      success: false,
      message: 'Internal server error'
    }, { status: 500 })
  }
}

// POST - Create new subscription
export async function POST(request) {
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

    const body = await request.json()
    const { serviceName, cost, currency, billingCycle, category, date, tags, serviceLogo, paymentUrl, trialDays } = body

    // Validate required fields
    if (!serviceName || !cost || !currency || !billingCycle || !date) {
      return NextResponse.json({
        success: false,
        message: 'Missing required fields'
      }, { status: 400 })
    }

    // Validate cost is a number (allow 0 for trial subscriptions)
    const numCost = parseFloat(cost)
    if (isNaN(numCost) || numCost < 0) {
      return NextResponse.json({
        success: false,
        message: 'Cost must be a valid number'
      }, { status: 400 })
    }

    // Find or create category
    let categoryDoc = null
    if (category) {
      // Try to find existing category by name
      categoryDoc = await Category.findOne({ 
        name: category, 
        $or: [{ isSystem: true }, { userId: user._id }]
      })
      
      // If not found, create a user category
      if (!categoryDoc) {
        categoryDoc = new Category({
          name: category,
          userId: user._id,
          isSystem: false
        })
        await categoryDoc.save()
      }
    }

    // Ensure consistent date handling with startOfDay
    const { startOfDay, addDays } = require('date-fns');
    const startDate = startOfDay(parseDate(date));
    
    // Calculate next billing date based on billing cycle
    let nextBillingDate
    let trialInfo = {}
    
    if (billingCycle === 'trial') {
      // For trial subscriptions, calculate end date based on trial days
      const trialDuration = parseInt(trialDays) || 7
      nextBillingDate = addDays(startDate, trialDuration)
      trialInfo = {
        trial: {
          isTrialActive: true,
          trialEndDate: nextBillingDate,
          trialDuration: trialDuration
        }
      }
    } else {
      nextBillingDate = calculateNextBillingDate(startDate, billingCycle)
    }

    const subscription = new Subscription({
      userId: user._id,
      serviceName: serviceName,
      serviceLogo: serviceLogo || '', // Save the icon URL
      paymentUrl: paymentUrl || null,
      cost: {
        amount: numCost,
        currency: currency
      },
      billingCycle,
      startDate: startDate,
      nextBillingDate: nextBillingDate,
      tags: tags || [],
      status: 'active',
      category: categoryDoc?._id,
      ...trialInfo
    })

    await subscription.save()

    // Populate the category for response
    await subscription.populate('category')

    return NextResponse.json({
      success: true,
      message: 'Subscription created successfully',
      subscription
    }, { status: 201 })

  } catch (error) {
    console.error('Error creating subscription:', error)
    return NextResponse.json({
      success: false,
      message: 'Internal server error'
    }, { status: 500 })
  }
}
