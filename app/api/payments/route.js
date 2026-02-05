import { NextResponse } from 'next/server'
import connectDB from '@/lib/mongodb'
import Payment from '@/lib/models/Payment'
import { authenticateUser } from '@/lib/middleware/auth'

// GET - Fetch user's payment history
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

    // Parse query parameters
    const { searchParams } = new URL(request.url)
    const subscriptionId = searchParams.get('subscriptionId')
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')
    const limit = parseInt(searchParams.get('limit')) || 100
    const skip = parseInt(searchParams.get('skip')) || 0

    // Fetch payment history
    const payments = await Payment.getPaymentHistory(user._id, {
      subscriptionId,
      startDate,
      endDate,
      limit,
      skip
    })

    // Get total count for pagination
    const query = { userId: user._id }
    if (subscriptionId) query.subscriptionId = subscriptionId
    if (startDate || endDate) {
      query.paymentDate = {}
      if (startDate) query.paymentDate.$gte = new Date(startDate)
      if (endDate) query.paymentDate.$lte = new Date(endDate)
    }
    const totalCount = await Payment.countDocuments(query)

    return NextResponse.json({
      success: true,
      payments,
      pagination: {
        total: totalCount,
        limit,
        skip,
        hasMore: skip + payments.length < totalCount
      }
    })

  } catch (error) {
    console.error('Error fetching payment history:', error)
    return NextResponse.json({
      success: false,
      message: 'Internal server error'
    }, { status: 500 })
  }
}
