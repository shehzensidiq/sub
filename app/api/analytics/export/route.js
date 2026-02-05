import { NextResponse } from 'next/server'
import { errorHandler, asyncHandler, successResponse } from '../../../../lib/errors/errorHandler.js'
import { authenticateUser } from '../../../../lib/middleware/auth.js'
import { analytics } from '../../../../lib/monitoring/analytics.js'
import { logger } from '../../../../lib/logging/logger.js'
import { withRateLimit } from '../../../../lib/security/rateLimiter.js'

// POST /api/analytics/export - Export analytics data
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
      format = 'json', // json, csv, xlsx
      data = ['subscriptions', 'costs', 'usage'],
      dateRange,
      filters = {},
      includeMetadata = true
    } = body

    try {
      // Validate format
      if (!['json', 'csv', 'xlsx'].includes(format)) {
        return NextResponse.json({
          success: false,
          error: {
            code: 'INVALID_FORMAT',
            message: 'Format must be json, csv, or xlsx'
          }
        }, { status: 400 })
      }

      // Set default date range (last 30 days)
      const startDate = dateRange?.start ? new Date(dateRange.start) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
      const endDate = dateRange?.end ? new Date(dateRange.end) : new Date()

      // Validate date range
      if (startDate >= endDate) {
        return NextResponse.json({
          success: false,
          error: {
            code: 'INVALID_DATE_RANGE',
            message: 'Start date must be before end date'
          }
        }, { status: 400 })
      }

      // Check date range limit (1 year max)
      const maxDays = 365
      const daysDiff = Math.ceil((endDate - startDate) / (24 * 60 * 60 * 1000))
      if (daysDiff > maxDays) {
        return NextResponse.json({
          success: false,
          error: {
            code: 'DATE_RANGE_TOO_LARGE',
            message: `Date range cannot exceed ${maxDays} days`
          }
        }, { status: 400 })
      }

      // Generate export data
      const exportData = {}

      // Collect requested data
      const promises = []

      if (data.includes('subscriptions')) {
        promises.push(
          analytics.getSubscriptionExport(user.id, startDate, endDate, filters)
            .then(result => ({ key: 'subscriptions', data: result }))
        )
      }

      if (data.includes('costs')) {
        promises.push(
          analytics.getCostExport(user.id, startDate, endDate, filters)
            .then(result => ({ key: 'costs', data: result }))
        )
      }

      if (data.includes('usage')) {
        promises.push(
          analytics.getUsageExport(user.id, startDate, endDate, filters)
            .then(result => ({ key: 'usage', data: result }))
        )
      }

      if (data.includes('categories')) {
        promises.push(
          analytics.getCategoryExport(user.id, startDate, endDate, filters)
            .then(result => ({ key: 'categories', data: result }))
        )
      }

      if (data.includes('trends')) {
        promises.push(
          analytics.getTrendsExport(user.id, startDate, endDate, filters)
            .then(result => ({ key: 'trends', data: result }))
        )
      }

      const results = await Promise.all(promises)
      results.forEach(result => {
        exportData[result.key] = result.data
      })

      // Add metadata if requested
      if (includeMetadata) {
        exportData.metadata = {
          userId: user.id,
          userName: user.name || user.email,
          exportedAt: new Date().toISOString(),
          dateRange: {
            start: startDate.toISOString(),
            end: endDate.toISOString(),
            days: daysDiff
          },
          filters,
          format,
          dataTypes: data
        }
      }

      // Format data based on requested format
      let responseData
      let headers = {}

      switch (format) {
        case 'json':
          responseData = exportData
          headers['Content-Type'] = 'application/json'
          break

        case 'csv':
          // Convert to CSV format
          responseData = convertToCSV(exportData)
          headers['Content-Type'] = 'text/csv'
          headers['Content-Disposition'] = `attachment; filename="subscription-analytics-${new Date().toISOString().split('T')[0]}.csv"`
          break

        case 'xlsx':
          // For XLSX, we'll return JSON with instructions to client
          responseData = {
            data: exportData,
            format: 'xlsx',
            instructions: 'Use client-side library to convert to Excel format'
          }
          headers['Content-Type'] = 'application/json'
          break

        default:
          responseData = exportData
      }

      // Track export analytics
      analytics.trackEvent(user.id, 'analytics_export', {
        format,
        dataTypes: data,
        dateRangeDays: daysDiff,
        filterCount: Object.keys(filters).length,
        recordCount: Object.values(exportData).reduce((total, dataset) => {
          return total + (Array.isArray(dataset) ? dataset.length : 0)
        }, 0)
      })

      logger.info('Analytics export generated', {
        userId: user.id,
        format,
        dataTypes: data,
        dateRange: { start: startDate, end: endDate },
        recordCount: Object.keys(exportData).length
      })

      // Return response with appropriate headers
      const response = NextResponse.json(
        format === 'csv' 
          ? responseData 
          : successResponse(responseData, 'Analytics data exported successfully')
      )

      // Set headers
      Object.entries(headers).forEach(([key, value]) => {
        response.headers.set(key, value)
      })

      return response

    } catch (error) {
      logger.error('Analytics export error', {
        userId: user.id,
        format,
        data,
        dateRange,
        error: error.message,
        stack: error.stack
      })

      return errorHandler(error, req)
    }
  }),
  {
    windowMs: 5 * 60 * 1000, // 5 minutes
    max: 5, // 5 exports per 5 minutes
    message: 'Too many export requests, please wait before trying again.'
  }
)

// Helper function to convert data to CSV format
function convertToCSV(data) {
  let csv = ''
  
  Object.entries(data).forEach(([key, dataset]) => {
    if (key === 'metadata') return
    
    csv += `\n--- ${key.toUpperCase()} ---\n`
    
    if (Array.isArray(dataset) && dataset.length > 0) {
      // Get headers from first object
      const headers = Object.keys(dataset[0])
      csv += headers.join(',') + '\n'
      
      // Add data rows
      dataset.forEach(row => {
        const values = headers.map(header => {
          const value = row[header]
          // Escape commas and quotes in CSV
          if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
            return `"${value.replace(/"/g, '""')}"`
          }
          return value || ''
        })
        csv += values.join(',') + '\n'
      })
    } else if (typeof dataset === 'object') {
      // Handle object data
      Object.entries(dataset).forEach(([subkey, value]) => {
        csv += `${subkey},${value}\n`
      })
    }
    
    csv += '\n'
  })
  
  return csv
}
