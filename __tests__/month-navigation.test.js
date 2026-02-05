import { render, screen, fireEvent, act } from '@testing-library/react'
import { AuthProvider } from '@/lib/context/AuthContext'
import Dashboard from '@/app/dashboard/page'
import '@testing-library/jest-dom'

// Mock the auth context
const MockAuthProvider = ({ children }) => {
  const mockUser = {
    id: 'test-user',
    email: 'test@example.com',
    name: 'Test User'
  }
  
  return (
    <AuthProvider value={{ user: mockUser, login: jest.fn(), logout: jest.fn(), isLoading: false }}>
      {children}
    </AuthProvider>
  )
}

// Mock fetch for API calls
global.fetch = jest.fn(() =>
  Promise.resolve({
    ok: true,
    json: () => Promise.resolve({ success: true, data: [] })
  })
)

// Mock date to ensure consistent testing
const MOCK_DATE = new Date('2025-09-10T12:00:00.000Z')

describe('Month Navigation', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    // Mock the current date to September 10, 2025
    jest.spyOn(Date, 'now').mockImplementation(() => MOCK_DATE.getTime())
    jest.spyOn(global, 'Date').mockImplementation((...args) => {
      if (args.length === 0) {
        return new Date(MOCK_DATE)
      }
      return new Date(...args)
    })
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('should allow navigation to current month - 1, current month, and current month + 1', async () => {
    await act(async () => {
      render(
        <MockAuthProvider>
          <Dashboard />
        </MockAuthProvider>
      )
    })

    // Wait for component to load
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 100))
    })

    // Should start on current month (September 2025)
    expect(screen.getByText('September 2025')).toBeInTheDocument()

    // Should have navigation buttons
    const previousButton = screen.getByRole('button', { name: /previous/i })
    const nextButton = screen.getByRole('button', { name: /next/i })

    expect(previousButton).toBeInTheDocument()
    expect(nextButton).toBeInTheDocument()

    // Test navigation to previous month (August 2025)
    fireEvent.click(previousButton)
    expect(screen.getByText('August 2025')).toBeInTheDocument()

    // Test navigation to next month from August (September 2025)
    fireEvent.click(nextButton)
    expect(screen.getByText('September 2025')).toBeInTheDocument()

    // Test navigation to next month from September (October 2025)
    fireEvent.click(nextButton)
    expect(screen.getByText('October 2025')).toBeInTheDocument()
  })

  test('should disable navigation beyond allowed range', async () => {
    await act(async () => {
      render(
        <MockAuthProvider>
          <Dashboard />
        </MockAuthProvider>
      )
    })

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 100))
    })

    // Navigate to minimum month (August 2025)
    const previousButton = screen.getByRole('button', { name: /previous/i })
    fireEvent.click(previousButton)
    
    // Previous button should be disabled at minimum month
    expect(previousButton).toBeDisabled()

    // Navigate back to current month
    const nextButton = screen.getByRole('button', { name: /next/i })
    fireEvent.click(nextButton) // September
    fireEvent.click(nextButton) // October

    // Next button should be disabled at maximum month
    expect(nextButton).toBeDisabled()
  })

  test('should have quick navigation indicators', async () => {
    await act(async () => {
      render(
        <MockAuthProvider>
          <Dashboard />
        </MockAuthProvider>
      )
    })

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 100))
    })

    // Should show month abbreviations for quick navigation
    expect(screen.getByText('Aug')).toBeInTheDocument() // Previous month
    expect(screen.getByText('Sep')).toBeInTheDocument() // Current month
    expect(screen.getByText('Oct')).toBeInTheDocument() // Next month
  })

  test('should support keyboard navigation', async () => {
    await act(async () => {
      render(
        <MockAuthProvider>
          <Dashboard />
        </MockAuthProvider>
      )
    })

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 100))
    })

    // Test Ctrl+Left Arrow (previous month)
    fireEvent.keyDown(window, { key: 'ArrowLeft', ctrlKey: true })
    expect(screen.getByText('August 2025')).toBeInTheDocument()

    // Test Ctrl+Right Arrow (next month)
    fireEvent.keyDown(window, { key: 'ArrowRight', ctrlKey: true })
    expect(screen.getByText('September 2025')).toBeInTheDocument()

    // Test Ctrl+Home (current month)
    fireEvent.click(screen.getByRole('button', { name: /previous/i })) // Go to August
    fireEvent.keyDown(window, { key: 'Home', ctrlKey: true })
    expect(screen.getByText('September 2025')).toBeInTheDocument()
  })

  test('should show current position indicator', async () => {
    await act(async () => {
      render(
        <MockAuthProvider>
          <Dashboard />
        </MockAuthProvider>
      )
    })

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 100))
    })

    // Should show "Current Month" when on current month
    expect(screen.getByText(/Current Month/)).toBeInTheDocument()

    // Navigate to previous month
    fireEvent.click(screen.getByRole('button', { name: /previous/i }))
    expect(screen.getByText(/Last Month/)).toBeInTheDocument()

    // Navigate to next month (back to current, then forward)
    const nextButton = screen.getByRole('button', { name: /next/i })
    fireEvent.click(nextButton) // Back to current
    fireEvent.click(nextButton) // Forward to next
    expect(screen.getByText(/Next Month/)).toBeInTheDocument()
  })

  test('should reset to current month when clicking month title', async () => {
    await act(async () => {
      render(
        <MockAuthProvider>
          <Dashboard />
        </MockAuthProvider>
      )
    })

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 100))
    })

    // Navigate to previous month
    fireEvent.click(screen.getByRole('button', { name: /previous/i }))
    expect(screen.getByText('August 2025')).toBeInTheDocument()

    // Click on month title to reset
    fireEvent.click(screen.getByText('August 2025'))
    expect(screen.getByText('September 2025')).toBeInTheDocument()
  })
})

describe('Month Navigation Utilities', () => {
  beforeEach(() => {
    // Mock the current date to September 10, 2025
    jest.spyOn(Date, 'now').mockImplementation(() => MOCK_DATE.getTime())
    jest.spyOn(global, 'Date').mockImplementation((...args) => {
      if (args.length === 0) {
        return new Date(MOCK_DATE)
      }
      return new Date(...args)
    })
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('getMonthNavigationBounds should return correct range', () => {
    const { getMonthNavigationBounds } = require('@/lib/dateUtils')
    
    const bounds = getMonthNavigationBounds()
    
    expect(bounds.minMonth).toEqual(new Date(2025, 7, 1)) // August 2025
    expect(bounds.currentMonth).toEqual(new Date(2025, 8, 1)) // September 2025  
    expect(bounds.maxMonth).toEqual(new Date(2025, 9, 1)) // October 2025
  })

  test('isMonthInNavigationRange should validate correctly', () => {
    const { isMonthInNavigationRange } = require('@/lib/dateUtils')
    
    expect(isMonthInNavigationRange(new Date(2025, 7, 15))).toBe(true) // August 2025
    expect(isMonthInNavigationRange(new Date(2025, 8, 15))).toBe(true) // September 2025
    expect(isMonthInNavigationRange(new Date(2025, 9, 15))).toBe(true) // October 2025
    expect(isMonthInNavigationRange(new Date(2025, 6, 15))).toBe(false) // July 2025
    expect(isMonthInNavigationRange(new Date(2025, 10, 15))).toBe(false) // November 2025
  })

  test('getRelativeMonthPosition should return correct positions', () => {
    const { getRelativeMonthPosition } = require('@/lib/dateUtils')
    
    expect(getRelativeMonthPosition(new Date(2025, 7, 1))).toBe(-1) // August (previous)
    expect(getRelativeMonthPosition(new Date(2025, 8, 1))).toBe(0)  // September (current)
    expect(getRelativeMonthPosition(new Date(2025, 9, 1))).toBe(1)  // October (next)
  })

  test('getMonthAbbreviation should return correct abbreviations', () => {
    const { getMonthAbbreviation } = require('@/lib/dateUtils')
    
    expect(getMonthAbbreviation(new Date(2025, 0, 1))).toBe('Jan')
    expect(getMonthAbbreviation(new Date(2025, 8, 1))).toBe('Sep')
    expect(getMonthAbbreviation(new Date(2025, 11, 1))).toBe('Dec')
  })
})
