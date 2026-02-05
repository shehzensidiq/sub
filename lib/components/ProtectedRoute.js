'use client'

import { useAuth } from '@/lib/context/AuthContext'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

export function ProtectedRoute({ children }) {
  const { user, isLoading, isAuthenticated } = useAuth()
  const [showContent, setShowContent] = useState(false)
  const router = useRouter()

  useEffect(() => {
    if (!isLoading) {
      if (isAuthenticated) {
        setShowContent(true)
      } else {
        router.push('/login')
      }
    }
  }, [isLoading, isAuthenticated, router])

  // Show loading while checking authentication
  if (isLoading || !showContent) {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p>Loading...</p>
        </div>
      </div>
    )
  }

  // Only render children if authenticated
  return isAuthenticated ? children : null
}
