import rateLimit from 'express-rate-limit'
import { NextResponse } from 'next/server'

// Rate limiting configurations for different endpoints
export const createRateLimiter = (options = {}) => {
  const {
    windowMs = 15 * 60 * 1000, // 15 minutes
    max = 100, // limit each IP to 100 requests per windowMs
    message = 'Too many requests from this IP, please try again later.',
    skipSuccessfulRequests = false,
    skipFailedRequests = false
  } = options

  return rateLimit({
    windowMs,
    max,
    message,
    skipSuccessfulRequests,
    skipFailedRequests,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
      return NextResponse.json(
        { error: message, retryAfter: Math.round(windowMs / 1000) },
        { status: 429 }
      )
    }
  })
}

// Specific rate limiters for different types of requests
export const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // limit each IP to 5 login attempts per 15 minutes
  message: 'Too many login attempts, please try again later.',
  skipSuccessfulRequests: true
})

export const apiLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: 'Too many API requests, please try again later.'
})

export const strictLimiter = createRateLimiter({
  windowMs: 60 * 1000, // 1 minute
  max: 10,
  message: 'Rate limit exceeded for sensitive operations.'
})

// In-memory store for rate limiting (use Redis in production)
class MemoryStore {
  constructor() {
    this.hits = new Map()
    this.resetTime = new Map()
  }

  async incr(key, windowMs) {
    const now = Date.now()
    const resetTime = this.resetTime.get(key)

    if (!resetTime || now > resetTime) {
      this.hits.set(key, 1)
      this.resetTime.set(key, now + windowMs)
      return { totalHits: 1, timeToExpire: windowMs }
    }

    const hits = (this.hits.get(key) || 0) + 1
    this.hits.set(key, hits)
    return { 
      totalHits: hits, 
      timeToExpire: resetTime - now 
    }
  }

  async decrement(key) {
    const hits = this.hits.get(key)
    if (hits && hits > 0) {
      this.hits.set(key, hits - 1)
    }
  }

  async resetKey(key) {
    this.hits.delete(key)
    this.resetTime.delete(key)
  }
}

export const memoryStore = new MemoryStore()

// Middleware function for Next.js API routes
export function withRateLimit(handler, limiter = apiLimiter) {
  return async (req, res) => {
    const ip = req.headers['x-forwarded-for'] || req.connection.remoteAddress || 'unknown'
    const key = `rate_limit:${ip}`

    try {
      const { totalHits, timeToExpire } = await memoryStore.incr(key, limiter.windowMs)

      if (totalHits > limiter.max) {
        return NextResponse.json(
          { 
            error: limiter.message,
            retryAfter: Math.round(timeToExpire / 1000)
          },
          { status: 429 }
        )
      }

      // Add rate limit headers
      res.setHeader('X-RateLimit-Limit', limiter.max)
      res.setHeader('X-RateLimit-Remaining', Math.max(0, limiter.max - totalHits))
      res.setHeader('X-RateLimit-Reset', new Date(Date.now() + timeToExpire).toISOString())

      return handler(req, res)
    } catch (error) {
      console.error('Rate limiter error:', error)
      return handler(req, res) // Fail open - don't block if rate limiter fails
    }
  }
}

// Rate limiter for different subscription operations
export const subscriptionLimiter = createRateLimiter({
  windowMs: 60 * 1000, // 1 minute
  max: 20, // 20 subscription operations per minute
  message: 'Too many subscription operations, please slow down.'
})

export const emailLimiter = createRateLimiter({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10, // 10 emails per hour
  message: 'Email rate limit exceeded, please try again later.'
})
