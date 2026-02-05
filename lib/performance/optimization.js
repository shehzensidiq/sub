import { log, performance as perfLogger } from '../logging/logger.js'
import { cache } from '../cache/cacheManager.js'

// Database query optimization
export class QueryOptimizer {
  constructor() {
    this.queryStats = new Map()
    this.slowQueryThreshold = 1000 // 1 second
  }

  // Monitor and log slow queries
  async executeWithMonitoring(queryName, queryFunction, context = {}) {
    const timer = perfLogger.startTimer(`Query: ${queryName}`)
    const startTime = Date.now()

    try {
      const result = await queryFunction()
      const duration = timer.end()

      // Log slow queries
      perfLogger.logSlowQuery(queryName, duration, this.slowQueryThreshold)

      // Update statistics
      this.updateQueryStats(queryName, duration, true)

      // Log context for analysis
      if (duration > this.slowQueryThreshold) {
        log.warn('Slow query detected', {
          queryName,
          duration: `${duration}ms`,
          context
        })
      }

      return result
    } catch (error) {
      const duration = Date.now() - startTime
      timer.end()
      
      // Update statistics for failed queries
      this.updateQueryStats(queryName, duration, false)
      
      log.error(`Query failed: ${queryName}`, error, { context, duration: `${duration}ms` })
      throw error
    }
  }

  updateQueryStats(queryName, duration, success) {
    if (!this.queryStats.has(queryName)) {
      this.queryStats.set(queryName, {
        count: 0,
        totalDuration: 0,
        avgDuration: 0,
        minDuration: Infinity,
        maxDuration: 0,
        successCount: 0,
        failureCount: 0
      })
    }

    const stats = this.queryStats.get(queryName)
    stats.count++
    stats.totalDuration += duration
    stats.avgDuration = stats.totalDuration / stats.count
    stats.minDuration = Math.min(stats.minDuration, duration)
    stats.maxDuration = Math.max(stats.maxDuration, duration)
    
    if (success) {
      stats.successCount++
    } else {
      stats.failureCount++
    }

    this.queryStats.set(queryName, stats)
  }

  getQueryStats() {
    return Object.fromEntries(this.queryStats)
  }

  // Reset statistics
  resetStats() {
    this.queryStats.clear()
  }
}

// Create singleton instance
export const queryOptimizer = new QueryOptimizer()

// Database connection pooling helper
export class ConnectionPoolManager {
  constructor() {
    this.pools = new Map()
    this.healthChecks = new Map()
  }

  // Monitor connection health
  async checkConnectionHealth(poolName, checkFunction) {
    try {
      const timer = perfLogger.startTimer(`Connection Health: ${poolName}`)
      await checkFunction()
      timer.end()

      this.healthChecks.set(poolName, {
        status: 'healthy',
        lastCheck: new Date().toISOString(),
        consecutiveFailures: 0
      })

      return true
    } catch (error) {
      const healthStatus = this.healthChecks.get(poolName) || { consecutiveFailures: 0 }
      healthStatus.consecutiveFailures++
      healthStatus.status = 'unhealthy'
      healthStatus.lastCheck = new Date().toISOString()
      healthStatus.lastError = error.message

      this.healthChecks.set(poolName, healthStatus)

      log.error(`Connection health check failed for ${poolName}`, error)
      return false
    }
  }

  getHealthStatus() {
    return Object.fromEntries(this.healthChecks)
  }
}

export const connectionPoolManager = new ConnectionPoolManager()

// Memory usage monitoring
export class MemoryMonitor {
  constructor() {
    this.memorySnapshots = []
    this.maxSnapshots = 100
    this.warningThreshold = 0.8 // 80% of available memory
  }

  takeSnapshot() {
    const usage = process.memoryUsage()
    const snapshot = {
      timestamp: new Date().toISOString(),
      heapUsed: usage.heapUsed,
      heapTotal: usage.heapTotal,
      external: usage.external,
      rss: usage.rss,
      arrayBuffers: usage.arrayBuffers || 0
    }

    this.memorySnapshots.push(snapshot)

    // Keep only the most recent snapshots
    if (this.memorySnapshots.length > this.maxSnapshots) {
      this.memorySnapshots = this.memorySnapshots.slice(-this.maxSnapshots)
    }

    // Check for memory warnings
    const heapUsageRatio = usage.heapUsed / usage.heapTotal
    if (heapUsageRatio > this.warningThreshold) {
      log.warn('High memory usage detected', {
        heapUsageRatio: (heapUsageRatio * 100).toFixed(2) + '%',
        heapUsed: this.formatBytes(usage.heapUsed),
        heapTotal: this.formatBytes(usage.heapTotal)
      })
    }

    return snapshot
  }

  getMemoryTrend() {
    if (this.memorySnapshots.length < 2) return null

    const recent = this.memorySnapshots.slice(-10) // Last 10 snapshots
    const trend = {
      samples: recent.length,
      averageHeapUsed: recent.reduce((sum, s) => sum + s.heapUsed, 0) / recent.length,
      peakHeapUsed: Math.max(...recent.map(s => s.heapUsed)),
      memoryGrowth: recent[recent.length - 1].heapUsed - recent[0].heapUsed
    }

    return trend
  }

  formatBytes(bytes) {
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    if (bytes === 0) return '0 Bytes'
    const i = Math.floor(Math.log(bytes) / Math.log(1024))
    return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i]
  }

  getReport() {
    const current = this.takeSnapshot()
    const trend = this.getMemoryTrend()
    
    return {
      current: {
        ...current,
        heapUsed: this.formatBytes(current.heapUsed),
        heapTotal: this.formatBytes(current.heapTotal),
        rss: this.formatBytes(current.rss)
      },
      trend,
      snapshots: this.memorySnapshots.slice(-5) // Last 5 snapshots
    }
  }
}

export const memoryMonitor = new MemoryMonitor()

// Request performance tracking
export class RequestPerformanceTracker {
  constructor() {
    this.requests = new Map()
    this.endpointStats = new Map()
    this.alertThresholds = {
      responseTime: 5000, // 5 seconds
      errorRate: 0.05,    // 5%
      throughput: 1000    // requests per minute
    }
  }

  startRequest(requestId, method, url, userId = null) {
    this.requests.set(requestId, {
      method,
      url,
      userId,
      startTime: Date.now(),
      startMemory: process.memoryUsage().heapUsed
    })
  }

  endRequest(requestId, statusCode, error = null) {
    const request = this.requests.get(requestId)
    if (!request) return

    const endTime = Date.now()
    const duration = endTime - request.startTime
    const endMemory = process.memoryUsage().heapUsed
    const memoryDelta = endMemory - request.startMemory

    const endpoint = `${request.method} ${request.url}`
    
    // Update endpoint statistics
    this.updateEndpointStats(endpoint, duration, statusCode, error, memoryDelta)

    // Check for performance alerts
    this.checkPerformanceAlerts(endpoint, duration, statusCode)

    // Clean up
    this.requests.delete(requestId)

    return {
      duration,
      statusCode,
      memoryDelta,
      endpoint
    }
  }

  updateEndpointStats(endpoint, duration, statusCode, error, memoryDelta) {
    if (!this.endpointStats.has(endpoint)) {
      this.endpointStats.set(endpoint, {
        requestCount: 0,
        totalDuration: 0,
        averageDuration: 0,
        minDuration: Infinity,
        maxDuration: 0,
        errorCount: 0,
        statusCodes: new Map(),
        memoryImpact: 0,
        lastRequest: null
      })
    }

    const stats = this.endpointStats.get(endpoint)
    stats.requestCount++
    stats.totalDuration += duration
    stats.averageDuration = stats.totalDuration / stats.requestCount
    stats.minDuration = Math.min(stats.minDuration, duration)
    stats.maxDuration = Math.max(stats.maxDuration, duration)
    stats.memoryImpact += memoryDelta
    stats.lastRequest = new Date().toISOString()

    if (error || statusCode >= 400) {
      stats.errorCount++
    }

    // Track status codes
    const currentCount = stats.statusCodes.get(statusCode) || 0
    stats.statusCodes.set(statusCode, currentCount + 1)

    this.endpointStats.set(endpoint, stats)
  }

  checkPerformanceAlerts(endpoint, duration, statusCode) {
    // Check response time
    if (duration > this.alertThresholds.responseTime) {
      log.warn('Slow response detected', {
        endpoint,
        duration: `${duration}ms`,
        threshold: `${this.alertThresholds.responseTime}ms`
      })
    }

    // Check error rate
    const stats = this.endpointStats.get(endpoint)
    if (stats && stats.requestCount >= 10) { // Only check after minimum requests
      const errorRate = stats.errorCount / stats.requestCount
      if (errorRate > this.alertThresholds.errorRate) {
        log.warn('High error rate detected', {
          endpoint,
          errorRate: `${(errorRate * 100).toFixed(2)}%`,
          threshold: `${(this.alertThresholds.errorRate * 100).toFixed(2)}%`
        })
      }
    }
  }

  getEndpointStats() {
    const stats = {}
    for (const [endpoint, data] of this.endpointStats.entries()) {
      stats[endpoint] = {
        ...data,
        errorRate: data.requestCount > 0 ? data.errorCount / data.requestCount : 0,
        averageMemoryImpact: data.requestCount > 0 ? data.memoryImpact / data.requestCount : 0,
        statusCodes: Object.fromEntries(data.statusCodes)
      }
    }
    return stats
  }

  getTopSlowestEndpoints(limit = 10) {
    return Array.from(this.endpointStats.entries())
      .map(([endpoint, stats]) => ({ endpoint, ...stats }))
      .sort((a, b) => b.averageDuration - a.averageDuration)
      .slice(0, limit)
  }
}

export const requestTracker = new RequestPerformanceTracker()

// Middleware for automatic performance tracking
export const performanceMiddleware = (req, res, next) => {
  const requestId = `req-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
  const method = req.method
  const url = req.url
  const userId = req.user?.id

  // Start tracking
  requestTracker.startRequest(requestId, method, url, userId)

  // Store request ID for later use
  req.requestId = requestId

  // Override res.end to capture response
  const originalEnd = res.end
  res.end = function(...args) {
    // End tracking
    requestTracker.endRequest(requestId, res.statusCode)
    
    originalEnd.apply(this, args)
  }

  next()
}

// Database performance helpers
export const dbPerformanceHelpers = {
  // Optimized aggregation pipeline builder
  buildOptimizedPipeline: (userId, filters = {}, options = {}) => {
    const pipeline = []

    // Always match user first (use index)
    pipeline.push({ $match: { userId } })

    // Add other filters
    if (Object.keys(filters).length > 0) {
      pipeline.push({ $match: filters })
    }

    // Add sorting (make sure there's an index)
    if (options.sort) {
      pipeline.push({ $sort: options.sort })
    }

    // Add pagination
    if (options.skip) {
      pipeline.push({ $skip: options.skip })
    }

    if (options.limit) {
      pipeline.push({ $limit: options.limit })
    }

    // Add projections last
    if (options.project) {
      pipeline.push({ $project: options.project })
    }

    return pipeline
  },

  // Batch operations helper
  createBatchOperation: (operations, batchSize = 100) => {
    const batches = []
    for (let i = 0; i < operations.length; i += batchSize) {
      batches.push(operations.slice(i, i + batchSize))
    }
    return batches
  },

  // Index suggestion analyzer
  analyzeQueryForIndexes: (queryPattern) => {
    const suggestions = []
    
    if (queryPattern.userId) {
      suggestions.push('Consider compound index: { userId: 1, ... }')
    }
    
    if (queryPattern.createdAt || queryPattern.updatedAt) {
      suggestions.push('Consider date-based index for time-series queries')
    }
    
    if (queryPattern.category && queryPattern.isActive) {
      suggestions.push('Consider compound index: { category: 1, isActive: 1 }')
    }
    
    return suggestions
  }
}

// React Query optimization helpers (for frontend)
export const reactQueryHelpers = {
  // Generate optimized query keys
  generateQueryKey: (entity, userId, filters = {}) => {
    const baseKey = [entity, userId]
    
    if (Object.keys(filters).length > 0) {
      // Sort filters to ensure consistent cache keys
      const sortedFilters = Object.keys(filters)
        .sort()
        .reduce((result, key) => {
          result[key] = filters[key]
          return result
        }, {})
      
      baseKey.push(sortedFilters)
    }
    
    return baseKey
  },

  // Stale-while-revalidate configuration
  getSWRConfig: (staleTime = 5 * 60 * 1000) => ({
    staleTime,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
    retry: (failureCount, error) => {
      // Don't retry on 4xx errors
      if (error.status >= 400 && error.status < 500) return false
      // Retry up to 3 times for other errors
      return failureCount < 3
    }
  }),

  // Prefetch suggestions
  getPrefetchSuggestions: (currentRoute, userData) => {
    const suggestions = []
    
    switch (currentRoute) {
      case 'dashboard':
        suggestions.push('subscriptions', 'analytics', 'notifications')
        break
      case 'subscriptions':
        suggestions.push('categories', 'budget-status')
        break
      case 'analytics':
        suggestions.push('trends', 'insights')
        break
    }
    
    return suggestions
  }
}

// Performance monitoring dashboard data
export const getPerformanceReport = () => {
  return {
    timestamp: new Date().toISOString(),
    memory: memoryMonitor.getReport(),
    requests: requestTracker.getEndpointStats(),
    queries: queryOptimizer.getQueryStats(),
    connections: connectionPoolManager.getHealthStatus(),
    slowestEndpoints: requestTracker.getTopSlowestEndpoints(5),
    systemInfo: {
      nodeVersion: process.version,
      platform: process.platform,
      uptime: process.uptime()
    }
  }
}

// Initialize performance monitoring
export const initializePerformanceMonitoring = () => {
  // Take memory snapshots every minute
  setInterval(() => {
    memoryMonitor.takeSnapshot()
  }, 60000)

  // Log performance summary every 5 minutes
  setInterval(() => {
    const report = getPerformanceReport()
    log.info('Performance Summary', {
      memoryUsage: report.memory.current.heapUsed,
      activeRequests: Object.keys(requestTracker.requests).length,
      totalQueries: Object.values(report.queries).reduce((sum, stat) => sum + stat.count, 0)
    })
  }, 5 * 60000)

  log.info('Performance monitoring initialized')
}

export default {
  queryOptimizer,
  connectionPoolManager,
  memoryMonitor,
  requestTracker,
  performanceMiddleware,
  dbPerformanceHelpers,
  reactQueryHelpers,
  getPerformanceReport,
  initializePerformanceMonitoring
}
