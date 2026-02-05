import winston from 'winston'
import path from 'path'

// Create logs directory if it doesn't exist
const logsDir = path.join(process.cwd(), 'logs')

// Custom format for structured logging
const customFormat = winston.format.combine(
  winston.format.timestamp({
    format: 'YYYY-MM-DD HH:mm:ss'
  }),
  winston.format.errors({ stack: true }),
  winston.format.printf(({ timestamp, level, message, stack, ...meta }) => {
    let log = `${timestamp} [${level.toUpperCase()}]: ${message}`
    
    if (Object.keys(meta).length > 0) {
      log += ` ${JSON.stringify(meta)}`
    }
    
    if (stack) {
      log += `\nStack: ${stack}`
    }
    
    return log
  })
)

// Create the logger
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: customFormat,
  defaultMeta: { service: 'subscription-manager' },
  transports: [
    // Write all logs with importance level of `error` or less to `error.log`
    new winston.transports.File({ 
      filename: path.join(logsDir, 'error.log'), 
      level: 'error',
      maxsize: 5242880, // 5MB
      maxFiles: 5
    }),
    
    // Write all logs with importance level of `info` or less to `combined.log`
    new winston.transports.File({ 
      filename: path.join(logsDir, 'combined.log'),
      maxsize: 5242880, // 5MB
      maxFiles: 5
    }),

    // Write auth-related logs to separate file
    new winston.transports.File({
      filename: path.join(logsDir, 'auth.log'),
      level: 'info',
      format: winston.format.combine(
        winston.format.label({ label: 'auth' }),
        customFormat
      )
    }),

    // Write API access logs
    new winston.transports.File({
      filename: path.join(logsDir, 'access.log'),
      level: 'info',
      format: winston.format.combine(
        winston.format.label({ label: 'access' }),
        customFormat
      )
    })
  ],
  
  // Handle uncaught exceptions
  exceptionHandlers: [
    new winston.transports.File({ 
      filename: path.join(logsDir, 'exceptions.log') 
    })
  ],

  // Handle unhandled promise rejections
  rejectionHandlers: [
    new winston.transports.File({ 
      filename: path.join(logsDir, 'rejections.log') 
    })
  ]
})

// If we're not in production, log to the console with a simple format
if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: winston.format.combine(
      winston.format.colorize(),
      winston.format.simple()
    )
  }))
}

// Enhanced logging functions with context
export const log = {
  // General logging
  info: (message, meta = {}) => {
    logger.info(message, { ...meta, timestamp: new Date().toISOString() })
  },

  error: (message, error = null, meta = {}) => {
    const errorMeta = {
      ...meta,
      timestamp: new Date().toISOString()
    }

    if (error) {
      errorMeta.error = {
        message: error.message,
        stack: error.stack,
        name: error.name
      }
    }

    logger.error(message, errorMeta)
  },

  warn: (message, meta = {}) => {
    logger.warn(message, { ...meta, timestamp: new Date().toISOString() })
  },

  debug: (message, meta = {}) => {
    logger.debug(message, { ...meta, timestamp: new Date().toISOString() })
  },

  // Authentication specific logging
  auth: {
    login: (userId, email, success = true, ip = null, userAgent = null) => {
      logger.info('User login attempt', {
        userId,
        email: email?.substring(0, 3) + '***', // Partial email for privacy
        success,
        ip,
        userAgent: userAgent?.substring(0, 100), // Truncate user agent
        timestamp: new Date().toISOString(),
        type: 'auth'
      })
    },

    logout: (userId, ip = null) => {
      logger.info('User logout', {
        userId,
        ip,
        timestamp: new Date().toISOString(),
        type: 'auth'
      })
    },

    register: (userId, email, ip = null) => {
      logger.info('User registration', {
        userId,
        email: email?.substring(0, 3) + '***',
        ip,
        timestamp: new Date().toISOString(),
        type: 'auth'
      })
    },

    passwordChange: (userId, ip = null) => {
      logger.info('Password change', {
        userId,
        ip,
        timestamp: new Date().toISOString(),
        type: 'auth'
      })
    }
  },

  // API access logging
  api: {
    request: (method, url, userId = null, ip = null, userAgent = null, duration = null) => {
      logger.info('API Request', {
        method,
        url,
        userId,
        ip,
        userAgent: userAgent?.substring(0, 100),
        duration,
        timestamp: new Date().toISOString(),
        type: 'access'
      })
    },

    error: (method, url, statusCode, error, userId = null, ip = null) => {
      logger.error('API Error', {
        method,
        url,
        statusCode,
        userId,
        ip,
        error: {
          message: error?.message,
          stack: error?.stack
        },
        timestamp: new Date().toISOString(),
        type: 'access'
      })
    }
  },

  // Business logic logging
  business: {
    subscriptionCreated: (userId, subscriptionId, serviceName) => {
      logger.info('Subscription created', {
        userId,
        subscriptionId,
        serviceName,
        timestamp: new Date().toISOString(),
        type: 'business'
      })
    },

    subscriptionUpdated: (userId, subscriptionId, changes) => {
      logger.info('Subscription updated', {
        userId,
        subscriptionId,
        changes: Object.keys(changes),
        timestamp: new Date().toISOString(),
        type: 'business'
      })
    },

    subscriptionDeleted: (userId, subscriptionId, serviceName) => {
      logger.info('Subscription deleted', {
        userId,
        subscriptionId,
        serviceName,
        timestamp: new Date().toISOString(),
        type: 'business'
      })
    },

    notificationSent: (userId, notificationId, type) => {
      logger.info('Notification sent', {
        userId,
        notificationId,
        type,
        timestamp: new Date().toISOString(),
        type: 'business'
      })
    },

    emailSent: (userId, emailType, recipient) => {
      logger.info('Email sent', {
        userId,
        emailType,
        recipient: recipient?.substring(0, 3) + '***',
        timestamp: new Date().toISOString(),
        type: 'business'
      })
    },

    paymentProcessed: (userId, subscriptionId, amount, currency, status) => {
      logger.info('Payment processed', {
        userId,
        subscriptionId,
        amount,
        currency,
        status,
        timestamp: new Date().toISOString(),
        type: 'business'
      })
    }
  },

  // Security logging
  security: {
    rateLimitHit: (ip, endpoint, limit) => {
      logger.warn('Rate limit exceeded', {
        ip,
        endpoint,
        limit,
        timestamp: new Date().toISOString(),
        type: 'security'
      })
    },

    suspiciousActivity: (userId, activity, details) => {
      logger.warn('Suspicious activity detected', {
        userId,
        activity,
        details,
        timestamp: new Date().toISOString(),
        type: 'security'
      })
    },

    validationError: (endpoint, errors, ip) => {
      logger.warn('Validation error', {
        endpoint,
        errors,
        ip,
        timestamp: new Date().toISOString(),
        type: 'security'
      })
    }
  }
}

// Performance monitoring
export const performance = {
  startTimer: (label) => {
    const start = Date.now()
    return {
      end: () => {
        const duration = Date.now() - start
        logger.debug(`Performance: ${label}`, {
          duration: `${duration}ms`,
          timestamp: new Date().toISOString(),
          type: 'performance'
        })
        return duration
      }
    }
  },

  logSlowQuery: (query, duration, threshold = 1000) => {
    if (duration > threshold) {
      logger.warn('Slow database query', {
        query: query.substring(0, 200), // Truncate long queries
        duration: `${duration}ms`,
        threshold: `${threshold}ms`,
        timestamp: new Date().toISOString(),
        type: 'performance'
      })
    }
  }
}

// Middleware for request logging
export const requestLogger = (req, res, next) => {
  const start = Date.now()
  const ip = req.headers['x-forwarded-for'] || req.connection.remoteAddress
  const userAgent = req.headers['user-agent']
  
  // Log the request
  log.api.request(
    req.method,
    req.url,
    req.user?.id,
    ip,
    userAgent
  )

  // Override res.end to log the response
  const originalEnd = res.end
  res.end = function(...args) {
    const duration = Date.now() - start
    
    // Log response
    if (res.statusCode >= 400) {
      log.api.error(
        req.method,
        req.url,
        res.statusCode,
        new Error(`HTTP ${res.statusCode}`),
        req.user?.id,
        ip
      )
    } else {
      log.api.request(
        req.method,
        req.url,
        req.user?.id,
        ip,
        userAgent,
        duration
      )
    }

    originalEnd.apply(this, args)
  }

  next()
}

export default logger
