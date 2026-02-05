import { Analytics } from '@segment/analytics-node'
import { log } from '../logging/logger.js'
import { cache } from '../cache/cacheManager.js'

class AnalyticsService {
  constructor() {
    this.segment = null
    this.isSegmentAvailable = false
    this.eventQueue = []
    this.userProperties = new Map()
  }

  async initialize() {
    try {
      if (process.env.SEGMENT_WRITE_KEY) {
        this.segment = new Analytics({
          writeKey: process.env.SEGMENT_WRITE_KEY,
          flushAt: 20,
          flushInterval: 10000
        })
        this.isSegmentAvailable = true
        log.info('Segment Analytics initialized')
      } else {
        log.info('Segment write key not provided, analytics will be stored locally')
      }
    } catch (error) {
      log.error('Failed to initialize Segment Analytics', error)
      this.isSegmentAvailable = false
    }
  }

  // Track events
  async track(userId, event, properties = {}, options = {}) {
    const eventData = {
      userId: userId?.toString(),
      event,
      properties: {
        ...properties,
        timestamp: new Date().toISOString(),
        source: 'subscription-manager'
      },
      context: {
        app: {
          name: 'Subscription Manager',
          version: process.env.APP_VERSION || '1.0.0'
        }
      },
      ...options
    }

    try {
      if (this.isSegmentAvailable && this.segment) {
        this.segment.track(eventData)
      } else {
        // Store locally if Segment is not available
        this.eventQueue.push(eventData)
        log.debug('Event queued locally', { event, userId })
      }

      // Log important events
      log.info('Analytics event tracked', {
        userId,
        event,
        properties: Object.keys(properties)
      })
    } catch (error) {
      log.error('Failed to track analytics event', error, { event, userId })
    }
  }

  // Identify users
  async identify(userId, traits = {}) {
    const identifyData = {
      userId: userId?.toString(),
      traits: {
        ...traits,
        lastSeen: new Date().toISOString()
      }
    }

    try {
      if (this.isSegmentAvailable && this.segment) {
        this.segment.identify(identifyData)
      }

      // Store user properties locally
      this.userProperties.set(userId?.toString(), identifyData.traits)
      
      log.debug('User identified', { userId, traits: Object.keys(traits) })
    } catch (error) {
      log.error('Failed to identify user', error, { userId })
    }
  }

  // Track page views
  async page(userId, name, category = null, properties = {}) {
    const pageData = {
      userId: userId?.toString(),
      name,
      category,
      properties: {
        ...properties,
        timestamp: new Date().toISOString(),
        url: properties.url || `/${name.toLowerCase().replace(/\s+/g, '-')}`
      }
    }

    try {
      if (this.isSegmentAvailable && this.segment) {
        this.segment.page(pageData)
      }

      log.debug('Page view tracked', { userId, name, category })
    } catch (error) {
      log.error('Failed to track page view', error, { userId, name })
    }
  }

  // Get local analytics data
  getLocalAnalytics(userId, timeframe = '30d') {
    const userEvents = this.eventQueue.filter(event => 
      event.userId === userId?.toString()
    )

    const now = new Date()
    const timeframeMs = this.parseTimeframe(timeframe)
    const startDate = new Date(now.getTime() - timeframeMs)

    const filteredEvents = userEvents.filter(event => 
      new Date(event.properties.timestamp) >= startDate
    )

    return {
      totalEvents: filteredEvents.length,
      events: filteredEvents,
      eventTypes: [...new Set(filteredEvents.map(e => e.event))],
      timeframe,
      startDate: startDate.toISOString(),
      endDate: now.toISOString()
    }
  }

  parseTimeframe(timeframe) {
    const unit = timeframe.slice(-1)
    const value = parseInt(timeframe.slice(0, -1))
    
    switch (unit) {
      case 'd':
        return value * 24 * 60 * 60 * 1000
      case 'h':
        return value * 60 * 60 * 1000
      case 'm':
        return value * 60 * 1000
      default:
        return 30 * 24 * 60 * 60 * 1000 // Default to 30 days
    }
  }
}

// Create singleton instance
const analyticsService = new AnalyticsService()

// Business-specific tracking functions
export const trackSubscriptionEvents = {
  // Subscription lifecycle
  created: (userId, subscription) => analyticsService.track(userId, 'Subscription Created', {
    subscriptionId: subscription._id?.toString(),
    serviceName: subscription.service?.name,
    category: subscription.service?.category,
    cost: subscription.cost?.amount,
    currency: subscription.cost?.currency,
    billingCycle: subscription.billingCycle,
    source: subscription.source || 'manual'
  }),

  updated: (userId, subscriptionId, changes) => analyticsService.track(userId, 'Subscription Updated', {
    subscriptionId: subscriptionId?.toString(),
    changes: Object.keys(changes),
    changeCount: Object.keys(changes).length
  }),

  deleted: (userId, subscription) => analyticsService.track(userId, 'Subscription Deleted', {
    subscriptionId: subscription._id?.toString(),
    serviceName: subscription.service?.name,
    category: subscription.service?.category,
    cost: subscription.cost?.amount,
    hadReminders: subscription.reminderEnabled,
    daysActive: subscription.createdAt ? 
      Math.floor((Date.now() - new Date(subscription.createdAt)) / (1000 * 60 * 60 * 24)) : 0
  }),

  paused: (userId, subscriptionId, reason) => analyticsService.track(userId, 'Subscription Paused', {
    subscriptionId: subscriptionId?.toString(),
    reason
  }),

  resumed: (userId, subscriptionId) => analyticsService.track(userId, 'Subscription Resumed', {
    subscriptionId: subscriptionId?.toString()
  }),

  // Reminder and notification events
  reminderSent: (userId, subscriptionId, type, daysUntilBilling) => analyticsService.track(userId, 'Reminder Sent', {
    subscriptionId: subscriptionId?.toString(),
    reminderType: type,
    daysUntilBilling,
    channel: 'email' // Could be email, push, etc.
  }),

  reminderOpened: (userId, subscriptionId, reminderType) => analyticsService.track(userId, 'Reminder Opened', {
    subscriptionId: subscriptionId?.toString(),
    reminderType
  }),

  // Payment tracking
  paymentProcessed: (userId, subscriptionId, amount, currency, status) => analyticsService.track(userId, 'Payment Processed', {
    subscriptionId: subscriptionId?.toString(),
    amount,
    currency,
    status,
    paymentMethod: 'auto' // Could be expanded
  }),

  paymentFailed: (userId, subscriptionId, amount, currency, reason) => analyticsService.track(userId, 'Payment Failed', {
    subscriptionId: subscriptionId?.toString(),
    amount,
    currency,
    failureReason: reason
  })
}

export const trackUserEvents = {
  // Authentication
  login: (userId, method = 'email', success = true) => analyticsService.track(userId, 'User Login', {
    method,
    success,
    timestamp: new Date().toISOString()
  }),

  logout: (userId, sessionDuration) => analyticsService.track(userId, 'User Logout', {
    sessionDuration // in minutes
  }),

  register: (userId, method = 'email', referrer = null) => {
    analyticsService.track(userId, 'User Registered', {
      method,
      referrer,
      timestamp: new Date().toISOString()
    })

    // Also identify the user
    analyticsService.identify(userId, {
      registrationDate: new Date().toISOString(),
      registrationMethod: method,
      referrer
    })
  },

  // Profile updates
  profileUpdated: (userId, fields) => analyticsService.track(userId, 'Profile Updated', {
    updatedFields: fields,
    fieldCount: fields.length
  }),

  passwordChanged: (userId) => analyticsService.track(userId, 'Password Changed'),

  // Preferences
  preferencesUpdated: (userId, preferences) => analyticsService.track(userId, 'Preferences Updated', {
    preferences: Object.keys(preferences),
    currency: preferences.currency,
    notifications: preferences.notifications
  }),

  // Engagement
  dailyActive: (userId) => analyticsService.track(userId, 'Daily Active User'),
  
  weeklyActive: (userId) => analyticsService.track(userId, 'Weekly Active User'),

  // Feature usage
  featureUsed: (userId, featureName, context = {}) => analyticsService.track(userId, 'Feature Used', {
    feature: featureName,
    ...context
  })
}

export const trackUIEvents = {
  // Page views
  pageView: (userId, pageName, category = null, properties = {}) => 
    analyticsService.page(userId, pageName, category, properties),

  // Dashboard interactions
  dashboardView: (userId, viewType = 'calendar') => analyticsService.track(userId, 'Dashboard Viewed', {
    viewType,
    timestamp: new Date().toISOString()
  }),

  // Search and filtering
  search: (userId, query, filters = {}, resultCount = 0) => analyticsService.track(userId, 'Search Performed', {
    query: query?.substring(0, 100), // Truncate for privacy
    hasQuery: !!query,
    filterCount: Object.keys(filters).length,
    filters: Object.keys(filters),
    resultCount
  }),

  filterApplied: (userId, filterType, filterValue) => analyticsService.track(userId, 'Filter Applied', {
    filterType,
    filterValue
  }),

  // Export and sharing
  dataExported: (userId, format, itemCount) => analyticsService.track(userId, 'Data Exported', {
    format,
    itemCount,
    timestamp: new Date().toISOString()
  }),

  // Errors and issues
  errorEncountered: (userId, errorType, errorMessage, context = {}) => analyticsService.track(userId, 'Error Encountered', {
    errorType,
    errorMessage: errorMessage?.substring(0, 200),
    context
  }),

  // Performance
  performanceMetric: (userId, metricName, value, context = {}) => analyticsService.track(userId, 'Performance Metric', {
    metric: metricName,
    value,
    ...context
  })
}

export const trackBusinessMetrics = {
  // Revenue and cost analysis
  monthlySpendingCalculated: (userId, totalSpending, subscriptionCount, categories) => 
    analyticsService.track(userId, 'Monthly Spending Calculated', {
      totalSpending,
      subscriptionCount,
      categoryCount: Object.keys(categories).length,
      topCategory: Object.entries(categories).sort(([,a], [,b]) => b - a)[0]?.[0]
    }),

  // Budget tracking
  budgetCreated: (userId, budget) => analyticsService.track(userId, 'Budget Created', {
    budgetId: budget._id?.toString(),
    amount: budget.amount,
    currency: budget.currency,
    period: budget.period,
    categories: budget.categories?.length || 0
  }),

  budgetExceeded: (userId, budgetId, overage, percentage) => analyticsService.track(userId, 'Budget Exceeded', {
    budgetId: budgetId?.toString(),
    overage,
    percentage
  }),

  // Insights and recommendations
  insightGenerated: (userId, insightType, priority, potentialSavings = 0) => 
    analyticsService.track(userId, 'Insight Generated', {
      insightType,
      priority,
      potentialSavings
    }),

  recommendationAccepted: (userId, recommendationType, subscriptionId = null) => 
    analyticsService.track(userId, 'Recommendation Accepted', {
      recommendationType,
      subscriptionId: subscriptionId?.toString()
    }),

  // Retention and churn indicators
  lastActiveDate: (userId) => analyticsService.identify(userId, {
    lastActiveDate: new Date().toISOString()
  }),

  subscriptionCountChange: (userId, oldCount, newCount, changeType) => 
    analyticsService.track(userId, 'Subscription Count Changed', {
      oldCount,
      newCount,
      change: newCount - oldCount,
      changeType // 'increase' or 'decrease'
    })
}

// Initialize analytics
export const initializeAnalytics = () => analyticsService.initialize()

// Get analytics data
export const getAnalytics = (userId, timeframe) => analyticsService.getLocalAnalytics(userId, timeframe)

// Helper function to track user journey
export const trackUserJourney = (userId, journeyStep, metadata = {}) => {
  analyticsService.track(userId, 'User Journey', {
    step: journeyStep,
    timestamp: new Date().toISOString(),
    ...metadata
  })
}

// Batch tracking for performance
export const batchTrack = async (events) => {
  for (const event of events) {
    await analyticsService.track(event.userId, event.event, event.properties)
  }
}

export default {
  analyticsService,
  initializeAnalytics,
  trackSubscriptionEvents,
  trackUserEvents,
  trackUIEvents,
  trackBusinessMetrics,
  getAnalytics,
  trackUserJourney,
  batchTrack
}
