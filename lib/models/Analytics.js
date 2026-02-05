import mongoose from 'mongoose'

const analyticsSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User ID is required'],
    index: true
  },
  
  // Time period
  period: {
    type: String,
    enum: ['daily', 'weekly', 'monthly', 'quarterly', 'yearly'],
    required: [true, 'Period is required']
  },
  
  // Date for this analytics record
  date: {
    type: Date,
    required: [true, 'Date is required']
  },
  
  // Spending data
  totalSpent: {
    amount: {
      type: Number,
      default: 0
    },
    currency: {
      type: String,
      default: 'USD'
    }
  },
  
  // Category breakdown
  categorySpending: [{
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true
    },
    categoryName: String, // Denormalized for performance
    amount: {
      type: Number,
      default: 0
    },
    subscriptionCount: {
      type: Number,
      default: 0
    },
    percentage: {
      type: Number,
      default: 0
    }
  }],
  
  // Subscription statistics
  subscriptionStats: {
    active: {
      type: Number,
      default: 0
    },
    cancelled: {
      type: Number,
      default: 0
    },
    paused: {
      type: Number,
      default: 0
    },
    expired: {
      type: Number,
      default: 0
    },
    total: {
      type: Number,
      default: 0
    }
  },
  
  // New subscriptions added in this period
  newSubscriptions: {
    count: {
      type: Number,
      default: 0
    },
    totalCost: {
      type: Number,
      default: 0
    },
    services: [String] // List of service names
  },
  
  // Cancelled subscriptions in this period
  cancelledSubscriptions: {
    count: {
      type: Number,
      default: 0
    },
    totalSavings: {
      type: Number,
      default: 0
    },
    services: [String]
  },
  
  // Billing cycle breakdown
  billingCycleBreakdown: [{
    cycle: {
      type: String,
      enum: ['weekly', 'monthly', 'quarterly', 'yearly', 'lifetime']
    },
    count: Number,
    totalAmount: Number,
    percentage: Number
  }],
  
  // Budget performance
  budgetPerformance: [{
    budgetId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Budget'
    },
    budgetName: String,
    allocated: Number,
    spent: Number,
    remaining: Number,
    percentage: Number,
    status: {
      type: String,
      enum: ['under_budget', 'on_track', 'warning', 'exceeded']
    }
  }],
  
  // Payment method breakdown
  paymentMethodBreakdown: [{
    method: {
      type: String,
      enum: ['credit_card', 'debit_card', 'paypal', 'bank_transfer', 'apple_pay', 'google_pay', 'other']
    },
    count: Number,
    totalAmount: Number,
    percentage: Number
  }],
  
  // Growth metrics (compared to previous period)
  growth: {
    totalSpentChange: {
      amount: Number,
      percentage: Number
    },
    subscriptionCountChange: {
      amount: Number,
      percentage: Number
    },
    averageSubscriptionCostChange: {
      amount: Number,
      percentage: Number
    }
  },
  
  // Key insights and recommendations
  insights: [{
    type: {
      type: String,
      enum: ['cost_saving', 'spending_trend', 'budget_alert', 'recommendation', 'milestone']
    },
    title: String,
    description: String,
    severity: {
      type: String,
      enum: ['info', 'warning', 'critical'],
      default: 'info'
    },
    actionable: Boolean,
    actionText: String
  }],
  
  // Projections
  projections: {
    nextMonthSpending: Number,
    nextQuarterSpending: Number,
    annualSpending: Number,
    potentialSavings: Number
  }
  
}, {
  timestamps: true
})

// Compound indexes for efficient queries
analyticsSchema.index({ userId: 1, period: 1, date: -1 })
analyticsSchema.index({ userId: 1, date: -1 })
analyticsSchema.index({ period: 1, date: -1 })

// Virtual for average subscription cost
analyticsSchema.virtual('averageSubscriptionCost').get(function() {
  const activeCount = this.subscriptionStats.active
  if (activeCount === 0) return 0
  
  return this.totalSpent.amount / activeCount
})

// Virtual for most expensive category
analyticsSchema.virtual('mostExpensiveCategory').get(function() {
  if (!this.categorySpending || this.categorySpending.length === 0) return null
  
  return this.categorySpending.reduce((max, category) => 
    category.amount > max.amount ? category : max
  )
})

// Method to calculate growth compared to previous period
analyticsSchema.methods.calculateGrowth = async function() {
  // Import date-fns functions
  const { subDays, subWeeks, subMonths, subYears } = require('date-fns')
  
  let previousPeriodDate = new Date(this.date)
  
  // Calculate previous period date using date-fns
  switch(this.period) {
    case 'daily':
      previousPeriodDate = subDays(previousPeriodDate, 1)
      break
    case 'weekly':
      previousPeriodDate = subWeeks(previousPeriodDate, 1)
      break
    case 'monthly':
      previousPeriodDate = subMonths(previousPeriodDate, 1)
      break
    case 'quarterly':
      previousPeriodDate = subMonths(previousPeriodDate, 3)
      break
    case 'yearly':
      previousPeriodDate = subYears(previousPeriodDate, 1)
      break
  }
  
  const previousAnalytics = await this.constructor.findOne({
    userId: this.userId,
    period: this.period,
    date: previousPeriodDate
  })
  
  if (!previousAnalytics) return this
  
  // Calculate spending change
  const spentChange = this.totalSpent.amount - previousAnalytics.totalSpent.amount
  const spentPercentageChange = previousAnalytics.totalSpent.amount > 0 
    ? (spentChange / previousAnalytics.totalSpent.amount) * 100 
    : 0
  
  // Calculate subscription count change
  const countChange = this.subscriptionStats.active - previousAnalytics.subscriptionStats.active
  const countPercentageChange = previousAnalytics.subscriptionStats.active > 0
    ? (countChange / previousAnalytics.subscriptionStats.active) * 100
    : 0
  
  // Calculate average cost change
  const avgCostChange = this.averageSubscriptionCost - previousAnalytics.averageSubscriptionCost
  const avgCostPercentageChange = previousAnalytics.averageSubscriptionCost > 0
    ? (avgCostChange / previousAnalytics.averageSubscriptionCost) * 100
    : 0
  
  this.growth = {
    totalSpentChange: {
      amount: spentChange,
      percentage: spentPercentageChange
    },
    subscriptionCountChange: {
      amount: countChange,
      percentage: countPercentageChange
    },
    averageSubscriptionCostChange: {
      amount: avgCostChange,
      percentage: avgCostPercentageChange
    }
  }
  
  return this
}

// Method to generate insights
analyticsSchema.methods.generateInsights = function() {
  const insights = []
  
  // High spending alert
  if (this.totalSpent.amount > 1000) {
    insights.push({
      type: 'spending_trend',
      title: 'High Monthly Spending',
      description: `Your monthly subscription spending is $${this.totalSpent.amount.toFixed(2)}. Consider reviewing your subscriptions.`,
      severity: 'warning',
      actionable: true,
      actionText: 'Review Subscriptions'
    })
  }
  
  // Growth alerts
  if (this.growth?.totalSpentChange?.percentage > 20) {
    insights.push({
      type: 'spending_trend',
      title: 'Spending Increase',
      description: `Your spending increased by ${this.growth.totalSpentChange.percentage.toFixed(1)}% compared to last period.`,
      severity: 'warning',
      actionable: true,
      actionText: 'View Details'
    })
  }
  
  // Cost saving opportunities
  if (this.subscriptionStats.active > 10) {
    insights.push({
      type: 'cost_saving',
      title: 'Multiple Subscriptions',
      description: `You have ${this.subscriptionStats.active} active subscriptions. Look for overlapping services.`,
      severity: 'info',
      actionable: true,
      actionText: 'Find Duplicates'
    })
  }
  
  // Budget performance
  const exceededBudgets = this.budgetPerformance.filter(b => b.status === 'exceeded')
  if (exceededBudgets.length > 0) {
    insights.push({
      type: 'budget_alert',
      title: 'Budget Exceeded',
      description: `${exceededBudgets.length} budget(s) have been exceeded this period.`,
      severity: 'critical',
      actionable: true,
      actionText: 'Review Budgets'
    })
  }
  
  // Milestone celebrations
  if (this.newSubscriptions.count === 0 && this.cancelledSubscriptions.count > 0) {
    insights.push({
      type: 'milestone',
      title: 'Great Job!',
      description: `You cancelled ${this.cancelledSubscriptions.count} subscription(s) and saved $${this.cancelledSubscriptions.totalSavings.toFixed(2)}.`,
      severity: 'info',
      actionable: false
    })
  }
  
  this.insights = insights
  return this
}

// Static method to generate analytics for user and period
analyticsSchema.statics.generateForPeriod = async function(userId, period, date) {
  const User = mongoose.model('User')
  const Subscription = mongoose.model('Subscription')
  const Category = mongoose.model('Category')
  const Budget = mongoose.model('Budget')
  
  // Import date-fns functions
  const { 
    startOfDay, 
    endOfDay, 
    startOfWeek, 
    endOfWeek, 
    startOfMonth, 
    endOfMonth, 
    startOfQuarter, 
    endOfQuarter, 
    startOfYear, 
    endOfYear 
  } = require('date-fns')
  
  // Get date range for the period using date-fns
  let startDate, endDate
  
  switch(period) {
    case 'daily':
      startDate = startOfDay(date)
      endDate = endOfDay(date)
      break
    case 'weekly':
      startDate = startOfWeek(date, { weekStartsOn: 1 }) // Week starts on Monday
      endDate = endOfWeek(date, { weekStartsOn: 1 })
      break
    case 'monthly':
      startDate = startOfMonth(date)
      endDate = endOfMonth(date)
      break
    case 'quarterly':
      startDate = startOfQuarter(date)
      endDate = endOfQuarter(date)
      break
    case 'yearly':
      startDate = startOfYear(date)
      endDate = endOfYear(date)
      break
  }
  
  // Get user's active subscriptions
  const subscriptions = await Subscription.find({
    userId,
    $or: [
      { status: 'active' },
      { 
        status: 'cancelled',
        endDate: { $gte: startDate, $lte: endDate }
      }
    ]
  }).populate('category')
  
  // Calculate total spending
  let totalSpent = 0
  const categorySpending = new Map()
  const billingCycleBreakdown = new Map()
  const paymentMethodBreakdown = new Map()
  
  subscriptions.forEach(sub => {
    const monthlyCost = sub.monthlyCost || 0
    totalSpent += monthlyCost
    
    // Category breakdown
    const categoryId = sub.category._id.toString()
    const categoryName = sub.category.name
    if (!categorySpending.has(categoryId)) {
      categorySpending.set(categoryId, {
        categoryId: sub.category._id,
        categoryName,
        amount: 0,
        subscriptionCount: 0
      })
    }
    const catData = categorySpending.get(categoryId)
    catData.amount += monthlyCost
    catData.subscriptionCount += 1
    
    // Billing cycle breakdown
    const cycle = sub.billingCycle
    if (!billingCycleBreakdown.has(cycle)) {
      billingCycleBreakdown.set(cycle, { cycle, count: 0, totalAmount: 0 })
    }
    const cycleData = billingCycleBreakdown.get(cycle)
    cycleData.count += 1
    cycleData.totalAmount += monthlyCost
    
    // Payment method breakdown
    const method = sub.paymentMethod
    if (!paymentMethodBreakdown.has(method)) {
      paymentMethodBreakdown.set(method, { method, count: 0, totalAmount: 0 })
    }
    const methodData = paymentMethodBreakdown.get(method)
    methodData.count += 1
    methodData.totalAmount += monthlyCost
  })
  
  // Calculate percentages
  Array.from(categorySpending.values()).forEach(cat => {
    cat.percentage = totalSpent > 0 ? (cat.amount / totalSpent) * 100 : 0
  })
  
  Array.from(billingCycleBreakdown.values()).forEach(cycle => {
    cycle.percentage = totalSpent > 0 ? (cycle.totalAmount / totalSpent) * 100 : 0
  })
  
  Array.from(paymentMethodBreakdown.values()).forEach(method => {
    method.percentage = totalSpent > 0 ? (method.totalAmount / totalSpent) * 100 : 0
  })
  
  // Subscription statistics
  const subscriptionStats = {
    active: subscriptions.filter(s => s.status === 'active').length,
    cancelled: subscriptions.filter(s => s.status === 'cancelled').length,
    paused: subscriptions.filter(s => s.status === 'paused').length,
    expired: subscriptions.filter(s => s.status === 'expired').length,
    total: subscriptions.length
  }
  
  // Get new and cancelled subscriptions for this period
  const newSubscriptions = await Subscription.find({
    userId,
    createdAt: { $gte: startDate, $lte: endDate }
  })
  
  const cancelledSubscriptions = await Subscription.find({
    userId,
    status: 'cancelled',
    endDate: { $gte: startDate, $lte: endDate }
  })
  
  // Get budget performance
  const budgets = await Budget.find({
    userId,
    isActive: true,
    startDate: { $lte: endDate },
    endDate: { $gte: startDate }
  })
  
  const budgetPerformance = await Promise.all(budgets.map(async budget => {
    await budget.calculateCurrentSpent()
    return {
      budgetId: budget._id,
      budgetName: budget.name,
      allocated: budget.amount,
      spent: budget.currentSpent,
      remaining: budget.remainingAmount,
      percentage: budget.spentPercentage,
      status: budget.status
    }
  }))
  
  // Create or update analytics record
  const analytics = await this.findOneAndUpdate(
    { userId, period, date: startDate },
    {
      userId,
      period,
      date: startDate,
      totalSpent: {
        amount: totalSpent,
        currency: 'USD' // TODO: Get from user preferences
      },
      categorySpending: Array.from(categorySpending.values()),
      subscriptionStats,
      newSubscriptions: {
        count: newSubscriptions.length,
        totalCost: newSubscriptions.reduce((sum, sub) => sum + (sub.monthlyCost || 0), 0),
        services: newSubscriptions.map(sub => sub.serviceName)
      },
      cancelledSubscriptions: {
        count: cancelledSubscriptions.length,
        totalSavings: cancelledSubscriptions.reduce((sum, sub) => sum + (sub.monthlyCost || 0), 0),
        services: cancelledSubscriptions.map(sub => sub.serviceName)
      },
      billingCycleBreakdown: Array.from(billingCycleBreakdown.values()),
      budgetPerformance,
      paymentMethodBreakdown: Array.from(paymentMethodBreakdown.values())
    },
    { 
      upsert: true, 
      new: true,
      setDefaultsOnInsert: true
    }
  )
  
  // Generate insights and growth data
  await analytics.calculateGrowth()
  analytics.generateInsights()
  await analytics.save()
  
  return analytics
}

// Static method to get analytics summary for user
analyticsSchema.statics.getSummaryForUser = async function(userId, months = 6) {
  const { subMonths } = require('date-fns')
  
  const endDate = new Date()
  const startDate = subMonths(endDate, months)
  
  return this.find({
    userId,
    period: 'monthly',
    date: { $gte: startDate, $lte: endDate }
  }).sort({ date: -1 })
}

export default mongoose.models.Analytics || mongoose.model('Analytics', analyticsSchema)
