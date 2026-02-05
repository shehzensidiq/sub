import { createLogoutCookie } from '@/lib/auth'
import { NextResponse } from 'next/server'

export async function POST(request) {
  try {
    // Create logout cookie (expires immediately)
    const cookie = createLogoutCookie()
    
    // Set cookie and return success response
    const response = NextResponse.json({
      success: true,
      message: 'Logged out successfully'
    }, { status: 200 })

    response.headers.set('Set-Cookie', cookie)
    return response

  } catch (error) {
    console.error('Logout error:', error)

    return NextResponse.json({
      success: false,
      message: 'Logout failed. Please try again.'
    }, { status: 500 })
  }
}
