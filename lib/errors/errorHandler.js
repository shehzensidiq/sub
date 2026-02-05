import { NextResponse } from 'next/server'
import { log } from '../logging/logger.js'

// Custom error classes for better error handling
export class AppError extends Error {
  constructor(message, statusCode = 500, isOperational = true, errorCode = null) {
    super(message)
    this.statusCode = statusCode
    this.isOperational = isOperational
    this.errorCode = errorCode
    this.timestamp = new Date().toISOString()

    Error.captureStackTrace(this, this.constructor)
  }
}

export class ValidationError extends AppError {
  constructor(message, errors = []) {
    super(message, 400, true, 'VALIDATION_ERROR')
    this.errors = errors
  }
}

export class AuthenticationError extends AppError {
  constructor(message = 'Authentication failed') {
    super(message, 401, true, 'AUTHENTICATION_ERROR')
  }
}

export class AuthorizationError extends AppError {
  constructor(message = 'Access denied') {
    super(message, 403, true, 'AUTHORIZATION_ERROR')
  }
}

export class NotFoundError extends AppError {
  constructor(resource = 'Resource') {
    super(`${resource} not found`, 404, true, 'NOT_FOUND_ERROR')
  }
}

export class ConflictError extends AppError {
  constructor(message = 'Resource conflict') {
    super(message, 409, true, 'CONFLICT_ERROR')
  }
}

export class RateLimitError extends AppError {
  constructor(message = 'Rate limit exceeded', retryAfter = null) {
    super(message, 429, true, 'RATE_LIMIT_ERROR')
    this.retryAfter = retryAfter
  }
}

export class DatabaseError extends AppError {
  constructor(message = 'Database operation failed', originalError = null) {
    super(message, 500, false, 'DATABASE_ERROR')
    this.originalError = originalError
  }
}

export class ExternalServiceError extends AppError {
  constructor(service, message = 'External service unavailable', originalError = null) {
    super(`${service}: ${message}`, 503, false, 'EXTERNAL_SERVICE_ERROR')
    this.service = service
    this.originalError = originalError
  }
}

// Error response formatter
export const formatErrorResponse = (error, includeStack = false) => {
  const response = {
    success: false,
    error: {
      message: error.message,
      code: error.errorCode || 'INTERNAL_ERROR',
      timestamp: error.timestamp || new Date().toISOString()
    }
  }

  // Add specific error details
  if (error instanceof ValidationError && error.errors.length > 0) {
    response.error.details = error.errors
  }

  if (error instanceof RateLimitError && error.retryAfter) {
    response.error.retryAfter = error.retryAfter
  }

  // Include stack trace only in development
  if (includeStack && process.env.NODE_ENV === 'development') {
    response.error.stack = error.stack
  }

  // Add request ID if available
  if (error.requestId) {
    response.error.requestId = error.requestId
  }

  return response
}

// Main error handler middleware for Next.js API routes
export const errorHandler = (error, req = null, res = null) => {
  const requestId = req?.headers['x-request-id'] || `req-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
  
  // Add request ID to error
  error.requestId = requestId

  // Log the error
  const logContext = {
    requestId,
    method: req?.method,
    url: req?.url,
    userId: req?.user?.id,
    ip: req?.headers['x-forwarded-for'] || req?.connection?.remoteAddress,
    userAgent: req?.headers['user-agent']
  }

  if (error.isOperational) {
    // Operational errors (known errors we handle gracefully)
    log.warn(`Operational error: ${error.message}`, {
      ...logContext,
      errorCode: error.errorCode,
      statusCode: error.statusCode
    })
  } else {
    // Programming errors or unexpected issues
    log.error(`Unexpected error: ${error.message}`, error, logContext)
  }

  // Return formatted error response
  const statusCode = error.statusCode || 500
  const errorResponse = formatErrorResponse(
    error, 
    process.env.NODE_ENV === 'development'
  )

  if (res) {
    return res.status(statusCode).json(errorResponse)
  }

  return NextResponse.json(errorResponse, { status: statusCode })
}

// Async error wrapper for API routes
export const asyncHandler = (handler) => {
  return async (req, res) => {
    try {
      await handler(req, res)
    } catch (error) {
      return errorHandler(error, req, res)
    }
  }
}

// Database error handler
export const handleDatabaseError = (error, operation = 'Database operation') => {
  // MongoDB specific errors
  if (error.code === 11000) {
    // Duplicate key error
    const field = Object.keys(error.keyPattern || {})[0] || 'field'
    throw new ConflictError(`${field} already exists`)
  }

  if (error.name === 'ValidationError') {
    // Mongoose validation error
    const errors = Object.values(error.errors).map(err => ({
      field: err.path,
      message: err.message,
      value: err.value
    }))
    throw new ValidationError('Validation failed', errors)
  }

  if (error.name === 'CastError') {
    // Invalid ObjectId or type casting error
    throw new ValidationError(`Invalid ${error.path}: ${error.value}`)
  }

  if (error.name === 'MongoTimeoutError') {
    throw new DatabaseError('Database connection timeout')
  }

  if (error.name === 'MongoNetworkError') {
    throw new DatabaseError('Database network error')
  }

  // Generic database error
  log.error(`Database error in ${operation}`, error)
  throw new DatabaseError(`${operation} failed`, error)
}

// External service error handler
export const handleExternalServiceError = (service, error, operation = 'External service call') => {
  if (error.response) {
    // HTTP error response
    const status = error.response.status
    const message = error.response.data?.message || error.message

    if (status >= 400 && status < 500) {
      throw new ExternalServiceError(service, `Client error: ${message}`, error)
    }

    if (status >= 500) {
      throw new ExternalServiceError(service, `Server error: ${message}`, error)
    }
  }

  if (error.code === 'ECONNREFUSED' || error.code === 'ENOTFOUND') {
    throw new ExternalServiceError(service, 'Service unavailable', error)
  }

  if (error.code === 'ETIMEDOUT') {
    throw new ExternalServiceError(service, 'Service timeout', error)
  }

  log.error(`External service error in ${service}`, error)
  throw new ExternalServiceError(service, `${operation} failed`, error)
}

// Global unhandled error handlers
export const setupGlobalErrorHandlers = () => {
  process.on('uncaughtException', (error) => {
    log.error('Uncaught Exception', error, { fatal: true })
    
    // Graceful shutdown
    setTimeout(() => {
      process.exit(1)
    }, 1000)
  })

  process.on('unhandledRejection', (reason, promise) => {
    log.error('Unhandled Rejection', new Error(reason), { 
      promise: promise.toString(),
      fatal: true 
    })
    
    // Graceful shutdown
    setTimeout(() => {
      process.exit(1)
    }, 1000)
  })
}

// Error boundary helper for React components
export const withErrorBoundary = (Component, fallbackComponent = null) => {
  return class ErrorBoundary extends React.Component {
    constructor(props) {
      super(props)
      this.state = { hasError: false, error: null }
    }

    static getDerivedStateFromError(error) {
      return { hasError: true, error }
    }

    componentDidCatch(error, errorInfo) {
      log.error('React Error Boundary caught error', error, {
        componentStack: errorInfo.componentStack,
        errorBoundary: true
      })
    }

    render() {
      if (this.state.hasError) {
        if (fallbackComponent) {
          return fallbackComponent
        }

        return (
          <div className="error-fallback">
            <h2>Something went wrong</h2>
            <p>We're sorry, but something unexpected happened.</p>
            <button 
              onClick={() => this.setState({ hasError: false, error: null })}
              className="retry-button"
            >
              Try again
            </button>
          </div>
        )
      }

      return <Component {...this.props} />
    }
  }
}

// Success response formatter
export const successResponse = (data, message = 'Success', meta = {}) => {
  return {
    success: true,
    message,
    data,
    timestamp: new Date().toISOString(),
    ...meta
  }
}

// Pagination response formatter
export const paginatedResponse = (data, pagination, message = 'Success') => {
  return {
    success: true,
    message,
    data,
    pagination: {
      page: pagination.page,
      limit: pagination.limit,
      total: pagination.total,
      pages: Math.ceil(pagination.total / pagination.limit)
    },
    timestamp: new Date().toISOString()
  }
}

export default {
  AppError,
  ValidationError,
  AuthenticationError,
  AuthorizationError,
  NotFoundError,
  ConflictError,
  RateLimitError,
  DatabaseError,
  ExternalServiceError,
  errorHandler,
  asyncHandler,
  handleDatabaseError,
  handleExternalServiceError,
  setupGlobalErrorHandlers,
  withErrorBoundary,
  successResponse,
  paginatedResponse
}
