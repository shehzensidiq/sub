import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'
import { serialize, parse } from 'cookie'

const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-this-in-production'
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d'
const COOKIE_NAME = 'auth-token'

/**
 * Generate JWT token for user
 */
export function signToken(userId) {
  return jwt.sign({ userId }, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN,
  })
}

/**
 * Verify JWT token
 */
export function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET)
  } catch (error) {
    return null
  }
}

/**
 * Hash password
 */
export async function hashPassword(password) {
  const saltRounds = parseInt(process.env.BCRYPT_ROUNDS) || 12
  return await bcrypt.hash(password, saltRounds)
}

/**
 * Compare password with hash
 */
export async function comparePassword(password, hash) {
  return await bcrypt.compare(password, hash)
}

/**
 * Create authentication cookie
 */
export function createAuthCookie(token) {
  return serialize(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60, // 7 days
    path: '/',
  })
}

/**
 * Create logout cookie (expires immediately)
 */
export function createLogoutCookie() {
  return serialize(COOKIE_NAME, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    expires: new Date(0),
    path: '/',
  })
}

/**
 * Get token from cookies
 */
export function getTokenFromCookies(cookieHeader) {
  if (!cookieHeader) return null
  
  try {
    const cookies = parse(cookieHeader)
    return cookies[COOKIE_NAME] || null
  } catch (error) {
    console.error('Error parsing cookies:', error)
    return null
  }
}

/**
 * Validate email format
 */
export function isValidEmail(email) {
  const emailRegex = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/
  return emailRegex.test(email)
}

/**
 * Validate password strength
 */
export function validatePassword(password) {
  const errors = []
  
  if (password.length < 8) {
    errors.push('Password must be at least 8 characters long')
  }
  
  if (!/(?=.*[a-z])/.test(password)) {
    errors.push('Password must contain at least one lowercase letter')
  }
  
  if (!/(?=.*[A-Z])/.test(password)) {
    errors.push('Password must contain at least one uppercase letter')
  }
  
  if (!/(?=.*\d)/.test(password)) {
    errors.push('Password must contain at least one number')
  }
  
  if (!/(?=.*[@$!%*?&])/.test(password)) {
    errors.push('Password must contain at least one special character (@$!%*?&)')
  }
  
  return {
    isValid: errors.length === 0,
    errors
  }
}

/**
 * Generate random token for email verification/password reset
 */
export function generateRandomToken() {
  return jwt.sign(
    { random: Math.random() }, 
    JWT_SECRET, 
    { expiresIn: '1h' }
  )
}

/**
 * Rate limiting helpers
 */
export const rateLimits = {
  // Store attempt counts in memory (in production, use Redis)
  attempts: new Map(),
  
  // Check if IP is rate limited
  isRateLimited(ip, maxAttempts = 5, windowMs = 15 * 60 * 1000) {
    const now = Date.now()
    const attempts = this.attempts.get(ip) || { count: 0, resetTime: now + windowMs }
    
    // Reset if window has passed
    if (now > attempts.resetTime) {
      attempts.count = 0
      attempts.resetTime = now + windowMs
    }
    
    return attempts.count >= maxAttempts
  },
  
  // Record an attempt
  recordAttempt(ip, windowMs = 15 * 60 * 1000) {
    const now = Date.now()
    const attempts = this.attempts.get(ip) || { count: 0, resetTime: now + windowMs }
    
    // Reset if window has passed
    if (now > attempts.resetTime) {
      attempts.count = 1
      attempts.resetTime = now + windowMs
    } else {
      attempts.count++
    }
    
    this.attempts.set(ip, attempts)
    return attempts.count
  },
  
  // Clear attempts for IP
  clearAttempts(ip) {
    this.attempts.delete(ip)
  }
}

/**
 * Extract client IP from request
 */
export function getClientIP(req) {
  // For Next.js App Router Request object
  if (req.headers && typeof req.headers.get === 'function') {
    return req.headers.get('x-forwarded-for')?.split(',')[0] || 
           req.headers.get('x-real-ip') || 
           req.ip ||
           'unknown'
  }
  
  // For traditional Node.js request object
  return req.headers['x-forwarded-for']?.split(',')[0] || 
         req.headers['x-real-ip'] || 
         req.connection?.remoteAddress || 
         req.socket?.remoteAddress ||
         'unknown'
}

/**
 * Sanitize user data for client
 */
export function sanitizeUser(user) {
  const sanitized = { ...user.toObject() }
  
  // Remove sensitive fields
  delete sanitized.password
  delete sanitized.passwordResetToken
  delete sanitized.passwordResetExpires
  delete sanitized.emailVerificationToken
  delete sanitized.emailVerificationExpires
  delete sanitized.loginAttempts
  delete sanitized.lockUntil
  delete sanitized.passwordChangedAt
  
  return sanitized
}
