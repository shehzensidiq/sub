import request from 'supertest'
import { createMocks } from 'node-mocks-http'
import handler from '../app/api/subscriptions/route'
import { connectToDatabase } from '../lib/database'
import jwt from 'jsonwebtoken'

// Mock the database connection
jest.mock('../lib/database')
jest.mock('../lib/models/Subscription')
jest.mock('../lib/models/User')

const mockDb = {
  collection: jest.fn(() => ({
    find: jest.fn(() => ({
      toArray: jest.fn()
    })),
    findOne: jest.fn(),
    insertOne: jest.fn(),
    updateOne: jest.fn(),
    deleteOne: jest.fn(),
    countDocuments: jest.fn(),
    aggregate: jest.fn(() => ({
      toArray: jest.fn()
    }))
  }))
}

// Mock user data
const mockUser = {
  _id: '507f1f77bcf86cd799439011',
  email: 'test@example.com',
  firstName: 'Test',
  lastName: 'User'
}

// Mock subscription data
const mockSubscriptions = [
  {
    _id: '507f1f77bcf86cd799439012',
    userId: '507f1f77bcf86cd799439011',
    service: {
      id: 'netflix',
      name: 'Netflix',
      icon: 'netflix',
      color: '#E50914',
      category: 'Entertainment'
    },
    cost: { amount: 15.99, currency: 'USD' },
    nextBillingDate: new Date('2025-09-15'),
    billingCycle: 'monthly',
    tags: ['entertainment'],
    isActive: true,
    reminderEnabled: true,
    createdAt: new Date('2025-08-15'),
    updatedAt: new Date('2025-08-15')
  }
]

// Helper function to create authenticated request
const createAuthenticatedRequest = (method = 'GET', body = null) => {
  const token = jwt.sign(
    { userId: mockUser._id, email: mockUser.email },
    process.env.JWT_SECRET || 'test-secret',
    { expiresIn: '1h' }
  )

  const { req, res } = createMocks({
    method,
    headers: {
      authorization: `Bearer ${token}`,
      'content-type': 'application/json'
    },
    body: body ? JSON.stringify(body) : undefined
  })

  return { req, res }
}

describe('/api/subscriptions', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    connectToDatabase.mockResolvedValue(mockDb)
  })

  describe('GET /api/subscriptions', () => {
    test('returns user subscriptions successfully', async () => {
      // Mock database response
      mockDb.collection().find().toArray.mockResolvedValue(mockSubscriptions)
      mockDb.collection().countDocuments.mockResolvedValue(1)

      const { req, res } = createAuthenticatedRequest('GET')

      await handler(req, res)

      expect(res._getStatusCode()).toBe(200)
      
      const data = JSON.parse(res._getData())
      expect(data.success).toBe(true)
      expect(data.data.subscriptions).toHaveLength(1)
      expect(data.data.subscriptions[0].service.name).toBe('Netflix')
      expect(data.pagination.total).toBe(1)
    })

    test('returns empty array for user with no subscriptions', async () => {
      mockDb.collection().find().toArray.mockResolvedValue([])
      mockDb.collection().countDocuments.mockResolvedValue(0)

      const { req, res } = createAuthenticatedRequest('GET')

      await handler(req, res)

      expect(res._getStatusCode()).toBe(200)
      
      const data = JSON.parse(res._getData())
      expect(data.success).toBe(true)
      expect(data.data.subscriptions).toHaveLength(0)
      expect(data.pagination.total).toBe(0)
    })

    test('handles pagination correctly', async () => {
      const { req, res } = createMocks({
        method: 'GET',
        query: { page: '2', limit: '10' },
        headers: {
          authorization: `Bearer ${jwt.sign(
            { userId: mockUser._id },
            process.env.JWT_SECRET || 'test-secret'
          )}`
        }
      })

      mockDb.collection().find().toArray.mockResolvedValue([])
      mockDb.collection().countDocuments.mockResolvedValue(0)

      await handler(req, res)

      expect(res._getStatusCode()).toBe(200)
      
      const data = JSON.parse(res._getData())
      expect(data.pagination.page).toBe(2)
      expect(data.pagination.limit).toBe(10)
    })

    test('returns 401 for unauthenticated requests', async () => {
      const { req, res } = createMocks({
        method: 'GET'
      })

      await handler(req, res)

      expect(res._getStatusCode()).toBe(401)
      
      const data = JSON.parse(res._getData())
      expect(data.success).toBe(false)
      expect(data.error.code).toBe('AUTHENTICATION_ERROR')
    })

    test('handles database errors gracefully', async () => {
      mockDb.collection().find().toArray.mockRejectedValue(new Error('Database error'))

      const { req, res } = createAuthenticatedRequest('GET')

      await handler(req, res)

      expect(res._getStatusCode()).toBe(500)
      
      const data = JSON.parse(res._getData())
      expect(data.success).toBe(false)
      expect(data.error.code).toBe('DATABASE_ERROR')
    })
  })

  describe('POST /api/subscriptions', () => {
    const validSubscriptionData = {
      serviceName: 'Disney+',
      cost: {
        amount: 7.99,
        currency: 'USD'
      },
      billingCycle: 'monthly',
      nextBillingDate: '2025-10-15',
      category: 'Entertainment',
      description: 'Streaming service',
      tags: ['entertainment', 'streaming'],
      reminderEnabled: true
    }

    test('creates subscription successfully with valid data', async () => {
      const insertResult = {
        insertedId: '507f1f77bcf86cd799439014',
        acknowledged: true
      }
      
      mockDb.collection().insertOne.mockResolvedValue(insertResult)
      mockDb.collection().findOne.mockResolvedValue({
        ...validSubscriptionData,
        _id: insertResult.insertedId,
        userId: mockUser._id
      })

      const { req, res } = createAuthenticatedRequest('POST', validSubscriptionData)

      await handler(req, res)

      expect(res._getStatusCode()).toBe(201)
      
      const data = JSON.parse(res._getData())
      expect(data.success).toBe(true)
      expect(data.data.serviceName).toBe('Disney+')
      expect(data.data.cost.amount).toBe(7.99)
    })

    test('validates required fields', async () => {
      const invalidData = {
        serviceName: '', // Empty service name
        cost: {
          amount: -5, // Negative amount
          currency: 'USD'
        }
      }

      const { req, res } = createAuthenticatedRequest('POST', invalidData)

      await handler(req, res)

      expect(res._getStatusCode()).toBe(400)
      
      const data = JSON.parse(res._getData())
      expect(data.success).toBe(false)
      expect(data.error.code).toBe('VALIDATION_ERROR')
      expect(data.error.details).toHaveLength(2) // Service name and cost validation
    })

    test('handles duplicate service names', async () => {
      mockDb.collection().findOne.mockResolvedValue(mockSubscriptions[0])

      const { req, res } = createAuthenticatedRequest('POST', {
        ...validSubscriptionData,
        serviceName: 'Netflix' // Duplicate
      })

      await handler(req, res)

      expect(res._getStatusCode()).toBe(409)
      
      const data = JSON.parse(res._getData())
      expect(data.success).toBe(false)
      expect(data.error.code).toBe('CONFLICT_ERROR')
    })

    test('returns 401 for unauthenticated requests', async () => {
      const { req, res } = createMocks({
        method: 'POST',
        body: JSON.stringify(validSubscriptionData)
      })

      await handler(req, res)

      expect(res._getStatusCode()).toBe(401)
    })
  })

  describe('Rate Limiting', () => {
    test('applies rate limiting to API requests', async () => {
      // Make multiple requests quickly
      const requests = Array.from({ length: 10 }, () => 
        createAuthenticatedRequest('GET')
      )

      mockDb.collection().find().toArray.mockResolvedValue([])

      const responses = await Promise.all(
        requests.map(({ req, res }) => handler(req, res))
      )

      // Some requests should be rate limited
      const rateLimitedResponses = responses.filter(response => 
        response && response._getStatusCode() === 429
      )

      expect(rateLimitedResponses.length).toBeGreaterThan(0)
    })
  })

  describe('Input Sanitization', () => {
    test('sanitizes malicious input', async () => {
      const maliciousData = {
        serviceName: '<script>alert("xss")</script>',
        cost: {
          amount: 9.99,
          currency: 'USD'
        },
        billingCycle: 'monthly',
        category: 'Entertainment',
        description: '<img src=x onerror=alert("xss")>'
      }

      const { req, res } = createAuthenticatedRequest('POST', maliciousData)

      // Mock successful insertion
      mockDb.collection().insertOne.mockResolvedValue({
        insertedId: '507f1f77bcf86cd799439015'
      })

      await handler(req, res)

      // Check that the malicious scripts are sanitized
      expect(mockDb.collection().insertOne).toHaveBeenCalledWith(
        expect.objectContaining({
          serviceName: expect.not.stringMatching(/<script>/),
          description: expect.not.stringMatching(/<img/)
        })
      )
    })
  })

  describe('Error Handling', () => {
    test('handles network timeouts gracefully', async () => {
      mockDb.collection().find().toArray.mockImplementation(() => {
        return new Promise((_, reject) => {
          setTimeout(() => reject(new Error('ETIMEDOUT')), 100)
        })
      })

      const { req, res } = createAuthenticatedRequest('GET')

      await handler(req, res)

      expect(res._getStatusCode()).toBe(500)
      
      const data = JSON.parse(res._getData())
      expect(data.success).toBe(false)
      expect(data.error.message).toContain('timeout')
    })

    test('handles malformed JSON requests', async () => {
      const { req, res } = createMocks({
        method: 'POST',
        headers: {
          authorization: `Bearer ${jwt.sign(
            { userId: mockUser._id },
            process.env.JWT_SECRET || 'test-secret'
          )}`,
          'content-type': 'application/json'
        },
        body: '{"invalid": json}'
      })

      await handler(req, res)

      expect(res._getStatusCode()).toBe(400)
      
      const data = JSON.parse(res._getData())
      expect(data.success).toBe(false)
      expect(data.error.message).toContain('Invalid JSON')
    })
  })

  describe('Performance Tests', () => {
    test('responds within acceptable time limits', async () => {
      mockDb.collection().find().toArray.mockResolvedValue(mockSubscriptions)

      const { req, res } = createAuthenticatedRequest('GET')

      const startTime = Date.now()
      await handler(req, res)
      const endTime = Date.now()

      const responseTime = endTime - startTime
      expect(responseTime).toBeLessThan(1000) // Should respond within 1 second
    })

    test('handles large datasets efficiently', async () => {
      // Create a large array of subscriptions
      const largeDataset = Array.from({ length: 1000 }, (_, index) => ({
        ...mockSubscriptions[0],
        _id: `507f1f77bcf86cd79943${String(index).padStart(4, '0')}`,
        serviceName: `Service ${index}`
      }))

      mockDb.collection().find().toArray.mockResolvedValue(largeDataset.slice(0, 20))
      mockDb.collection().countDocuments.mockResolvedValue(1000)

      const { req, res } = createAuthenticatedRequest('GET')

      const startTime = Date.now()
      await handler(req, res)
      const endTime = Date.now()

      expect(res._getStatusCode()).toBe(200)
      
      const responseTime = endTime - startTime
      expect(responseTime).toBeLessThan(2000) // Should handle large datasets within 2 seconds
    })
  })
})
