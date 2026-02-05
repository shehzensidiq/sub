import { NextResponse } from 'next/server'
import { errorHandler, asyncHandler, successResponse } from '../../../../lib/errors/errorHandler.js'
import { authenticateUser } from '../../../../lib/middleware/auth.js'
import { analytics } from '../../../../lib/monitoring/analytics.js'
import { cache } from '../../../../lib/cache/cacheManager.js'
import { withRateLimit } from '../../../../lib/security/rateLimiter.js'
import { logger } from '../../../../lib/logging/logger.js'

// GET /api/analytics/dashboard - Main dashboard analytics
export const GET = withRateLimit(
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

    const url = new URL(req.url)
    const timeframe = url.searchParams.get('timeframe') || '7d'
    const includeDetails = url.searchParams.get('details') === 'true'

    try {
      // Check cache first
      const cacheKey = `analytics:dashboard:${user.id}:${timeframe}:${includeDetails}`
      let dashboardData = await cache.analytics.get(cacheKey)

      if (!dashboardData) {
        // Calculate timeframe dates
        const endDate = new Date()
        const startDate = new Date()
        
        switch (timeframe) {
          case '24h':
            startDate.setHours(startDate.getHours() - 24)
            break
          case '7d':
            startDate.setDate(startDate.getDate() - 7)
            break
          case '30d':
            startDate.setDate(startDate.getDate() - 30)
            break
          case '90d':
            startDate.setDate(startDate.getDate() - 90)
            break
          case '1y':
            startDate.setFullYear(startDate.getFullYear() - 1)
            break
          default:
            startDate.setDate(startDate.getDate() - 7)
        }

        // Gather analytics data
        const [
          overview,
          subscriptionTrends,
          costAnalysis,
          categoryBreakdown,
          usageStats
        ] = await Promise.all([
          analytics.getUserOverview(user.id, startDate, endDate),
          analytics.getSubscriptionTrends(user.id, startDate, endDate),
          analytics.getCostAnalysis(user.id, startDate, endDate),
          analytics.getCategoryBreakdown(user.id, startDate, endDate),
          analytics.getUsageStats(user.id, startDate, endDate)
        ])

        dashboardData = {
          overview,
          trends: {
            subscriptions: subscriptionTrends,
            costs: costAnalysis
          },
          breakdown: categoryBreakdown,
          usage: usageStats,
          timeframe,
          generatedAt: new Date().toISOString()
        }

        // Include detailed data if requested
        if (includeDetails) {
          const [recentActivity, alerts, recommendations] = await Promise.all([
            analytics.getRecentActivity(user.id, 20),
            analytics.getActiveAlerts(user.id),
            analytics.getRecommendations(user.id, 5)
          ])

          dashboardData.details = {
            recentActivity,
            alerts,
            recommendations
          }
        }

        // Cache for appropriate duration based on timeframe
        const cacheDuration = timeframe === '24h' ? 300 : 
                             timeframe === '7d' ? 900 : 
                             timeframe === '30d' ? 3600 : 7200
        
        await cache.analytics.set(cacheKey, dashboardData, cacheDuration)
      }

      // Track analytics access
      analytics.trackEvent(user.id, 'analytics_dashboard_viewed', {
        timeframe,
        includeDetails,
        dataSource: dashboardData ? 'cache' : 'database'
      })

      return NextResponse.json(
        successResponse(dashboardData, 'Dashboard analytics retrieved')
      )

    } catch (error) {
      logger.error('Dashboard analytics error', {
        userId: user.id,
        timeframe,
        includeDetails,
        error: error.message,
        stack: error.stack
      })

      return errorHandler(error, req)
    }
  }),
  {
    windowMs: 60 * 1000, // 1 minute
    max: 30, // 30 requests per minute for analytics
    message: 'Too many analytics requests, please slow down.'
  }
)

// POST /api/analytics/dashboard - Custom analytics query
export const POST = withRateLimit(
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
    const {
      metrics = ['overview', 'trends'],
      filters = {},
      dateRange,
      groupBy = 'day',
      compare = false
    } = body

    try {
      // Validate date range
      const startDate = dateRange?.start ? new Date(dateRange.start) : new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
      const endDate = dateRange?.end ? new Date(dateRange.end) : new Date()

      if (startDate >= endDate) {
        return NextResponse.json({
          success: false,
          error: {
            code: 'INVALID_DATE_RANGE',
            message: 'Start date must be before end date'
          }
        }, { status: 400 })
      }

      // Check cache for custom query
      const queryHash = Buffer.from(JSON.stringify({ metrics, filters, dateRange, groupBy })).toString('base64').substring(0, 16)
      const cacheKey = `analytics:custom:${user.id}:${queryHash}`
      
      let analyticsData = await cache.analytics.get(cacheKey)

      if (!analyticsData) {
        analyticsData = {}

        // Process requested metrics
        const promises = []

        if (metrics.includes('overview')) {
          promises.push(
            analytics.getUserOverview(user.id, startDate, endDate, filters)
              .then(data => ({ key: 'overview', data }))
          )
        }

        if (metrics.includes('trends')) {
          promises.push(
            analytics.getSubscriptionTrends(user.id, startDate, endDate, groupBy, filters)
              .then(data => ({ key: 'trends', data }))
          )
        }

        if (metrics.includes('costs')) {
          promises.push(
            analytics.getCostAnalysis(user.id, startDate, endDate, groupBy, filters)
              .then(data => ({ key: 'costs', data }))
          )
        }

        if (metrics.includes('categories')) {
          promises.push(
            analytics.getCategoryBreakdown(user.id, startDate, endDate, filters)
              .then(data => ({ key: 'categories', data }))
          )
        }

        if (metrics.includes('usage')) {
          promises.push(
            analytics.getUsageStats(user.id, startDate, endDate, filters)
              .then(data => ({ key: 'usage', data }))
          )
        }

        // Execute all metric queries
        const results = await Promise.all(promises)
        results.forEach(result => {
          analyticsData[result.key] = result.data
        })

        // Add comparison data if requested
        if (compare) {
          const compareStartDate = new Date(startDate.getTime() - (endDate.getTime() - startDate.getTime()))
          const compareEndDate = new Date(startDate)

          const comparePromises = metrics.map(metric => {
            switch (metric) {
              case 'overview':
                return analytics.getUserOverview(user.id, compareStartDate, compareEndDate, filters)
                  .then(data => ({ key: `${metric}_compare`, data }))
              case 'trends':
                return analytics.getSubscriptionTrends(user.id, compareStartDate, compareEndDate, groupBy, filters)
                  .then(data => ({ key: `${metric}_compare`, data }))
              case 'costs':
                return analytics.getCostAnalysis(user.id, compareStartDate, compareEndDate, groupBy, filters)
                  .then(data => ({ key: `${metric}_compare`, data }))
              default:
                return Promise.resolve({ key: `${metric}_compare`, data: null })
            }
          })

          const compareResults = await Promise.all(comparePromises)
          compareResults.forEach(result => {
            if (result.data) analyticsData[result.key] = result.data
          })
        }

        analyticsData.query = {
          metrics,
          filters,
          dateRange: { start: startDate, end: endDate },
          groupBy,
          compare
        }
        analyticsData.generatedAt = new Date().toISOString()

        // Cache custom analytics for 15 minutes
        await cache.analytics.set(cacheKey, analyticsData, 900)
      }

      // Track custom analytics query
      analytics.trackEvent(user.id, 'custom_analytics_query', {
        metrics,
        filterCount: Object.keys(filters).length,
        dateRangeDays: Math.ceil((endDate - startDate) / (24 * 60 * 60 * 1000)),
        groupBy,
        compare
      })

      return NextResponse.json(
        successResponse(analyticsData, 'Custom analytics retrieved')
      )

    } catch (error) {
      logger.error('Custom analytics error', {
        userId: user.id,
        metrics,
        filters,
        error: error.message,
        stack: error.stack
      })

      return errorHandler(error, req)
    }
  }),
  {
    windowMs: 60 * 1000,
    max: 20, // 20 custom queries per minute
    message: 'Too many custom analytics requests, please slow down.'
  }
)
