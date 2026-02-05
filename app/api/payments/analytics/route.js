import { NextResponse } from 'next/server'
import connectDB from '@/lib/mongodb'
import Payment from '@/lib/models/Payment'
import { authenticateUser } from '@/lib/middleware/auth'

// GET - Fetch payment analytics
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
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')

    // Get overall payment analytics
    const analytics = await Payment.getPaymentAnalytics(user._id, {
      startDate,
      endDate
    })

    // Get payments by category
    const byCategory = await Payment.getPaymentsByCategory(user._id, {
      startDate,
      endDate
    })

    // Calculate on-time payment percentage
    const onTimePercentage = analytics.totalPayments > 0 
      ? (analytics.onTimePayments / analytics.totalPayments) * 100 
      : 0

    return NextResponse.json({
      success: true,
      analytics: {
        ...analytics,
        onTimePercentage: Math.round(onTimePercentage * 100) / 100
      },
      byCategory
    })

  } catch (error) {
    console.error('Error fetching payment analytics:', error)
    return NextResponse.json({
      success: false,
      message: 'Internal server error'
    }, { status: 500 })
  }
}
