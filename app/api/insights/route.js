import { NextResponse } from 'next/server'
import { errorHandler, asyncHandler, successResponse } from '../../../lib/errors/errorHandler.js'
import { authenticateUser } from '../../../lib/middleware/auth.js'
import { generateUserInsights } from '../../../lib/ai/insights.js'
import { cache } from '../../../lib/cache/cacheManager.js'
import { trackUIEvents } from '../../../lib/monitoring/analytics.js'
import { Subscription } from '../../../lib/models/Subscription.js'
import { Budget } from '../../../lib/models/Budget.js'
import { Analytics } from '../../../lib/models/Analytics.js'

export const GET = asyncHandler(async (req) => {
  // Authenticate user
  const user = await authenticateUser(req)
  if (!user) {
    return NextResponse.json({
      success: false,
      error: {
        code: 'AUTHENTICATION_ERROR',
        message: 'Authentication required'
      }
    }, { status: 401 })
  }

  const url = new URL(req.url)
  const forceRefresh = url.searchParams.get('refresh') === 'true'
  const includeMetadata = url.searchParams.get('metadata') === 'true'

  try {
    // Check cache first (unless force refresh is requested)
    if (!forceRefresh) {
      const cachedInsights = await cache.insights.get(user.id)
      if (cachedInsights) {
        // Track cache hit
        trackUIEvents.featureUsed(user.id, 'insights_viewed', { 
          cached: true,
          insightCount: cachedInsights.length 
        })

        return NextResponse.json(
          successResponse({
            insights: cachedInsights,
            cached: true,
            generatedAt: cachedInsights.generatedAt || new Date().toISOString()
          }, 'Insights retrieved successfully (cached)')
        )
      }
    }

    // Fetch user data for analysis
    const [subscriptions, budgets, analytics] = await Promise.all([
      Subscription.find({ userId: user.id, isActive: true }),
      Budget.find({ userId: user.id, isActive: true }),
      Analytics.findOne({ userId: user.id })
    ])

    if (subscriptions.length === 0) {
      return NextResponse.json(
        successResponse({
          insights: [],
          message: 'Add some subscriptions to get personalized insights'
        }, 'No subscriptions found')
      )
    }

    // Generate insights
    const insights = await generateUserInsights(user.id, subscriptions, budgets, analytics)

    // Add metadata if requested
    const responseData = {
      insights,
      generatedAt: new Date().toISOString(),
      cached: false
    }

    if (includeMetadata) {
      responseData.metadata = {
        subscriptionCount: subscriptions.length,
        budgetCount: budgets.length,
        analysisCategories: [...new Set(insights.map(i => i.category))],
        priorityDistribution: insights.reduce((acc, insight) => {
          acc[insight.priority] = (acc[insight.priority] || 0) + 1
          return acc
        }, {}),
        totalPotentialSavings: insights
          .filter(i => i.impact?.savings)
          .reduce((sum, i) => sum + i.impact.savings, 0)
      }
    }

    // Track analytics
    trackUIEvents.featureUsed(user.id, 'insights_generated', {
      insightCount: insights.length,
      categories: [...new Set(insights.map(i => i.category))],
      priorities: [...new Set(insights.map(i => i.priority))],
      forceRefresh,
      includeMetadata
    })

    return NextResponse.json(
      successResponse(responseData, 'Insights generated successfully')
    )

  } catch (error) {
    return errorHandler(error, req)
  }
})

// POST endpoint for insight feedback and actions
export const POST = asyncHandler(async (req) => {
  const user = await authenticateUser(req)
  if (!user) {
    return NextResponse.json({
      success: false,
      error: {
        code: 'AUTHENTICATION_ERROR',
        message: 'Authentication required'
      }
    }, { status: 401 })
  }

  const body = await req.json()
  const { action, insightId, feedback, metadata } = body

  if (!action) {
    return NextResponse.json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Action is required'
      }
    }, { status: 400 })
  }

  try {
    let result = {}

    switch (action) {
      case 'dismiss':
        // Track that user dismissed this insight
        trackUIEvents.featureUsed(user.id, 'insight_dismissed', {
          insightId,
          metadata
        })
        result = { dismissed: true }
        break

      case 'feedback':
        if (!feedback) {
          return NextResponse.json({
            success: false,
            error: {
              code: 'VALIDATION_ERROR',
              message: 'Feedback is required for feedback action'
            }
          }, { status: 400 })
        }

        // Track insight feedback
        trackUIEvents.featureUsed(user.id, 'insight_feedback', {
          insightId,
          feedback: feedback.rating,
          helpful: feedback.helpful,
          metadata
        })
        result = { feedbackRecorded: true }
        break

      case 'accept_recommendation':
        // Track that user accepted the recommendation
        trackUIEvents.featureUsed(user.id, 'insight_accepted', {
          insightId,
          metadata
        })

        // Invalidate insights cache to trigger regeneration
        await cache.insights.invalidate(user.id)
        
        result = { recommendationAccepted: true }
        break

      case 'refresh':
        // Force refresh insights
        await cache.insights.invalidate(user.id)
        
        trackUIEvents.featureUsed(user.id, 'insights_refresh_requested', {
          metadata
        })
        
        result = { refreshInitiated: true }
        break

      default:
        return NextResponse.json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: `Unsupported action: ${action}`
          }
        }, { status: 400 })
    }

    return NextResponse.json(
      successResponse(result, `Action '${action}' completed successfully`)
    )

  } catch (error) {
    return errorHandler(error, req)
  }
})

// DELETE endpoint to clear insight cache
export const DELETE = asyncHandler(async (req) => {
  const user = await authenticateUser(req)
  if (!user) {
    return NextResponse.json({
      success: false,
      error: {
        code: 'AUTHENTICATION_ERROR',
        message: 'Authentication required'
      }
    }, { status: 401 })
  }

  try {
    await cache.insights.invalidate(user.id)
    
    trackUIEvents.featureUsed(user.id, 'insights_cache_cleared')

    return NextResponse.json(
      successResponse({ cleared: true }, 'Insight cache cleared successfully')
    )

  } catch (error) {
    return errorHandler(error, req)
  }
})
