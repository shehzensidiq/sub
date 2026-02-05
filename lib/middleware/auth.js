import { verifyToken, getTokenFromCookies, sanitizeUser } from '@/lib/auth'
import connectDB from '@/lib/mongodb'
import User from '@/lib/models/User'

/**
 * Middleware to authenticate requests and get current user
 */
export async function authenticateUser(req) {
  try {
    // Get token from cookies
    let cookieHeader
    
    // Handle both Next.js Request object and traditional req object
    if (req.headers && typeof req.headers.get === 'function') {
      cookieHeader = req.headers.get('cookie')
    } else {
      cookieHeader = req.headers.cookie
    }
    
    const token = getTokenFromCookies(cookieHeader)
    
    if (!token) {
      return { user: null, error: 'No authentication token provided' }
    }

    // Verify token
    const decoded = verifyToken(token)
    
    if (!decoded || !decoded.userId) {
      return { user: null, error: 'Invalid authentication token' }
    }

    // Connect to database
    await connectDB()

    // Get user from database
    const user = await User.findById(decoded.userId).select('+passwordChangedAt')
    
    if (!user) {
      return { user: null, error: 'User not found' }
    }

    // Check if user is active
    if (!user.isActive) {
      return { user: null, error: 'Account is disabled' }
    }

    // Check if account is locked
    if (user.isLocked) {
      return { user: null, error: 'Account is temporarily locked' }
    }

    // Check if password was changed after token was issued
    const tokenIssuedAt = decoded.iat
    if (user.changedPasswordAfter(tokenIssuedAt)) {
      return { user: null, error: 'Password was changed. Please log in again.' }
    }

    // Update last active time
    await User.findByIdAndUpdate(user._id, { 
      lastActiveAt: new Date() 
    })

    return { user: sanitizeUser(user), error: null }
    
  } catch (error) {
    console.error('Authentication error:', error)
    return { user: null, error: 'Authentication failed' }
  }
}

/**
 * Higher-order function to require authentication for API routes
 */
export function requireAuth(handler) {
  return async (req, res) => {
    const { user, error } = await authenticateUser(req)
    
    if (!user) {
      return res.status(401).json({
        success: false,
        message: error || 'Authentication required'
      })
    }

    // Add user to request object
    req.user = user
    
    return handler(req, res)
  }
}

/**
 * Middleware to require specific roles
 */
export function requireRole(roles = []) {
  return function(handler) {
    return requireAuth(async (req, res) => {
      if (roles.length > 0 && !roles.includes(req.user.role)) {
        return res.status(403).json({
          success: false,
          message: 'Insufficient permissions'
        })
      }
      
      return handler(req, res)
    })
  }
}

/**
 * Check authentication on client side
 */
export async function checkAuth() {
  try {
    const response = await fetch('/api/auth/me', {
      method: 'GET',
      credentials: 'include',
    })

    if (response.ok) {
      const data = await response.json()
      return { user: data.user, isAuthenticated: true }
    } else {
      return { user: null, isAuthenticated: false }
    }
  } catch (error) {
    console.error('Auth check failed:', error)
    return { user: null, isAuthenticated: false }
  }
}

/**
 * Simple auth verification that returns user or null
 * Useful for API routes that need simple auth check
 */
export async function verifyAuth(request) {
  const { user, error } = await authenticateUser(request)
  
  if (!user) {
    return null
  }
  
  return user
}
