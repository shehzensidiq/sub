import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from 'react-query'
import SubscriptionManager from '../app/dashboard/page'

// Mock the authentication context
const mockAuthContext = {
  user: {
    id: '507f1f77bcf86cd799439011',
    email: 'test@example.com',
    firstName: 'Test',
    lastName: 'User'
  },
  isAuthenticated: true,
  login: jest.fn(),
  logout: jest.fn(),
  loading: false
}

jest.mock('../lib/context/AuthContext', () => ({
  useAuth: () => mockAuthContext
}))

// Test wrapper component
const TestWrapper = ({ children }) => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false }
    }
  })

  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  )
}

// Mock subscription data
const mockSubscriptions = [
  {
    _id: '507f1f77bcf86cd799439012',
    service: {
      id: 'netflix',
      name: 'Netflix',
      icon: 'netflix',
      color: '#E50914',
      category: 'Entertainment'
    },
    cost: { amount: 15.99, currency: 'USD' },
    nextBillingDate: '2025-09-15',
    billingCycle: 'monthly',
    tags: ['entertainment'],
    isActive: true,
    reminderEnabled: true,
    createdAt: '2025-08-15T10:00:00Z',
    updatedAt: '2025-08-15T10:00:00Z'
  },
  {
    _id: '507f1f77bcf86cd799439013',
    service: {
      id: 'spotify',
      name: 'Spotify',
      icon: 'spotify',
      color: '#1DB954',
      category: 'Entertainment'
    },
    cost: { amount: 9.99, currency: 'USD' },
    nextBillingDate: '2025-09-10',
    billingCycle: 'monthly',
    tags: ['music'],
    isActive: true,
    reminderEnabled: true,
    createdAt: '2025-07-10T10:00:00Z',
    updatedAt: '2025-07-10T10:00:00Z'
  }
]

describe('SubscriptionManager Dashboard', () => {
  let user

  beforeEach(() => {
    user = userEvent.setup()
    
    // Mock fetch responses
    global.fetch = jest.fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: { subscriptions: mockSubscriptions }
        })
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: { notifications: [] }
        })
      })
  })

  afterEach(() => {
    jest.clearAllMocks()
  })

  test('renders dashboard with subscription data', async () => {
    render(
      <TestWrapper>
        <SubscriptionManager />
      </TestWrapper>
    )

    // Check if the dashboard loads
    expect(screen.getByText(/subscription manager/i)).toBeInTheDocument()

    // Wait for data to load and check if subscriptions are displayed
    await waitFor(() => {
      expect(screen.getByText('Netflix')).toBeInTheDocument()
      expect(screen.getByText('Spotify')).toBeInTheDocument()
    })
  })

  test('displays correct subscription statistics', async () => {
    render(
      <TestWrapper>
        <SubscriptionManager />
      </TestWrapper>
    )

    await waitFor(() => {
      // Check if the total monthly cost is calculated correctly
      expect(screen.getByText('$25.98')).toBeInTheDocument() // 15.99 + 9.99
      
      // Check if subscription count is correct
      expect(screen.getByText('2')).toBeInTheDocument()
    })
  })

  test('switches between calendar and list view', async () => {
    render(
      <TestWrapper>
        <SubscriptionManager />
      </TestWrapper>
    )

    await waitFor(() => {
      expect(screen.getByText('Netflix')).toBeInTheDocument()
    })

    // Find and click the list view button
    const listViewButton = screen.getByRole('button', { name: /list view/i })
    await user.click(listViewButton)

    // Check if list view is active
    expect(screen.getByRole('table')).toBeInTheDocument()

    // Switch back to calendar view
    const calendarViewButton = screen.getByRole('button', { name: /calendar view/i })
    await user.click(calendarViewButton)

    // Check if calendar view is active
    expect(screen.getByRole('grid')).toBeInTheDocument()
  })

  test('opens subscription modal when adding new subscription', async () => {
    render(
      <TestWrapper>
        <SubscriptionManager />
      </TestWrapper>
    )

    // Find and click the add subscription button
    const addButton = screen.getByRole('button', { name: /add subscription/i })
    await user.click(addButton)

    // Check if modal opens
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByText(/add new subscription/i)).toBeInTheDocument()
  })

  test('filters subscriptions by category', async () => {
    render(
      <TestWrapper>
        <SubscriptionManager />
      </TestWrapper>
    )

    await waitFor(() => {
      expect(screen.getByText('Netflix')).toBeInTheDocument()
      expect(screen.getByText('Spotify')).toBeInTheDocument()
    })

    // Find and use the category filter
    const categoryFilter = screen.getByLabelText(/filter by category/i)
    await user.selectOptions(categoryFilter, 'Entertainment')

    // Both Netflix and Spotify should still be visible (both are Entertainment)
    expect(screen.getByText('Netflix')).toBeInTheDocument()
    expect(screen.getByText('Spotify')).toBeInTheDocument()
  })

  test('searches subscriptions by service name', async () => {
    render(
      <TestWrapper>
        <SubscriptionManager />
      </TestWrapper>
    )

    await waitFor(() => {
      expect(screen.getByText('Netflix')).toBeInTheDocument()
      expect(screen.getByText('Spotify')).toBeInTheDocument()
    })

    // Find and use the search input
    const searchInput = screen.getByPlaceholderText(/search subscriptions/i)
    await user.type(searchInput, 'Netflix')

    // Only Netflix should be visible
    expect(screen.getByText('Netflix')).toBeInTheDocument()
    expect(screen.queryByText('Spotify')).not.toBeInTheDocument()
  })

  test('handles theme toggle', async () => {
    render(
      <TestWrapper>
        <SubscriptionManager />
      </TestWrapper>
    )

    // Find the theme toggle button
    const themeToggle = screen.getByRole('button', { name: /toggle theme/i })
    
    // Click to toggle theme
    await user.click(themeToggle)

    // Check if the icon changed (assuming it shows a sun icon in dark mode)
    expect(screen.getByTestId('sun-icon')).toBeInTheDocument()
  })

  test('displays error state when API fails', async () => {
    // Mock a failed API response
    global.fetch = jest.fn().mockRejectedValueOnce(new Error('API Error'))

    render(
      <TestWrapper>
        <SubscriptionManager />
      </TestWrapper>
    )

    // Wait for error state
    await waitFor(() => {
      expect(screen.getByText(/error loading subscriptions/i)).toBeInTheDocument()
    })
  })

  test('displays loading state initially', () => {
    render(
      <TestWrapper>
        <SubscriptionManager />
      </TestWrapper>
    )

    // Check for loading indicator
    expect(screen.getByRole('status')).toBeInTheDocument()
  })

  test('handles empty subscription state', async () => {
    // Mock empty response
    global.fetch = jest.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        success: true,
        data: { subscriptions: [] }
      })
    })

    render(
      <TestWrapper>
        <SubscriptionManager />
      </TestWrapper>
    )

    await waitFor(() => {
      expect(screen.getByText(/no subscriptions found/i)).toBeInTheDocument()
    })
  })
})

describe('Subscription Form', () => {
  let user

  beforeEach(() => {
    user = userEvent.setup()
  })

  test('validates required fields', async () => {
    render(
      <TestWrapper>
        <SubscriptionManager />
      </TestWrapper>
    )

    // Open the modal
    const addButton = screen.getByRole('button', { name: /add subscription/i })
    await user.click(addButton)

    // Try to submit without filling required fields
    const submitButton = screen.getByRole('button', { name: /save subscription/i })
    await user.click(submitButton)

    // Check for validation messages
    expect(screen.getByText(/service name is required/i)).toBeInTheDocument()
    expect(screen.getByText(/cost is required/i)).toBeInTheDocument()
  })

  test('submits form with valid data', async () => {
    // Mock successful submission
    global.fetch = jest.fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, data: { subscriptions: [] } })
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, data: { id: 'new-subscription-id' } })
      })

    render(
      <TestWrapper>
        <SubscriptionManager />
      </TestWrapper>
    )

    // Open the modal
    const addButton = screen.getByRole('button', { name: /add subscription/i })
    await user.click(addButton)

    // Fill in the form
    await user.type(screen.getByLabelText(/service name/i), 'Disney+')
    await user.type(screen.getByLabelText(/cost/i), '7.99')
    await user.selectOptions(screen.getByLabelText(/billing cycle/i), 'monthly')
    await user.selectOptions(screen.getByLabelText(/category/i), 'Entertainment')

    // Submit the form
    const submitButton = screen.getByRole('button', { name: /save subscription/i })
    await user.click(submitButton)

    // Check if the API was called correctly
    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith('/api/subscriptions', expect.objectContaining({
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: expect.stringContaining('Disney+')
      }))
    })
  })
})

describe('Accessibility Tests', () => {
  test('dashboard has proper ARIA labels', async () => {
    render(
      <TestWrapper>
        <SubscriptionManager />
      </TestWrapper>
    )

    // Check for proper ARIA labels
    expect(screen.getByRole('main')).toBeInTheDocument()
    expect(screen.getByRole('navigation')).toBeInTheDocument()
    
    // Check for accessible buttons
    const buttons = screen.getAllByRole('button')
    buttons.forEach(button => {
      expect(button).toHaveAttribute('aria-label')
    })
  })

  test('keyboard navigation works', async () => {
    const user = userEvent.setup()
    
    render(
      <TestWrapper>
        <SubscriptionManager />
      </TestWrapper>
    )

    // Tab through interactive elements
    await user.tab()
    expect(document.activeElement).toHaveAttribute('role', 'button')

    await user.tab()
    expect(document.activeElement).toHaveAttribute('role', 'button')
  })

  test('screen reader announcements are present', () => {
    render(
      <TestWrapper>
        <SubscriptionManager />
      </TestWrapper>
    )

    // Check for screen reader only text
    const srOnly = screen.getByText(/loading subscriptions/i)
    expect(srOnly).toHaveClass('sr-only')
  })
})
