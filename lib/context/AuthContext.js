'use client'

import { createContext, useContext, useEffect, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'

const AuthContext = createContext({})

// Protected routes that require authentication
const PROTECTED_ROUTES = ['/dashboard', '/settings', '/profile']

// Public routes that don't require authentication
const PUBLIC_ROUTES = ['/', '/login', '/signup', '/terms', '/privacy', '/support']

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const router = useRouter()
  const pathname = usePathname()

  // Check authentication status
  const checkAuth = async () => {
    try {
      console.log('Checking authentication...')
      const response = await fetch('/api/auth/me', {
        method: 'GET',
        credentials: 'include',
      })

      console.log('Auth response status:', response.status)

      if (response.ok) {
        const data = await response.json()
        console.log('Auth response data:', data)
        if (data.success && data.user) {
          setUser(data.user)
          setIsAuthenticated(true)
          console.log('User authenticated:', data.user.email)
        } else {
          setUser(null)
          setIsAuthenticated(false)
          console.log('User not authenticated - no user data')
        }
      } else {
        setUser(null)
        setIsAuthenticated(false)
        console.log('User not authenticated - response not ok')
      }
    } catch (error) {
      console.error('Auth check failed:', error)
      setUser(null)
      setIsAuthenticated(false)
    } finally {
      setIsLoading(false)
      console.log('Auth check completed')
    }
  }

  // Login function
  const login = async (email, password) => {
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ email, password }),
      })

      const data = await response.json()

      if (data.success) {
        setUser(data.user)
        setIsAuthenticated(true)
        return { success: true, user: data.user }
      } else {
        return { success: false, message: data.message }
      }
    } catch (error) {
      console.error('Login failed:', error)
      return { success: false, message: 'Login failed. Please try again.' }
    }
  }

  // Register function
  const register = async (userData) => {
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(userData),
      })

      const data = await response.json()

      if (data.success) {
        setUser(data.user)
        setIsAuthenticated(true)
        return { success: true, user: data.user }
      } else {
        return { success: false, message: data.message, errors: data.errors }
      }
    } catch (error) {
      console.error('Registration failed:', error)
      return { success: false, message: 'Registration failed. Please try again.' }
    }
  }

  // Logout function
  const logout = async () => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      })
      
      setUser(null)
      setIsAuthenticated(false)
      router.push('/')
    } catch (error) {
      console.error('Logout failed:', error)
      // Even if logout request fails, clear local state
      setUser(null)
      setIsAuthenticated(false)
      router.push('/')
    }
  }

  // Check auth on mount
  useEffect(() => {
    checkAuth()
  }, [])

  // Route protection for auth pages only
  useEffect(() => {
    if (!isLoading && isAuthenticated && (pathname === '/login' || pathname === '/signup')) {
      // Redirect to dashboard if trying to access auth pages while logged in
      router.push('/dashboard')
    }
  }, [isLoading, isAuthenticated, pathname, router])

  // Refresh user data
  const refreshUser = async () => {
    console.log('Refreshing user data...')
    await checkAuth()
  }

  // Dev login - bypass authentication for development/testing
  const devLogin = async () => {
    console.log('Dev login triggered')
    // Create a mock user for development
    const mockUser = {
      _id: 'dev-user-id',
      email: 'dev@example.com',
      firstName: 'Developer',
      lastName: 'User',
      avatar: null,
      currency: 'USD',
      timezone: 'America/New_York',
      subscriptionPlan: { type: 'premium', status: 'active' },
      createdAt: new Date().toISOString()
    }

    setUser(mockUser)
    setIsAuthenticated(true)
    return { success: true, user: mockUser }
  }

  const value = {
    user,
    isLoading,
    isAuthenticated,
    login,
    register,
    logout,
    checkAuth,
    refreshUser,
    devLogin
  }

  // Show loading spinner while checking authentication
  if (isLoading) {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p>Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
