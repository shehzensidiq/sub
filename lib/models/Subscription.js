import mongoose from 'mongoose'
import { 
  calculateNextBillingDate, 
  getDaysUntilBilling, 
  getBillingStatus,
  calculateMonthlyCost,
  calculateAnnualCost 
} from '../dateUtils.js'

const subscriptionSchema = new mongoose.Schema({
  // User reference
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User ID is required'],
    index: true
  },
  
  // Service Information
  serviceName: {
    type: String,
    required: [true, 'Service name is required'],
    trim: true,
    maxlength: [100, 'Service name cannot exceed 100 characters']
  },
  
  serviceUrl: {
    type: String,
    trim: true,
    match: [/^https?:\/\/.+/, 'Please provide a valid URL']
  },
  
  paymentUrl: {
    type: String,
    trim: true,
    match: [/^https?:\/\/.+/, 'Please provide a valid URL']
  },
  
  serviceLogo: {
    type: String,
    trim: true
  },
  
  serviceDescription: {
    type: String,
    maxlength: [500, 'Description cannot exceed 500 characters']
  },
  
  // Category reference
  category: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
    required: [true, 'Category is required']
  },
  
  // Billing Information
  cost: {
    amount: {
      type: Number,
      required: [true, 'Cost amount is required'],
      min: [0, 'Cost cannot be negative']
    },
    currency: {
      type: String,
      required: [true, 'Currency is required'],
      default: 'USD',
      enum: ['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'JPY', 'INR', 'CNY', 'CHF', 'SEK', 'NOK', 'DKK', 'PLN', 'BRL', 'RUB', 'KRW', 'SGD', 'HKD', 'MXN', 'ZAR']
    }
  },
  
  billingCycle: {
    type: String,
    enum: ['weekly', 'monthly', 'quarterly', 'yearly', 'lifetime', 'trial'],
    required: [true, 'Billing cycle is required']
  },
  
  // Important Dates
  startDate: {
    type: Date,
    required: [true, 'Start date is required']
  },
  
  nextBillingDate: {
    type: Date,
    required: [true, 'Next billing date is required']
  },
  
  endDate: {
    type: Date,
    default: null // For cancelled subscriptions
  },
  
  // Status & Management
  status: {
    type: String,
    enum: ['active', 'canceled', 'paused', 'expired'],
    default: 'active'
  },
  
  canceledAt: {
    type: Date,
    default: null
  },
  
  cancelEffectiveDate: {
    type: Date,
    default: null
  },
  
  timezone: {
    type: String,
    default: 'Asia/Kolkata'
  },
  
  events: [{
    type: {
      type: String,
      enum: ['CREATED', 'RENEWED', 'CANCELED', 'RESUMED', 'PAUSED']
    },
    at: {
      type: Date,
      default: Date.now
    },
    meta: {
      type: mongoose.Schema.Types.Mixed
    }
  }],
  
  autoRenewal: {
    type: Boolean,
    default: true
  },
  
  // Notifications
  reminderDays: {
    type: Number,
    default: 3,
    min: [1, 'Reminder days must be at least 1'],
    max: [30, 'Reminder days cannot exceed 30']
  },
  
  lastNotificationSent: {
    type: Date,
    default: null
  },
  
  // Payment Method
  paymentMethod: {
    type: String,
    enum: ['credit_card', 'debit_card', 'paypal', 'bank_transfer', 'apple_pay', 'google_pay', 'other'],
    default: 'credit_card'
  },
  
  // Additional Information
  notes: {
    type: String,
    maxlength: [1000, 'Notes cannot exceed 1000 characters']
  },
  
  // Tags for organization
  tags: [{
    type: String,
    trim: true,
    maxlength: [50, 'Tag cannot exceed 50 characters']
  }],
  
  // Trial Information
  trial: {
    isTrialActive: {
      type: Boolean,
      default: false
    },
    trialEndDate: Date,
    trialDuration: Number // in days
  },
  
  // Billing History Reference
  billingHistory: [{
    date: Date,
    amount: Number,
    currency: String,
    status: {
      type: String,
      enum: ['paid', 'failed', 'pending', 'refunded']
    }
  }]
  
}, {
  timestamps: true
})

// Indexes for performance
subscriptionSchema.index({ userId: 1, status: 1 })
subscriptionSchema.index({ nextBillingDate: 1, status: 1 })
subscriptionSchema.index({ status: 1 })
subscriptionSchema.index({ category: 1 })
subscriptionSchema.index({ userId: 1, serviceName: 1 })
subscriptionSchema.index({ userId: 1, cancelEffectiveDate: 1 })

// Virtual for monthly cost calculation
subscriptionSchema.virtual('monthlyCost').get(function() {
  return calculateMonthlyCost(this.cost.amount, this.billingCycle)
})

// Virtual for annual cost calculation
subscriptionSchema.virtual('annualCost').get(function() {
  return calculateAnnualCost(this.cost.amount, this.billingCycle)
})

// Virtual for days until next billing
subscriptionSchema.virtual('daysUntilBilling').get(function() {
  return getDaysUntilBilling(this.nextBillingDate)
})

// Virtual for billing status
subscriptionSchema.virtual('billingStatus').get(function() {
  return getBillingStatus(this.nextBillingDate, this.reminderDays)
})

// Method to calculate next billing date
subscriptionSchema.methods.calculateNextBillingDate = function() {
  if (this.billingCycle === 'lifetime') return null
  
  const currentDate = this.nextBillingDate || this.startDate
  return calculateNextBillingDate(currentDate, this.billingCycle)
}

// Method to update next billing date
subscriptionSchema.methods.updateNextBillingDate = function() {
  if (this.billingCycle === 'lifetime') return this
  
  const nextDate = this.calculateNextBillingDate()
  if (nextDate) {
    this.nextBillingDate = nextDate
  }
  
  return this
}

// Pre-save middleware to update next billing date if needed
subscriptionSchema.pre('save', function(next) {
  // Ensure consistent date handling by using startOfDay on startDate
  if (this.startDate) {
    // Use startOfDay from date-fns to eliminate time component inconsistencies
    const { startOfDay } = require('date-fns');
    this.startDate = startOfDay(new Date(this.startDate));
  }
  
  // If billing cycle or start date changed, recalculate next billing date
  if (this.isModified('billingCycle') || this.isModified('startDate')) {
    if (this.billingCycle !== 'lifetime') {
      const nextDate = calculateNextBillingDate(this.startDate, this.billingCycle)
      if (nextDate) {
        this.nextBillingDate = nextDate
      }
    } else {
      this.nextBillingDate = null
    }
  }
  
  // Handle status change to canceled
  if (this.isModified('status')) {
    if (this.status === 'canceled' && !this.endDate) {
      this.endDate = new Date()
    } else if (this.status === 'active' && this.isModified('status') && this._oldStatus === 'canceled') {
      // If resuming from canceled state
      this.endDate = null
      this.canceledAt = null
      this.cancelEffectiveDate = null
    }
  }
  
  next()
})

// Static method to find subscriptions due for billing
subscriptionSchema.statics.findDueForBilling = function(daysAhead = 3) {
  const today = new Date()
  const futureDate = new Date()
  futureDate.setDate(today.getDate() + daysAhead)
  
  return this.find({
    status: 'active',
    nextBillingDate: {
      $gte: today,
      $lte: futureDate
    }
  }).populate('userId category')
}

// Static method to find overdue subscriptions
subscriptionSchema.statics.findOverdue = function() {
  const today = new Date()
  
  return this.find({
    status: 'active',
    nextBillingDate: {
      $lt: today
    }
  }).populate('userId category')
}

export default mongoose.models.Subscription || mongoose.model('Subscription', subscriptionSchema)
