import mongoose from 'mongoose'

const budgetSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User ID is required'],
    index: true
  },
  
  name: {
    type: String,
    required: [true, 'Budget name is required'],
    trim: true,
    maxlength: [100, 'Budget name cannot exceed 100 characters']
  },
  
  description: {
    type: String,
    maxlength: [500, 'Description cannot exceed 500 characters']
  },
  
  // Budget amount
  amount: {
    type: Number,
    required: [true, 'Budget amount is required'],
    min: [0, 'Budget amount cannot be negative']
  },
  
  currency: {
    type: String,
    required: [true, 'Currency is required'],
    default: 'USD',
    enum: ['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'JPY', 'INR', 'CNY', 'CHF', 'SEK', 'NOK', 'DKK', 'PLN', 'BRL', 'RUB', 'KRW', 'SGD', 'HKD', 'MXN', 'ZAR']
  },
  
  // Time period
  period: {
    type: String,
    enum: ['weekly', 'monthly', 'quarterly', 'yearly'],
    required: [true, 'Budget period is required']
  },
  
  // Date range for this budget
  startDate: {
    type: Date,
    required: [true, 'Start date is required']
  },
  
  endDate: {
    type: Date,
    required: [true, 'End date is required']
  },
  
  // Categories included in this budget
  categories: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category'
  }],
  
  // Include all categories if none specified
  includeAllCategories: {
    type: Boolean,
    default: false
  },
  
  // Current spending (calculated field)
  currentSpent: {
    type: Number,
    default: 0
  },
  
  // Alert thresholds
  alertThresholds: [{
    percentage: {
      type: Number,
      required: true,
      min: 1,
      max: 100
    },
    isTriggered: {
      type: Boolean,
      default: false
    },
    triggeredAt: Date,
    message: String
  }],
  
  // Default alert at 80%
  defaultAlertAt: {
    type: Number,
    default: 80,
    min: 1,
    max: 100
  },
  
  // Status
  isActive: {
    type: Boolean,
    default: true
  },
  
  // Auto-renew for next period
  autoRenew: {
    type: Boolean,
    default: false
  },
  
  // Rollover unused budget
  rolloverUnused: {
    type: Boolean,
    default: false
  }
  
}, {
  timestamps: true
})

// Indexes
budgetSchema.index({ userId: 1, isActive: 1 })
budgetSchema.index({ userId: 1, period: 1, startDate: -1 })
budgetSchema.index({ endDate: 1, isActive: 1 })

// Virtual for remaining budget
budgetSchema.virtual('remainingAmount').get(function() {
  return Math.max(0, this.amount - this.currentSpent)
})

// Virtual for spent percentage
budgetSchema.virtual('spentPercentage').get(function() {
  if (this.amount === 0) return 0
  return Math.min(100, (this.currentSpent / this.amount) * 100)
})

// Virtual for budget status
budgetSchema.virtual('status').get(function() {
  const percentage = this.spentPercentage
  
  if (percentage >= 100) return 'exceeded'
  if (percentage >= this.defaultAlertAt) return 'warning'
  if (percentage >= 50) return 'on_track'
  return 'under_budget'
})

// Virtual for days remaining in budget period
budgetSchema.virtual('daysRemaining').get(function() {
  const today = new Date()
  const endDate = new Date(this.endDate)
  
  if (endDate < today) return 0
  
  const diffTime = endDate - today
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24))
})

// Virtual for daily budget remaining
budgetSchema.virtual('dailyBudgetRemaining').get(function() {
  const daysLeft = this.daysRemaining
  const remainingAmount = this.remainingAmount
  
  if (daysLeft <= 0) return 0
  
  return remainingAmount / daysLeft
})

// Method to calculate current spent amount
budgetSchema.methods.calculateCurrentSpent = async function() {
  const Subscription = mongoose.model('Subscription')
  
  // Build match criteria
  const matchCriteria = {
    userId: this.userId,
    status: 'active',
    nextBillingDate: {
      $gte: this.startDate,
      $lte: this.endDate
    }
  }
  
  // Add category filter if specific categories are selected
  if (!this.includeAllCategories && this.categories.length > 0) {
    matchCriteria.category = { $in: this.categories }
  }
  
  try {
    const subscriptions = await Subscription.find(matchCriteria)
    
    let totalSpent = 0
    
    subscriptions.forEach(subscription => {
      // Convert to monthly cost for comparison
      let monthlyCost = subscription.cost.amount
      
      switch(subscription.billingCycle) {
        case 'weekly':
          monthlyCost = subscription.cost.amount * 4.33
          break
        case 'quarterly':
          monthlyCost = subscription.cost.amount / 3
          break
        case 'yearly':
          monthlyCost = subscription.cost.amount / 12
          break
        case 'lifetime':
          monthlyCost = 0 // No recurring cost
          break
      }
      
      // Convert budget period to monthly equivalent
      let periodMultiplier = 1
      switch(this.period) {
        case 'weekly':
          periodMultiplier = 1 / 4.33
          break
        case 'quarterly':
          periodMultiplier = 3
          break
        case 'yearly':
          periodMultiplier = 12
          break
      }
      
      totalSpent += monthlyCost * periodMultiplier
    })
    
    this.currentSpent = totalSpent
    return totalSpent
  } catch (error) {
    console.error('Error calculating current spent:', error)
    return this.currentSpent
  }
}

// Method to check alert thresholds
budgetSchema.methods.checkAlertThresholds = function() {
  const currentPercentage = this.spentPercentage
  const triggeredAlerts = []
  
  // Check custom thresholds
  this.alertThresholds.forEach(threshold => {
    if (currentPercentage >= threshold.percentage && !threshold.isTriggered) {
      threshold.isTriggered = true
      threshold.triggeredAt = new Date()
      triggeredAlerts.push(threshold)
    }
  })
  
  // Check default threshold
  if (currentPercentage >= this.defaultAlertAt) {
    const existingAlert = this.alertThresholds.find(t => t.percentage === this.defaultAlertAt)
    if (!existingAlert) {
      const defaultAlert = {
        percentage: this.defaultAlertAt,
        isTriggered: true,
        triggeredAt: new Date(),
        message: `You've reached ${this.defaultAlertAt}% of your budget limit`
      }
      this.alertThresholds.push(defaultAlert)
      triggeredAlerts.push(defaultAlert)
    }
  }
  
  return triggeredAlerts
}

// Method to reset for new period
budgetSchema.methods.resetForNewPeriod = function() {
  // Calculate new start and end dates
  const newStartDate = new Date(this.endDate)
  const newEndDate = new Date(this.endDate)
  
  switch(this.period) {
    case 'weekly':
      newEndDate.setDate(newEndDate.getDate() + 7)
      break
    case 'monthly':
      newEndDate.setMonth(newEndDate.getMonth() + 1)
      break
    case 'quarterly':
      newEndDate.setMonth(newEndDate.getMonth() + 3)
      break
    case 'yearly':
      newEndDate.setFullYear(newEndDate.getFullYear() + 1)
      break
  }
  
  // Rollover unused budget if enabled
  let newAmount = this.amount
  if (this.rolloverUnused && this.remainingAmount > 0) {
    newAmount += this.remainingAmount
  }
  
  // Reset values
  this.startDate = newStartDate
  this.endDate = newEndDate
  this.amount = newAmount
  this.currentSpent = 0
  this.alertThresholds = this.alertThresholds.map(threshold => ({
    ...threshold,
    isTriggered: false,
    triggeredAt: null
  }))
  
  return this
}

// Static method to find budgets that need renewal
budgetSchema.statics.findNeedingRenewal = function() {
  const today = new Date()
  
  return this.find({
    isActive: true,
    autoRenew: true,
    endDate: { $lte: today }
  })
}

// Static method to find budgets with alerts
budgetSchema.statics.findWithAlerts = function() {
  return this.find({
    isActive: true,
    'alertThresholds.isTriggered': true
  }).populate('userId')
}

// Pre-save middleware to validate dates and categories
budgetSchema.pre('save', function(next) {
  // Validate date range
  if (this.startDate >= this.endDate) {
    return next(new Error('End date must be after start date'))
  }
  
  // Ensure at least one category is specified if not including all
  if (!this.includeAllCategories && this.categories.length === 0) {
    return next(new Error('At least one category must be specified or enable include all categories'))
  }
  
  next()
})

export default mongoose.models.Budget || mongoose.model('Budget', budgetSchema)
