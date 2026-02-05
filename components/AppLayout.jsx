'use client'

import { useAuth } from '@/lib/context/AuthContext'

const AppLayout = ({ children }) => {
  const { user, loading } = useAuth()

  // Don't show header on auth pages
  const isAuthPage = typeof window !== 'undefined' && 
    (window.location.pathname === '/login' || 
     window.location.pathname === '/signup')

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <main className="min-h-screen">
        {children}
      </main>
    </div>
  )
}

export default AppLayout
