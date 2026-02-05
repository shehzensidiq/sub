import { NextResponse } from 'next/server'
import { errorHandler, asyncHandler, successResponse } from '../../../../lib/errors/errorHandler.js'
import { authenticateUser } from '../../../../lib/middleware/auth.js'
import { search } from '../../../../lib/search/searchService.js'
import { trackUIEvents } from '../../../../lib/monitoring/analytics.js'
import { withRateLimit } from '../../../../lib/security/rateLimiter.js'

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
    const query = url.searchParams.get('q') || ''
    const limit = Math.min(parseInt(url.searchParams.get('limit') || '10'), 20)
    const type = url.searchParams.get('type') || 'autocomplete'

    try {
      let results = []
      let responseType = type

      if (!query.trim()) {
        // Return popular searches if no query
        results = await search.popular(user.id, limit)
        responseType = 'popular'
      } else {
        switch (type) {
          case 'autocomplete':
            results = await search.suggestions(user.id, query.trim(), limit)
            break
          case 'similar':
            results = await search.similar(user.id, query.trim(), limit)
            break
          case 'trending':
            results = await search.trending(user.id, limit)
            break
          default:
            results = await search.suggestions(user.id, query.trim(), limit)
        }
      }

      // Track suggestion usage
      trackUIEvents.featureUsed(user.id, 'search_suggestions', {
        query: query.substring(0, 50),
        type: responseType,
        suggestionCount: results.length
      })

      return NextResponse.json(
        successResponse({
          suggestions: results,
          query: query.trim(),
          type: responseType,
          timestamp: new Date().toISOString()
        }, `${responseType} suggestions retrieved`)
      )

    } catch (error) {
      trackUIEvents.errorEncountered(user.id, 'suggestion_error', error.message, {
        query: query.substring(0, 50),
        type
      })

      return errorHandler(error, req)
    }
  }),
  {
    windowMs: 60 * 1000, // 1 minute
    max: 200, // 200 suggestion requests per minute (higher for autocomplete)
    message: 'Too many suggestion requests, please slow down.'
  }
)
