import Redis from 'redis'
import { log } from '../logging/logger.js'
import { AppError } from '../errors/errorHandler.js'

class CacheManager {
  constructor() {
    this.redis = null
    this.memoryCache = new Map()
    this.isRedisAvailable = false
    this.defaultTTL = 300 // 5 minutes
  }

  async initialize() {
    try {
      if (process.env.REDIS_URL) {
        this.redis = Redis.createClient({
          url: process.env.REDIS_URL,
          retry_delay_on_failure: 5000,
          max_delay_between_failures: 30000,
          connect_timeout: 10000,
          lazyConnect: true
        })

        this.redis.on('error', (error) => {
          log.error('Redis connection error', error)
          this.isRedisAvailable = false
        })

        this.redis.on('connect', () => {
          log.info('Redis connected successfully')
          this.isRedisAvailable = true
        })

        this.redis.on('disconnect', () => {
          log.warn('Redis disconnected')
          this.isRedisAvailable = false
        })

        await this.redis.connect()
        this.isRedisAvailable = true
        log.info('Cache manager initialized with Redis')
      } else {
        log.info('Redis URL not provided, using memory cache only')
      }
    } catch (error) {
      log.error('Failed to initialize Redis, falling back to memory cache', error)
      this.isRedisAvailable = false
    }
  }

  // Generic get method
  async get(key) {
    try {
      if (this.isRedisAvailable && this.redis) {
        const result = await this.redis.get(key)
        return result ? JSON.parse(result) : null
      }

      // Fallback to memory cache
      const cached = this.memoryCache.get(key)
      if (cached && cached.expiry > Date.now()) {
        return cached.value
      }

      // Remove expired entry
      if (cached) {
        this.memoryCache.delete(key)
      }

      return null
    } catch (error) {
      log.error(`Cache get error for key: ${key}`, error)
      return null
    }
  }

  // Generic set method
  async set(key, value, ttl = this.defaultTTL) {
    try {
      if (this.isRedisAvailable && this.redis) {
        await this.redis.setEx(key, ttl, JSON.stringify(value))
        return true
      }

      // Fallback to memory cache
      this.memoryCache.set(key, {
        value,
        expiry: Date.now() + (ttl * 1000)
      })

      // Clean up memory cache if it gets too large
      if (this.memoryCache.size > 1000) {
        this.clearExpiredMemoryCache()
      }

      return true
    } catch (error) {
      log.error(`Cache set error for key: ${key}`, error)
      return false
    }
  }

  // Delete a specific key
  async delete(key) {
    try {
      if (this.isRedisAvailable && this.redis) {
        await this.redis.del(key)
      }
      
      this.memoryCache.delete(key)
      return true
    } catch (error) {
      log.error(`Cache delete error for key: ${key}`, error)
      return false
    }
  }

  // Delete keys matching a pattern
  async deletePattern(pattern) {
    try {
      if (this.isRedisAvailable && this.redis) {
        const keys = await this.redis.keys(pattern)
        if (keys.length > 0) {
          await this.redis.del(keys)
        }
      }

      // For memory cache, iterate and delete matching keys
      for (const key of this.memoryCache.keys()) {
        if (this.matchesPattern(key, pattern)) {
          this.memoryCache.delete(key)
        }
      }

      return true
    } catch (error) {
      log.error(`Cache delete pattern error for pattern: ${pattern}`, error)
      return false
    }
  }

  // Clear all cache
  async clear() {
    try {
      if (this.isRedisAvailable && this.redis) {
        await this.redis.flushDb()
      }
      
      this.memoryCache.clear()
      return true
    } catch (error) {
      log.error('Cache clear error', error)
      return false
    }
  }

  // Helper method to match patterns (simple glob-style)
  matchesPattern(key, pattern) {
    const regex = pattern.replace(/\*/g, '.*')
    return new RegExp(`^${regex}$`).test(key)
  }

  // Clean up expired entries from memory cache
  clearExpiredMemoryCache() {
    const now = Date.now()
    for (const [key, entry] of this.memoryCache.entries()) {
      if (entry.expiry <= now) {
        this.memoryCache.delete(key)
      }
    }
  }

  // Get cache statistics
  async getStats() {
    const stats = {
      isRedisAvailable: this.isRedisAvailable,
      memoryCache: {
        size: this.memoryCache.size,
        keys: Array.from(this.memoryCache.keys())
      }
    }

    if (this.isRedisAvailable && this.redis) {
      try {
        const info = await this.redis.info('memory')
        stats.redis = {
          connected: true,
          memory: info
        }
      } catch (error) {
        stats.redis = { connected: false, error: error.message }
      }
    }

    return stats
  }
}

// Create singleton instance
const cacheManager = new CacheManager()

// Cache key generators
export const cacheKeys = {
  user: (userId) => `user:${userId}`,
  userSubscriptions: (userId) => `subscriptions:${userId}`,
  subscription: (subscriptionId) => `subscription:${subscriptionId}`,
  userBudgets: (userId) => `budgets:${userId}`,
  userNotifications: (userId) => `notifications:${userId}`,
  analytics: (userId, period) => `analytics:${userId}:${period}`,
  searchResults: (userId, query, filters) => {
    const filterHash = Buffer.from(JSON.stringify(filters)).toString('base64').slice(0, 16)
    return `search:${userId}:${Buffer.from(query).toString('base64').slice(0, 16)}:${filterHash}`
  },
  insights: (userId) => `insights:${userId}`,
  emailTemplate: (templateName) => `email:template:${templateName}`,
  exchangeRates: () => 'exchange:rates',
  serviceIcons: () => 'service:icons'
}

// High-level cache functions for specific use cases
export const cache = {
  // Initialize the cache manager
  initialize: () => cacheManager.initialize(),

  // User caching
  user: {
    get: (userId) => cacheManager.get(cacheKeys.user(userId)),
    set: (userId, userData, ttl = 900) => cacheManager.set(cacheKeys.user(userId), userData, ttl),
    delete: (userId) => cacheManager.delete(cacheKeys.user(userId))
  },

  // Subscription caching
  subscriptions: {
    getUserSubscriptions: (userId) => cacheManager.get(cacheKeys.userSubscriptions(userId)),
    setUserSubscriptions: (userId, subscriptions, ttl = 300) => 
      cacheManager.set(cacheKeys.userSubscriptions(userId), subscriptions, ttl),
    invalidateUser: (userId) => {
      cacheManager.delete(cacheKeys.userSubscriptions(userId))
      cacheManager.deletePattern(`analytics:${userId}:*`)
      cacheManager.deletePattern(`search:${userId}:*`)
      cacheManager.delete(cacheKeys.insights(userId))
    },
    get: (subscriptionId) => cacheManager.get(cacheKeys.subscription(subscriptionId)),
    set: (subscriptionId, subscription, ttl = 600) => 
      cacheManager.set(cacheKeys.subscription(subscriptionId), subscription, ttl),
    delete: (subscriptionId) => cacheManager.delete(cacheKeys.subscription(subscriptionId))
  },

  // Budget caching
  budgets: {
    getUserBudgets: (userId) => cacheManager.get(cacheKeys.userBudgets(userId)),
    setUserBudgets: (userId, budgets, ttl = 600) => 
      cacheManager.set(cacheKeys.userBudgets(userId), budgets, ttl),
    invalidateUser: (userId) => cacheManager.delete(cacheKeys.userBudgets(userId))
  },

  // Notification caching
  notifications: {
    getUserNotifications: (userId) => cacheManager.get(cacheKeys.userNotifications(userId)),
    setUserNotifications: (userId, notifications, ttl = 180) => 
      cacheManager.set(cacheKeys.userNotifications(userId), notifications, ttl),
    invalidateUser: (userId) => cacheManager.delete(cacheKeys.userNotifications(userId))
  },

  // Analytics caching
  analytics: {
    get: (userId, period) => cacheManager.get(cacheKeys.analytics(userId, period)),
    set: (userId, period, data, ttl = 1800) => 
      cacheManager.set(cacheKeys.analytics(userId, period), data, ttl),
    invalidateUser: (userId) => cacheManager.deletePattern(`analytics:${userId}:*`)
  },

  // Search result caching
  search: {
    get: (userId, query, filters) => cacheManager.get(cacheKeys.searchResults(userId, query, filters)),
    set: (userId, query, filters, results, ttl = 300) => 
      cacheManager.set(cacheKeys.searchResults(userId, query, filters), results, ttl),
    invalidateUser: (userId) => cacheManager.deletePattern(`search:${userId}:*`)
  },

  // AI insights caching
  insights: {
    get: (userId) => cacheManager.get(cacheKeys.insights(userId)),
    set: (userId, insights, ttl = 3600) => 
      cacheManager.set(cacheKeys.insights(userId), insights, ttl),
    invalidate: (userId) => cacheManager.delete(cacheKeys.insights(userId))
  },

  // Global data caching
  global: {
    getExchangeRates: () => cacheManager.get(cacheKeys.exchangeRates()),
    setExchangeRates: (rates, ttl = 3600) => 
      cacheManager.set(cacheKeys.exchangeRates(), rates, ttl),
    
    getServiceIcons: () => cacheManager.get(cacheKeys.serviceIcons()),
    setServiceIcons: (icons, ttl = 86400) => 
      cacheManager.set(cacheKeys.serviceIcons(), icons, ttl),

    getEmailTemplate: (templateName) => cacheManager.get(cacheKeys.emailTemplate(templateName)),
    setEmailTemplate: (templateName, template, ttl = 7200) => 
      cacheManager.set(cacheKeys.emailTemplate(templateName), template, ttl)
  },

  // Utility methods
  clear: () => cacheManager.clear(),
  getStats: () => cacheManager.getStats(),
  delete: (key) => cacheManager.delete(key),
  deletePattern: (pattern) => cacheManager.deletePattern(pattern)
}

// Cache middleware for API routes
export const cacheMiddleware = (keyGenerator, ttl = 300, skipIfUserSpecific = false) => {
  return async (req, res, next) => {
    try {
      // Skip caching for non-GET requests
      if (req.method !== 'GET') {
        return next()
      }

      // Skip caching if user-specific and no user
      if (skipIfUserSpecific && !req.user) {
        return next()
      }

      const cacheKey = typeof keyGenerator === 'function' 
        ? keyGenerator(req) 
        : keyGenerator

      const cachedData = await cacheManager.get(cacheKey)
      
      if (cachedData) {
        log.debug(`Cache hit for key: ${cacheKey}`)
        return res.json({
          success: true,
          data: cachedData,
          cached: true,
          timestamp: new Date().toISOString()
        })
      }

      // Store original json method
      const originalJson = res.json

      // Override json method to cache the response
      res.json = function(data) {
        if (res.statusCode === 200 && data.success) {
          cacheManager.set(cacheKey, data.data, ttl)
          log.debug(`Cached response for key: ${cacheKey}`)
        }
        return originalJson.call(this, data)
      }

      next()
    } catch (error) {
      log.error('Cache middleware error', error)
      next() // Continue without caching on error
    }
  }
}

// Cache invalidation helper
export const invalidateUserCache = async (userId) => {
  try {
    await Promise.all([
      cache.user.delete(userId),
      cache.subscriptions.invalidateUser(userId),
      cache.budgets.invalidateUser(userId),
      cache.notifications.invalidateUser(userId),
      cache.analytics.invalidateUser(userId),
      cache.search.invalidateUser(userId),
      cache.insights.invalidate(userId)
    ])
    
    log.info(`Cache invalidated for user: ${userId}`)
  } catch (error) {
    log.error(`Failed to invalidate cache for user: ${userId}`, error)
  }
}

export default cache
