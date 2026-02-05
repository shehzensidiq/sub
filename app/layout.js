import { Inter } from 'next/font/google'
import './globals.css'
import './calendar-fix.css'  // Import the calendar-specific fixes
import './calendar-navigation.css'  // Import calendar navigation styles
import './calendar-stacked-tiles.css'  // Import stacked tiles styles
import { AuthProvider } from '@/lib/context/AuthContext'

const inter = Inter({ subsets: ['latin'] })

export const metadata = {
  title: 'Subscription Manager',
  description: 'Track your subscriptions and manage your recurring costs',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={`${inter.className} dark`}>
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  )
}