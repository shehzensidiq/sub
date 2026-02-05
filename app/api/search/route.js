import { NextResponse } from 'next/server'
import { errorHandler, asyncHandler, successResponse, paginatedResponse } from '../../../lib/errors/errorHandler.js'
import { authenticateUser } from '../../../lib/middleware/auth.js'
import { search, buildSearchQuery } from '../../../lib/search/searchService.js'
import { trackUIEvents } from '../../../lib/monitoring/analytics.js'
import { withRateLimit } from '../../../lib/security/rateLimiter.js'

export const GET = withRateLimit(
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

    const url = new URL(req.url)
    const searchParams = Object.fromEntries(url.searchParams)

    try {
      // Build search query from parameters
      const query = buildSearchQuery(searchParams)

      // Perform search
      const results = await search.search(user.id, query)

      // Track search analytics
      trackUIEvents.search(
        user.id,
        query.query,
        {
          category: query.category,
          minCost: query.minCost,
          maxCost: query.maxCost,
          billingCycle: query.billingCycle,
          tags: query.tags
        },
        results.subscriptions.length
      )

      // Prepare response
      const responseData = {
        subscriptions: results.subscriptions,
        searchMeta: results.searchMeta || {},
        suggestions: results.suggestions || []
      }

      return NextResponse.json(
        paginatedResponse(
          responseData,
          results.pagination,
          'Search completed successfully'
        )
      )

    } catch (error) {
      // Track search errors
      trackUIEvents.errorEncountered(user.id, 'search_error', error.message, {
        searchParams
      })

      return errorHandler(error, req)
    }
  }),
  {
    windowMs: 60 * 1000, // 1 minute
    max: 100, // 100 searches per minute
    message: 'Too many search requests, please slow down.'
  }
)

// POST endpoint for advanced search with complex filters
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
    
    // Validate request body
    const {
      query = '',
      filters = {},
      sort = { by: 'relevance', order: 'desc' },
      pagination = { page: 1, limit: 20 },
      options = {}
    } = body

    try {
      // Build advanced search parameters
      const searchParams = {
        query,
        category: filters.category,
        minCost: filters.minCost,
        maxCost: filters.maxCost,
        billingCycle: filters.billingCycle,
        tags: filters.tags || [],
        isActive: filters.isActive ?? true,
        sortBy: sort.by,
        sortOrder: sort.order,
        page: pagination.page,
        limit: Math.min(pagination.limit, 100),
        includeInactive: options.includeInactive || false
      }

      // Add date range filters if provided
      if (filters.dateRange) {
        searchParams.dateRange = filters.dateRange
      }

      // Add cost range filters
      if (filters.costRange) {
        searchParams.minCost = filters.costRange.min
        searchParams.maxCost = filters.costRange.max
      }

      // Perform advanced search
      const results = await search.search(user.id, searchParams)

      // Track advanced search
      trackUIEvents.featureUsed(user.id, 'advanced_search', {
        hasQuery: !!query.trim(),
        filterCount: Object.keys(filters).length,
        sortBy: sort.by,
        resultCount: results.subscriptions.length
      })

      // Add search suggestions if no results
      let suggestions = []
      if (results.subscriptions.length === 0 && query.trim()) {
        suggestions = await search.suggestions(user.id, query.trim(), 5)
      }

      const responseData = {
        subscriptions: results.subscriptions,
        searchMeta: results.searchMeta || {},
        suggestions,
        appliedFilters: filters,
        searchOptions: options
      }

      return NextResponse.json(
        paginatedResponse(
          responseData,
          results.pagination,
          'Advanced search completed successfully'
        )
      )

    } catch (error) {
      trackUIEvents.errorEncountered(user.id, 'advanced_search_error', error.message, {
        filters,
        query
      })

      return errorHandler(error, req)
    }
  }),
  {
    windowMs: 60 * 1000,
    max: 50, // 50 advanced searches per minute
    message: 'Too many advanced search requests, please slow down.'
  }
)

// GET endpoint for search suggestions/autocomplete
export const suggestions = asyncHandler(async (req) => {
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
  const query = url.searchParams.get('q') || ''
  const limit = Math.min(parseInt(url.searchParams.get('limit') || '10'), 20)

  try {
    if (!query.trim()) {
      // Return popular searches if no query
      const popular = await search.popular(user.id, limit)
      
      return NextResponse.json(
        successResponse({
          suggestions: popular,
          type: 'popular'
        }, 'Popular searches retrieved')
      )
    }

    // Get autocomplete suggestions
    const suggestions = await search.suggestions(user.id, query.trim(), limit)

    // Track suggestion request
    trackUIEvents.featureUsed(user.id, 'search_suggestions', {
      query: query.substring(0, 50), // Limit for privacy
      suggestionCount: suggestions.length
    })

    return NextResponse.json(
      successResponse({
        suggestions,
        query: query.trim(),
        type: 'autocomplete'
      }, 'Search suggestions retrieved')
    )

  } catch (error) {
    return errorHandler(error, req)
  }
})

// Named export for suggestions endpoint
export { suggestions as suggestionHandler }
