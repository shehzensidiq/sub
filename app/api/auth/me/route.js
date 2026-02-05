import { authenticateUser } from '@/lib/middleware/auth'
import { NextResponse } from 'next/server'
import User from '@/lib/models/User'

export async function GET(request) {
  try {
    // Authenticate user
    const { user, error } = await authenticateUser(request)
    
    if (!user) {
      return NextResponse.json({
        success: false,
        message: error || 'Not authenticated'
      }, { status: 401 })
    }

    return NextResponse.json({
      success: true,
      user
    }, { status: 200 })

  } catch (error) {
    console.error('Get user error:', error)

    return NextResponse.json({
      success: false,
      message: 'Failed to get user information'
    }, { status: 500 })
  }
}

export async function PUT(request) {
  try {
    // Authenticate user
    const { user, error } = await authenticateUser(request)
    
    if (!user) {
      return NextResponse.json({
        success: false,
        message: error || 'Not authenticated'
      }, { status: 401 })
    }

    // Get the update data from request body
    const updateData = await request.json()
    
    // Fields that can be updated
    const allowedFields = ['firstName', 'lastName', 'phone', 'bio', 'location', 'website', 'timezone', 'currency', 'avatar']
    const filteredData = {}
    
    // Only allow updating allowed fields
    allowedFields.forEach(field => {
      if (updateData[field] !== undefined) {
        filteredData[field] = updateData[field]
      }
    })

    // Update user in database
    const updatedUser = await User.findByIdAndUpdate(
      user._id,
      filteredData,
      { new: true, runValidators: true }
    ).select('-password')

    if (!updatedUser) {
      return NextResponse.json({
        success: false,
        message: 'User not found'
      }, { status: 404 })
    }

    return NextResponse.json({
      success: true,
      message: 'Profile updated successfully',
      user: updatedUser
    }, { status: 200 })

  } catch (error) {
    console.error('Update user error:', error)

    return NextResponse.json({
      success: false,
      message: 'Failed to update profile'
    }, { status: 500 })
  }
}
