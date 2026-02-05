import joi from 'joi'
import { NextResponse } from 'next/server'

// Validation schemas for different data types
export const validationSchemas = {
  // User validation
  user: {
    register: joi.object({
      email: joi.string().email().required().messages({
        'string.email': 'Please provide a valid email address',
        'any.required': 'Email is required'
      }),
      password: joi.string().min(8).pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/).required().messages({
        'string.min': 'Password must be at least 8 characters long',
        'string.pattern.base': 'Password must contain at least one lowercase letter, one uppercase letter, one number, and one special character',
        'any.required': 'Password is required'
      }),
      firstName: joi.string().min(2).max(50).required().messages({
        'string.min': 'First name must be at least 2 characters',
        'string.max': 'First name cannot exceed 50 characters',
        'any.required': 'First name is required'
      }),
      lastName: joi.string().min(2).max(50).required().messages({
        'string.min': 'Last name must be at least 2 characters',
        'string.max': 'Last name cannot exceed 50 characters',
        'any.required': 'Last name is required'
      })
    }),

    login: joi.object({
      email: joi.string().email().required(),
      password: joi.string().required()
    }),

    update: joi.object({
      firstName: joi.string().min(2).max(50).optional(),
      lastName: joi.string().min(2).max(50).optional(),
      email: joi.string().email().optional(),
      preferences: joi.object({
        currency: joi.string().length(3).optional(),
        timezone: joi.string().optional(),
        notifications: joi.object({
          email: joi.boolean().optional(),
          push: joi.boolean().optional(),
          beforeDays: joi.number().min(1).max(30).optional()
        }).optional()
      }).optional()
    })
  },

  // Subscription validation
  subscription: {
    create: joi.object({
      serviceName: joi.string().min(1).max(100).required().messages({
        'string.min': 'Service name is required',
        'string.max': 'Service name cannot exceed 100 characters',
        'any.required': 'Service name is required'
      }),
      cost: joi.object({
        amount: joi.number().positive().precision(2).required().messages({
          'number.positive': 'Cost must be a positive number',
          'any.required': 'Cost amount is required'
        }),
        currency: joi.string().length(3).uppercase().required().messages({
          'string.length': 'Currency must be a 3-letter code',
          'any.required': 'Currency is required'
        })
      }).required(),
      billingCycle: joi.string().valid('weekly', 'monthly', 'quarterly', 'yearly').required().messages({
        'any.only': 'Billing cycle must be weekly, monthly, quarterly, or yearly',
        'any.required': 'Billing cycle is required'
      }),
      nextBillingDate: joi.date().min('now').required().messages({
        'date.min': 'Next billing date must be in the future',
        'any.required': 'Next billing date is required'
      }),
      category: joi.string().valid(
        'Entertainment',
        'Productivity', 
        'Development',
        'Design',
        'Storage',
        'Communication',
        'Health & Fitness',
        'Education',
        'Finance',
        'Other'
      ).required(),
      description: joi.string().max(500).optional(),
      tags: joi.array().items(joi.string().max(50)).max(10).optional(),
      isActive: joi.boolean().optional().default(true),
      reminderEnabled: joi.boolean().optional().default(true)
    }),

    update: joi.object({
      serviceName: joi.string().min(1).max(100).optional(),
      cost: joi.object({
        amount: joi.number().positive().precision(2).optional(),
        currency: joi.string().length(3).uppercase().optional()
      }).optional(),
      billingCycle: joi.string().valid('weekly', 'monthly', 'quarterly', 'yearly').optional(),
      nextBillingDate: joi.date().min('now').optional(),
      category: joi.string().valid(
        'Entertainment',
        'Productivity', 
        'Development',
        'Design',
        'Storage',
        'Communication',
        'Health & Fitness',
        'Education',
        'Finance',
        'Other'
      ).optional(),
      description: joi.string().max(500).optional(),
      tags: joi.array().items(joi.string().max(50)).max(10).optional(),
      isActive: joi.boolean().optional(),
      reminderEnabled: joi.boolean().optional()
    })
  },

  // Budget validation
  budget: {
    create: joi.object({
      name: joi.string().min(1).max(100).required(),
      amount: joi.number().positive().precision(2).required(),
      currency: joi.string().length(3).uppercase().required(),
      period: joi.string().valid('weekly', 'monthly', 'quarterly', 'yearly').required(),
      categories: joi.array().items(joi.string()).optional(),
      isActive: joi.boolean().optional().default(true)
    }),

    update: joi.object({
      name: joi.string().min(1).max(100).optional(),
      amount: joi.number().positive().precision(2).optional(),
      currency: joi.string().length(3).uppercase().optional(),
      period: joi.string().valid('weekly', 'monthly', 'quarterly', 'yearly').optional(),
      categories: joi.array().items(joi.string()).optional(),
      isActive: joi.boolean().optional()
    })
  },

  // Notification validation
  notification: {
    create: joi.object({
      type: joi.string().valid(
        'subscription_due',
        'payment_success',
        'payment_failed',
        'budget_exceeded',
        'system_update',
        'welcome'
      ).required(),
      title: joi.string().min(1).max(200).required(),
      message: joi.string().min(1).max(1000).required(),
      priority: joi.string().valid('low', 'medium', 'high', 'urgent').default('medium'),
      scheduledFor: joi.date().optional(),
      metadata: joi.object().optional()
    }),

    update: joi.object({
      isRead: joi.boolean().optional(),
      isArchived: joi.boolean().optional()
    })
  },

  // Search and filter validation
  search: joi.object({
    query: joi.string().max(200).optional(),
    category: joi.string().optional(),
    minCost: joi.number().min(0).optional(),
    maxCost: joi.number().min(0).optional(),
    billingCycle: joi.array().items(joi.string().valid('weekly', 'monthly', 'quarterly', 'yearly')).optional(),
    tags: joi.array().items(joi.string()).optional(),
    isActive: joi.boolean().optional(),
    sortBy: joi.string().valid('serviceName', 'cost', 'nextBillingDate', 'createdAt').optional(),
    sortOrder: joi.string().valid('asc', 'desc').optional(),
    page: joi.number().min(1).optional(),
    limit: joi.number().min(1).max(100).optional()
  }),

  // Pagination validation
  pagination: joi.object({
    page: joi.number().min(1).default(1),
    limit: joi.number().min(1).max(100).default(20),
    sortBy: joi.string().optional(),
    sortOrder: joi.string().valid('asc', 'desc').default('desc')
  })
}

// Validation middleware
export function validate(schema) {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
      convert: true
    })

    if (error) {
      const errorDetails = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message,
        value: detail.context?.value
      }))

      return NextResponse.json({
        error: 'Validation failed',
        details: errorDetails
      }, { status: 400 })
    }

    req.validatedData = value
    return next ? next() : value
  }
}

// Query parameter validation
export function validateQuery(schema) {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.query, {
      abortEarly: false,
      stripUnknown: true,
      convert: true
    })

    if (error) {
      const errorDetails = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
      }))

      return NextResponse.json({
        error: 'Query validation failed',
        details: errorDetails
      }, { status: 400 })
    }

    req.validatedQuery = value
    return next ? next() : value
  }
}

// Sanitization helpers
export const sanitize = {
  // Remove potentially dangerous characters
  string: (str) => {
    if (typeof str !== 'string') return str
    return str.trim().replace(/[<>\"']/g, '')
  },

  // Sanitize email
  email: (email) => {
    if (typeof email !== 'string') return email
    return email.toLowerCase().trim()
  },

  // Sanitize and validate MongoDB ObjectId
  objectId: (id) => {
    if (typeof id !== 'string') return null
    return /^[0-9a-fA-F]{24}$/.test(id) ? id : null
  },

  // Sanitize numeric values
  number: (num, min = null, max = null) => {
    const parsed = parseFloat(num)
    if (isNaN(parsed)) return null
    if (min !== null && parsed < min) return min
    if (max !== null && parsed > max) return max
    return parsed
  }
}

// Security headers validation
export const securityHeaders = {
  validateOrigin: (allowedOrigins = []) => {
    return (req, res, next) => {
      const origin = req.headers.origin
      
      if (process.env.NODE_ENV === 'development') {
        return next ? next() : true
      }

      if (!origin || !allowedOrigins.includes(origin)) {
        return NextResponse.json({
          error: 'Invalid origin'
        }, { status: 403 })
      }

      return next ? next() : true
    }
  },

  validateUserAgent: (req, res, next) => {
    const userAgent = req.headers['user-agent']
    
    if (!userAgent || userAgent.length > 500) {
      return NextResponse.json({
        error: 'Invalid user agent'
      }, { status: 400 })
    }

    return next ? next() : true
  }
}

export default {
  validationSchemas,
  validate,
  validateQuery,
  sanitize,
  securityHeaders
}
