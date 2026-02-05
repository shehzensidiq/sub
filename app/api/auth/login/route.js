import { connectMongoDB } from '@/lib/mongodb'
import User from '@/lib/models/User'
import { isValidEmail, signToken, createAuthCookie, rateLimits, getClientIP } from '@/lib/auth'
import { NextResponse } from 'next/server'
import { checkAndRunMonthlyUpdate } from '@/lib/services/MonthlyRenewalUpdater'

export async function POST(request) {

  try {
    // Rate limiting
    const clientIP = getClientIP(request)
    if (rateLimits.isRateLimited(clientIP, 10, 15 * 60 * 1000)) {
      return NextResponse.json({
        success: false,
        message: 'Too many login attempts. Please try again later.'
      }, { status: 429 })
    }

    const body = await request.json()
    const { email, password } = body

    // Validation
    if (!email || !password) {
      rateLimits.recordAttempt(clientIP)
      return NextResponse.json({
        success: false,
        message: 'Email and password are required'
      }, { status: 400 })
    }

    // Validate email format
    if (!isValidEmail(email)) {
      rateLimits.recordAttempt(clientIP)
      return NextResponse.json({
        success: false,
        message: 'Please provide a valid email address'
      }, { status: 400 })
    }

    // Connect to database
    await connectMongoDB()

    // Find user and include password for verification
    const user = await User.findOne({ 
      email: email.toLowerCase() 
    }).select('+password +loginAttempts +lockUntil')

    if (!user) {
      rateLimits.recordAttempt(clientIP)
      return NextResponse.json({
        success: false,
        message: 'Invalid email or password'
      }, { status: 401 })
    }

    // Check if account is locked
    if (user.isLocked) {
      rateLimits.recordAttempt(clientIP)
      return NextResponse.json({
        success: false,
        message: 'Account is temporarily locked due to too many failed login attempts. Please try again later.'
      }, { status: 423 })
    }

    // Check if account is active
    if (!user.isActive) {
      rateLimits.recordAttempt(clientIP)
      return NextResponse.json({
        success: false,
        message: 'Account is disabled. Please contact support.'
      }, { status: 401 })
    }

    // Verify password
    const isPasswordCorrect = await user.correctPassword(password)
    
    if (!isPasswordCorrect) {
      // Increment login attempts
      await user.incLoginAttempts()
      rateLimits.recordAttempt(clientIP)
      
      return NextResponse.json({
        success: false,
        message: 'Invalid email or password'
      }, { status: 401 })
    }

    // Reset login attempts on successful login
    await user.resetLoginAttempts()

    // Generate JWT token
    const token = signToken(user._id)

    // Create authentication cookie
    const cookie = createAuthCookie(token)

    // Update last login and record login history
    await User.findByIdAndUpdate(user._id, {
      lastLogin: new Date(),
      lastActiveAt: new Date(),
      $push: {
        loginHistory: {
          timestamp: new Date(),
          ipAddress: clientIP,
          userAgent: request.headers.get('user-agent') || 'Unknown'
        }
      }
    })

    // Remove sensitive data before sending response
    const userResponse = user.toObject()
    delete userResponse.password
    delete userResponse.passwordResetToken
    delete userResponse.passwordResetExpires
    delete userResponse.emailVerificationToken
    delete userResponse.emailVerificationExpires
    delete userResponse.loginAttempts
    delete userResponse.lockUntil

    // Clear rate limiting for this IP on successful login
    rateLimits.clearAttempts(clientIP)

    // Check and run monthly renewal update (if it's the 1st of the month)
    await checkAndRunMonthlyUpdate(user._id)

    // Set cookie and return success response
    const response = NextResponse.json({
      success: true,
      message: 'Login successful',
      user: userResponse
    }, { status: 200 })

    response.headers.set('Set-Cookie', cookie)
    return response

  } catch (error) {
    console.error('Login error:', error)
    
    // Record attempt for rate limiting
    const clientIP = getClientIP(request)
    rateLimits.recordAttempt(clientIP)

    return NextResponse.json({
      success: false,
      message: 'Login failed. Please try again.'
    }, { status: 500 })
  }
}
