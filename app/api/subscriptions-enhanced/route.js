import { NextResponse } from 'next/server'
import { withRateLimit } from '../../../lib/security/rateLimiter.js'
import { validate, validationSchemas } from '../../../lib/security/validation.js'
import { errorHandler, asyncHandler, successResponse, paginatedResponse } from '../../../lib/errors/errorHandler.js'
import { performanceMiddleware } from '../../../lib/performance/optimization.js'
import { requestLogger } from '../../../lib/logging/logger.js'
import { cache, cacheMiddleware } from '../../../lib/cache/cacheManager.js'
import { search } from '../../../lib/search/searchService.js'
import { generateUserInsights } from '../../../lib/ai/insights.js'
import { trackSubscriptionEvents, trackUIEvents } from '../../../lib/monitoring/analytics.js'
import { Subscription } from '../../../lib/models/Subscription.js'
import { User } from '../../../lib/models/User.js'
import { authenticateUser } from '../../../lib/middleware/auth.js'

// Enhanced GET handler with caching, search, and analytics
export const GET = asyncHandler(async (req) => {
  const url = new URL(req.url)
  const searchParams = new URLSearchParams(url.search)
  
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

  // Validate query parameters
  const queryValidation = validate(validationSchemas.search)
  const validatedQuery = queryValidation(req, null, () => {})

  // Extract parameters
  const {
    query = '',
    category,
    minCost,
    maxCost,
    billingCycle,
    tags = [],
    isActive = true,
    sortBy = 'nextBillingDate',
    sortOrder = 'asc',
    page = 1,
    limit = 20,
    includeAnalytics = false,
    includeInsights = false
  } = Object.fromEntries(searchParams)

  try {
    // Check cache first
    const cacheKey = `subscriptions:${user.id}:${JSON.stringify(validatedQuery)}`
    const cachedData = await cache.subscriptions.getUserSubscriptions(user.id)
    
    let subscriptions, pagination

    if (query || category || minCost || maxCost || billingCycle?.length > 0) {
      // Use advanced search service
      const searchParams = {
        query,
        category,
        minCost: minCost ? parseFloat(minCost) : undefined,
        maxCost: maxCost ? parseFloat(maxCost) : undefined,
        billingCycle: billingCycle ? (Array.isArray(billingCycle) ? billingCycle : [billingCycle]) : undefined,
        tags: Array.isArray(tags) ? tags : (tags ? [tags] : []),
        isActive: isActive === 'true',
        sortBy,
        sortOrder,
        page: parseInt(page),
        limit: Math.min(parseInt(limit), 100)
      }

      const searchResults = await search.search(user.id, searchParams)
      subscriptions = searchResults.subscriptions
      pagination = searchResults.pagination

      // Track search analytics
      trackUIEvents.search(user.id, query, {
        category,
        minCost,
        maxCost,
        billingCycle
      }, subscriptions.length)
    } else {
      // Regular database query with optimized pipeline
      const skip = (parseInt(page) - 1) * parseInt(limit)
      const limitNum = Math.min(parseInt(limit), 100)

      const pipeline = [
        { $match: { userId: user.id, isActive: isActive === 'true' } },
        { $sort: { [sortBy]: sortOrder === 'asc' ? 1 : -1 } },
        {
          $facet: {
            data: [{ $skip: skip }, { $limit: limitNum }],
            count: [{ $count: 'total' }]
          }
        }
      ]

      const result = await Subscription.aggregate(pipeline)
      subscriptions = result[0].data
      const total = result[0].count[0]?.total || 0

      pagination = {
        page: parseInt(page),
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum)
      }

      // Cache the results
      await cache.subscriptions.setUserSubscriptions(user.id, subscriptions, 300) // 5 minutes
    }

    // Prepare response data
    const responseData = {
      subscriptions,
      pagination
    }

    // Include analytics if requested
    if (includeAnalytics === 'true') {
      const monthlyTotal = subscriptions.reduce((sum, sub) => {
        const monthlyCost = calculateMonthlyCost(sub)
        return sum + monthlyCost
      }, 0)

      const categoryBreakdown = subscriptions.reduce((acc, sub) => {
        const category = sub.service.category
        const cost = calculateMonthlyCost(sub)
        acc[category] = (acc[category] || 0) + cost
        return acc
      }, {})

      responseData.analytics = {
        totalMonthly: monthlyTotal,
        totalAnnual: monthlyTotal * 12,
        subscriptionCount: subscriptions.length,
        activeCount: subscriptions.filter(s => s.isActive).length,
        categoryBreakdown,
        averageCost: subscriptions.length > 0 ? monthlyTotal / subscriptions.length : 0
      }
    }

    // Include AI insights if requested
    if (includeInsights === 'true') {
      try {
        const insights = await generateUserInsights(user.id, subscriptions)
        responseData.insights = insights.slice(0, 5) // Top 5 insights
      } catch (error) {
        // Don't fail the request if insights generation fails
        console.error('Failed to generate insights:', error)
        responseData.insights = []
      }
    }

    // Track page view
    trackUIEvents.pageView(user.id, 'Subscriptions List', 'Dashboard')

    return NextResponse.json(
      paginatedResponse(responseData, pagination, 'Subscriptions retrieved successfully'),
      { status: 200 }
    )

  } catch (error) {
    return errorHandler(error, req)
  }
})

// Enhanced POST handler with validation and analytics
export const POST = withRateLimit(
  asyncHandler(async (req) => {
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

    // Parse and validate request body
    const body = await req.json()
    const validation = validate(validationSchemas.subscription.create)
    const validatedData = validation({ body }, null, () => {})

    // Check for duplicate service name for this user
    const existingSubscription = await Subscription.findOne({
      userId: user.id,
      'service.name': validatedData.serviceName,
      isActive: true
    })

    if (existingSubscription) {
      return NextResponse.json({
        success: false,
        error: {
          code: 'CONFLICT_ERROR',
          message: 'A subscription with this service name already exists'
        }
      }, { status: 409 })
    }

    try {
      // Create subscription document
      const subscriptionData = {
        userId: user.id,
        service: {
          id: validatedData.serviceName.toLowerCase().replace(/\s+/g, '-'),
          name: validatedData.serviceName,
          icon: validatedData.serviceName.toLowerCase(),
          color: generateServiceColor(validatedData.serviceName),
          category: validatedData.category
        },
        cost: validatedData.cost,
        billingCycle: validatedData.billingCycle,
        nextBillingDate: new Date(validatedData.nextBillingDate),
        description: validatedData.description || '',
        tags: validatedData.tags || [],
        isActive: validatedData.isActive ?? true,
        reminderEnabled: validatedData.reminderEnabled ?? true,
        createdAt: new Date(),
        updatedAt: new Date()
      }

      // Save to database
      const subscription = new Subscription(subscriptionData)
      await subscription.save()

      // Index in search service
      if (search.isAvailable()) {
        await search.indexSubscription(subscription)
      }

      // Invalidate user caches
      await cache.subscriptions.invalidateUser(user.id)
      await cache.analytics.invalidateUser(user.id)
      await cache.insights.invalidate(user.id)

      // Track analytics
      trackSubscriptionEvents.created(user.id, subscription)

      // Track user engagement
      trackUIEvents.featureUsed(user.id, 'subscription_creation', {
        category: validatedData.category,
        billingCycle: validatedData.billingCycle,
        hasDescription: !!validatedData.description,
        tagCount: validatedData.tags?.length || 0
      })

      return NextResponse.json(
        successResponse(subscription, 'Subscription created successfully'),
        { status: 201 }
      )

    } catch (error) {
      return errorHandler(error, req)
    }
  }),
  { 
    windowMs: 60 * 1000, // 1 minute
    max: 10, // 10 subscription creations per minute
    message: 'Too many subscription creations, please slow down.'
  }
)

// Enhanced PUT handler for bulk operations
export const PUT = withRateLimit(
  asyncHandler(async (req) => {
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
    const { operation, subscriptionIds, data } = body

    if (!operation || !subscriptionIds || !Array.isArray(subscriptionIds)) {
      return NextResponse.json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid bulk operation parameters'
        }
      }, { status: 400 })
    }

    try {
      let result

      switch (operation) {
        case 'delete':
          result = await Subscription.updateMany(
            { 
              _id: { $in: subscriptionIds },
              userId: user.id 
            },
            { 
              isActive: false,
              deletedAt: new Date()
            }
          )

          // Remove from search index
          if (search.isAvailable()) {
            for (const id of subscriptionIds) {
              await search.removeSubscription(id)
            }
          }

          trackUIEvents.featureUsed(user.id, 'bulk_delete', {
            count: subscriptionIds.length
          })
          break

        case 'update':
          if (!data || typeof data !== 'object') {
            return NextResponse.json({
              success: false,
              error: {
                code: 'VALIDATION_ERROR',
                message: 'Update data is required for bulk update operation'
              }
            }, { status: 400 })
          }

          result = await Subscription.updateMany(
            { 
              _id: { $in: subscriptionIds },
              userId: user.id 
            },
            { 
              ...data,
              updatedAt: new Date()
            }
          )

          trackUIEvents.featureUsed(user.id, 'bulk_update', {
            count: subscriptionIds.length,
            fields: Object.keys(data)
          })
          break

        case 'export':
          const subscriptions = await Subscription.find({
            _id: { $in: subscriptionIds },
            userId: user.id
          })

          trackUIEvents.dataExported(user.id, 'json', subscriptions.length)

          return NextResponse.json(
            successResponse(subscriptions, 'Subscriptions exported successfully'),
            { status: 200 }
          )

        default:
          return NextResponse.json({
            success: false,
            error: {
              code: 'VALIDATION_ERROR',
              message: `Unsupported bulk operation: ${operation}`
            }
          }, { status: 400 })
      }

      // Invalidate caches after modifications
      if (operation !== 'export') {
        await cache.subscriptions.invalidateUser(user.id)
        await cache.analytics.invalidateUser(user.id)
      }

      return NextResponse.json(
        successResponse(
          { 
            operation, 
            affected: result.modifiedCount,
            total: subscriptionIds.length
          },
          `Bulk ${operation} completed successfully`
        ),
        { status: 200 }
      )

    } catch (error) {
      return errorHandler(error, req)
    }
  }),
  { 
    windowMs: 60 * 1000,
    max: 5, // 5 bulk operations per minute
    message: 'Too many bulk operations, please slow down.'
  }
)

// Helper functions
function calculateMonthlyCost(subscription) {
  const { cost, billingCycle } = subscription
  const amount = cost?.amount || 0

  switch (billingCycle) {
    case 'weekly':
      return amount * 4.33
    case 'monthly':
      return amount
    case 'quarterly':
      return amount / 3
    case 'yearly':
      return amount / 12
    default:
      return amount
  }
}

function generateServiceColor(serviceName) {
  // Generate a consistent color based on service name
  const colors = [
    '#E50914', '#1DB954', '#FF0000', '#181717', '#000000',
    '#F24E1E', '#0061FF', '#4A154B', '#2D8CFF', '#00C4CC',
    '#0079BF', '#5865F2', '#FF0000', '#007AFF'
  ]
  
  let hash = 0
  for (let i = 0; i < serviceName.length; i++) {
    hash = serviceName.charCodeAt(i) + ((hash << 5) - hash)
  }
  
  return colors[Math.abs(hash) % colors.length]
}
