import connectDB from '@/lib/mongodb'
import User from '@/lib/models/User'
import { validatePassword, isValidEmail, signToken, createAuthCookie, rateLimits, getClientIP } from '@/lib/auth'
import { NextResponse } from 'next/server'

export async function POST(request) {

  try {
    // Rate limiting
    const clientIP = getClientIP(request)
    if (rateLimits.isRateLimited(clientIP, 5, 15 * 60 * 1000)) {
      return NextResponse.json({
        success: false,
        message: 'Too many registration attempts. Please try again later.'
      }, { status: 429 })
    }

    const body = await request.json()
    const { firstName, lastName, email, password, confirmPassword, agreedToTerms } = body

    // Validation
    if (!firstName || !lastName || !email || !password || !confirmPassword) {
      rateLimits.recordAttempt(clientIP)
      return NextResponse.json({
        success: false,
        message: 'All fields are required'
      }, { status: 400 })
    }

    if (!agreedToTerms) {
      rateLimits.recordAttempt(clientIP)
      return NextResponse.json({
        success: false,
        message: 'You must agree to the terms and conditions'
      }, { status: 400 })
    }

    if (password !== confirmPassword) {
      rateLimits.recordAttempt(clientIP)
      return NextResponse.json({
        success: false,
        message: 'Passwords do not match'
      }, { status: 400 })
    }

    // Validate email
    if (!isValidEmail(email)) {
      rateLimits.recordAttempt(clientIP)
      return NextResponse.json({
        success: false,
        message: 'Please provide a valid email address'
      }, { status: 400 })
    }

    // Validate password strength
    const passwordValidation = validatePassword(password)
    if (!passwordValidation.isValid) {
      rateLimits.recordAttempt(clientIP)
      return NextResponse.json({
        success: false,
        message: 'Password does not meet requirements',
        errors: passwordValidation.errors
      }, { status: 400 })
    }

    // Connect to database
    await connectDB()

    // Check if user already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() })
    if (existingUser) {
      rateLimits.recordAttempt(clientIP)
      return NextResponse.json({
        success: false,
        message: 'An account with this email already exists'
      }, { status: 400 })
    }

    // Create new user
    const user = new User({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: email.toLowerCase().trim(),
      password,
      agreedToTerms: true,
      agreedToTermsAt: new Date(),
      providers: [{
        provider: 'local',
        providerId: email.toLowerCase().trim(),
        email: email.toLowerCase().trim()
      }],
      // For demo purposes, we'll set email as verified
      // In production, you'd send a verification email
      isEmailVerified: true
    })

    await user.save()

    // Generate JWT token
    const token = signToken(user._id)

    // Create authentication cookie
    const cookie = createAuthCookie(token)

    // Remove sensitive data before sending response
    const userResponse = user.toObject()
    delete userResponse.password
    delete userResponse.passwordResetToken
    delete userResponse.passwordResetExpires
    delete userResponse.emailVerificationToken
    delete userResponse.emailVerificationExpires
    delete userResponse.loginAttempts
    delete userResponse.lockUntil

    // Record login
    await User.findByIdAndUpdate(user._id, {
      lastLogin: new Date(),
      $push: {
        loginHistory: {
          timestamp: new Date(),
          ipAddress: clientIP,
          userAgent: request.headers.get('user-agent') || 'Unknown'
        }
      }
    })

    // Set cookie and return success response
    const response = NextResponse.json({
      success: true,
      message: 'Account created successfully',
      user: userResponse
    }, { status: 201 })

    response.headers.set('Set-Cookie', cookie)
    return response

  } catch (error) {
    console.error('Registration error:', error)
    
    // Record attempt for rate limiting
    const clientIP = getClientIP(request)
    rateLimits.recordAttempt(clientIP)

    return NextResponse.json({
      success: false,
      message: 'Registration failed. Please try again.'
    }, { status: 500 })
  }
}
