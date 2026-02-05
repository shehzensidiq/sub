import { log } from '../logging/logger.js'
import { cache } from '../cache/cacheManager.js'
import { AppError } from '../errors/errorHandler.js'

// AI-powered subscription analysis and insights
export class SubscriptionAnalytics {
  constructor() {
    this.insights = []
    this.thresholds = {
      duplicateServiceWarning: 2,
      highSpendingPercentile: 0.8,
      unusedServiceDays: 30,
      budgetExceededThreshold: 1.1,
      savingsOpportunityMin: 5.0
    }
  }

  // Main method to generate all insights for a user
  async generateInsights(userId, subscriptions, budgets = [], analytics = null) {
    try {
      log.info('Generating AI insights', { userId, subscriptionCount: subscriptions.length })

      // Check cache first
      const cachedInsights = await cache.insights.get(userId)
      if (cachedInsights) {
        return cachedInsights
      }

      const insights = []

      // Run all analysis methods
      const analysisResults = await Promise.all([
        this.analyzeDuplicateServices(subscriptions),
        this.analyzeSpendingPatterns(subscriptions, analytics),
        this.analyzeBudgetCompliance(subscriptions, budgets),
        this.analyzeUnusedSubscriptions(subscriptions),
        this.analyzePriceOptimization(subscriptions),
        this.analyzeTrendPredictions(subscriptions, analytics),
        this.analyzeSeasonalPatterns(subscriptions),
        this.analyzeCategoryDistribution(subscriptions)
      ])

      // Flatten and combine all insights
      analysisResults.forEach(result => {
        if (Array.isArray(result)) {
          insights.push(...result)
        } else if (result) {
          insights.push(result)
        }
      })

      // Sort insights by priority and potential impact
      const sortedInsights = this.prioritizeInsights(insights)

      // Cache the results
      await cache.insights.set(userId, sortedInsights, 3600) // Cache for 1 hour

      log.info('AI insights generated successfully', { 
        userId, 
        insightCount: sortedInsights.length,
        categories: [...new Set(sortedInsights.map(i => i.category))]
      })

      return sortedInsights
    } catch (error) {
      log.error('Error generating AI insights', error, { userId })
      throw new AppError('Failed to generate insights', 500)
    }
  }

  // Analyze duplicate or similar services
  async analyzeDuplicateServices(subscriptions) {
    const insights = []
    const categoryGroups = {}
    
    // Group subscriptions by category
    subscriptions.forEach(sub => {
      const category = sub.service.category
      if (!categoryGroups[category]) {
        categoryGroups[category] = []
      }
      categoryGroups[category].push(sub)
    })

    // Analyze each category for duplicates
    Object.entries(categoryGroups).forEach(([category, subs]) => {
      if (subs.length >= this.thresholds.duplicateServiceWarning) {
        const totalCost = subs.reduce((sum, sub) => sum + this.getMonthlyCost(sub), 0)
        const avgCost = totalCost / subs.length
        const potentialSavings = totalCost - Math.max(...subs.map(sub => this.getMonthlyCost(sub)))

        insights.push({
          type: 'cost_optimization',
          category: 'duplicate_services',
          priority: 'medium',
          title: `Multiple ${category} Subscriptions`,
          description: `You have ${subs.length} ${category} subscriptions. Consider consolidating to save money.`,
          impact: {
            savings: potentialSavings,
            percentage: (potentialSavings / totalCost) * 100
          },
          recommendations: [
            'Compare features of each service',
            'Keep the most comprehensive service',
            `Potential monthly savings: $${potentialSavings.toFixed(2)}`
          ],
          affectedSubscriptions: subs.map(s => s._id),
          data: {
            services: subs.map(s => ({
              name: s.service.name,
              cost: this.getMonthlyCost(s),
              features: s.features || []
            })),
            totalCost,
            avgCost
          }
        })
      }
    })

    return insights
  }

  // Analyze spending patterns and identify anomalies
  async analyzeSpendingPatterns(subscriptions, analytics) {
    const insights = []
    const monthlyTotal = subscriptions.reduce((sum, sub) => sum + this.getMonthlyCost(sub), 0)
    const categorySpending = {}

    // Calculate spending by category
    subscriptions.forEach(sub => {
      const category = sub.service.category
      const monthlyCost = this.getMonthlyCost(sub)
      categorySpending[category] = (categorySpending[category] || 0) + monthlyCost
    })

    // Find high-spending categories
    const sortedCategories = Object.entries(categorySpending)
      .sort(([,a], [,b]) => b - a)

    const topSpendingCategory = sortedCategories[0]
    if (topSpendingCategory && (topSpendingCategory[1] / monthlyTotal) > 0.4) {
      insights.push({
        type: 'spending_analysis',
        category: 'high_category_spending',
        priority: 'medium',
        title: `High Spending in ${topSpendingCategory[0]}`,
        description: `${topSpendingCategory[0]} accounts for ${((topSpendingCategory[1] / monthlyTotal) * 100).toFixed(1)}% of your subscription spending.`,
        impact: {
          amount: topSpendingCategory[1],
          percentage: (topSpendingCategory[1] / monthlyTotal) * 100
        },
        recommendations: [
          `Review ${topSpendingCategory[0]} subscriptions for value`,
          'Consider bundled alternatives',
          'Look for annual discounts'
        ],
        data: {
          category: topSpendingCategory[0],
          amount: topSpendingCategory[1],
          subscriptionCount: subscriptions.filter(s => s.service.category === topSpendingCategory[0]).length
        }
      })
    }

    // Analyze growth trends if analytics available
    if (analytics && analytics.monthlyTrends) {
      const recentGrowth = this.calculateTrendGrowth(analytics.monthlyTrends.slice(-3))
      if (recentGrowth > 0.15) { // 15% growth
        insights.push({
          type: 'trend_analysis',
          category: 'spending_growth',
          priority: 'high',
          title: 'Rapid Spending Growth',
          description: `Your subscription spending has grown by ${(recentGrowth * 100).toFixed(1)}% recently.`,
          impact: {
            growthRate: recentGrowth,
            projectedIncrease: monthlyTotal * recentGrowth
          },
          recommendations: [
            'Review recent subscription additions',
            'Set spending alerts',
            'Consider subscription audit'
          ]
        })
      }
    }

    return insights
  }

  // Analyze budget compliance
  async analyzeBudgetCompliance(subscriptions, budgets) {
    const insights = []
    
    if (!budgets || budgets.length === 0) {
      return [{
        type: 'budget_management',
        category: 'no_budget',
        priority: 'low',
        title: 'Set Up Budget Tracking',
        description: 'Create budgets to better manage your subscription spending.',
        recommendations: [
          'Set monthly spending limits',
          'Create category-specific budgets',
          'Enable budget alerts'
        ]
      }]
    }

    budgets.forEach(budget => {
      const relevantSubs = budget.categories && budget.categories.length > 0
        ? subscriptions.filter(sub => budget.categories.includes(sub.service.category))
        : subscriptions

      const actualSpending = this.calculatePeriodSpending(relevantSubs, budget.period)
      const budgetAmount = budget.amount

      if (actualSpending > budgetAmount * this.thresholds.budgetExceededThreshold) {
        const overage = actualSpending - budgetAmount
        const percentageOver = ((overage / budgetAmount) * 100)

        insights.push({
          type: 'budget_analysis',
          category: 'budget_exceeded',
          priority: percentageOver > 50 ? 'high' : 'medium',
          title: `Budget Exceeded: ${budget.name}`,
          description: `You're ${percentageOver.toFixed(1)}% over your ${budget.period} budget of $${budgetAmount}.`,
          impact: {
            overage,
            percentage: percentageOver,
            budgetAmount,
            actualSpending
          },
          recommendations: [
            'Review and cancel unnecessary subscriptions',
            'Look for cheaper alternatives',
            'Consider adjusting budget if needed'
          ],
          data: {
            budgetId: budget._id,
            budgetName: budget.name,
            period: budget.period
          }
        })
      }
    })

    return insights
  }

  // Analyze potentially unused subscriptions
  async analyzeUnusedSubscriptions(subscriptions) {
    const insights = []
    const now = new Date()

    // This would ideally connect to usage analytics from services
    // For now, we'll use heuristics based on subscription age and category
    subscriptions.forEach(sub => {
      const daysSinceAdded = Math.floor((now - new Date(sub.createdAt)) / (1000 * 60 * 60 * 24))
      const monthlyCost = this.getMonthlyCost(sub)

      // Heuristic: subscriptions older than 30 days with no recent activity indicators
      if (daysSinceAdded > this.thresholds.unusedServiceDays && monthlyCost > 5) {
        insights.push({
          type: 'usage_analysis',
          category: 'potentially_unused',
          priority: 'medium',
          title: `Review Usage: ${sub.service.name}`,
          description: `This subscription has been active for ${daysSinceAdded} days. Consider if you're getting value from it.`,
          impact: {
            monthlyCost,
            annualCost: monthlyCost * 12,
            daysSinceAdded
          },
          recommendations: [
            'Check your recent usage',
            'Cancel if not actively used',
            `Potential annual savings: $${(monthlyCost * 12).toFixed(2)}`
          ],
          affectedSubscriptions: [sub._id],
          data: {
            serviceName: sub.service.name,
            category: sub.service.category,
            addedDate: sub.createdAt
          }
        })
      }
    })

    return insights
  }

  // Analyze price optimization opportunities
  async analyzePriceOptimization(subscriptions) {
    const insights = []
    
    subscriptions.forEach(sub => {
      const monthlyCost = this.getMonthlyCost(sub)
      
      // Suggest annual plans for monthly subscriptions over certain amount
      if (sub.billingCycle === 'monthly' && monthlyCost > 10) {
        const potentialSavings = monthlyCost * 12 * 0.15 // Assume 15% annual discount
        
        if (potentialSavings >= this.thresholds.savingsOpportunityMin) {
          insights.push({
            type: 'cost_optimization',
            category: 'billing_optimization',
            priority: 'low',
            title: `Consider Annual Plan: ${sub.service.name}`,
            description: `Switch to annual billing to save approximately $${potentialSavings.toFixed(2)} per year.`,
            impact: {
              savings: potentialSavings,
              percentage: 15
            },
            recommendations: [
              'Contact the service provider',
              'Check for annual plan discounts',
              'Calculate total savings'
            ],
            affectedSubscriptions: [sub._id]
          })
        }
      }

      // Suggest checking for student discounts (if user profile indicates)
      if (monthlyCost > 15) {
        insights.push({
          type: 'cost_optimization',
          category: 'discount_opportunity',
          priority: 'low',
          title: `Check Discounts: ${sub.service.name}`,
          description: `Look for available discounts (student, military, family plans) for this service.`,
          recommendations: [
            'Check eligibility for discounts',
            'Look into family/shared plans',
            'Compare with competitors'
          ],
          affectedSubscriptions: [sub._id]
        })
      }
    })

    return insights
  }

  // Predict future trends
  async analyzeTrendPredictions(subscriptions, analytics) {
    const insights = []
    
    if (!analytics || !analytics.monthlyTrends) {
      return insights
    }

    const currentMonthlySpending = subscriptions.reduce((sum, sub) => sum + this.getMonthlyCost(sub), 0)
    const growthRate = this.calculateTrendGrowth(analytics.monthlyTrends)
    
    // Predict next 6 months spending
    const predictions = []
    for (let i = 1; i <= 6; i++) {
      predictions.push({
        month: i,
        predictedSpending: currentMonthlySpending * Math.pow(1 + growthRate, i)
      })
    }

    const sixMonthPrediction = predictions[5].predictedSpending
    const increase = sixMonthPrediction - currentMonthlySpending

    if (increase > currentMonthlySpending * 0.2) { // 20% increase
      insights.push({
        type: 'trend_analysis',
        category: 'spending_forecast',
        priority: 'medium',
        title: 'Spending Forecast Alert',
        description: `Based on current trends, your spending may increase by $${increase.toFixed(2)} over the next 6 months.`,
        impact: {
          currentSpending: currentMonthlySpending,
          predictedSpending: sixMonthPrediction,
          increase,
          growthRate
        },
        recommendations: [
          'Monitor new subscription additions',
          'Review upcoming price increases',
          'Set spending alerts'
        ],
        data: {
          predictions: predictions.slice(0, 3) // Include 3-month prediction
        }
      })
    }

    return insights
  }

  // Analyze seasonal patterns
  async analyzeSeasonalPatterns(subscriptions) {
    const insights = []
    const now = new Date()
    const currentMonth = now.getMonth()
    
    // Identify subscriptions that might be seasonal
    const seasonalServices = [
      'streaming', 'entertainment', 'fitness', 'education'
    ]

    subscriptions.forEach(sub => {
      const category = sub.service.category.toLowerCase()
      const nextBilling = new Date(sub.nextBillingDate)
      const monthsUntilBilling = Math.floor((nextBilling - now) / (1000 * 60 * 60 * 24 * 30))

      if (seasonalServices.some(seasonal => category.includes(seasonal))) {
        // Check if renewal is during a season they might not use it
        // This is a simplified heuristic - in production, you'd want more sophisticated analysis
        
        if (category.includes('fitness') && [10, 11, 0].includes(nextBilling.getMonth())) { // Winter months
          insights.push({
            type: 'seasonal_analysis',
            category: 'seasonal_usage',
            priority: 'low',
            title: `Seasonal Review: ${sub.service.name}`,
            description: `This fitness subscription renews in winter. Consider if you'll use it as much.`,
            recommendations: [
              'Pause subscription if available',
              'Switch to pay-per-use model',
              'Consider home workout alternatives'
            ],
            affectedSubscriptions: [sub._id]
          })
        }
      }
    })

    return insights
  }

  // Analyze category distribution and balance
  async analyzeCategoryDistribution(subscriptions) {
    const insights = []
    const categoryStats = {}
    const totalSpending = subscriptions.reduce((sum, sub) => sum + this.getMonthlyCost(sub), 0)

    subscriptions.forEach(sub => {
      const category = sub.service.category
      const cost = this.getMonthlyCost(sub)
      
      if (!categoryStats[category]) {
        categoryStats[category] = { count: 0, spending: 0 }
      }
      categoryStats[category].count++
      categoryStats[category].spending += cost
    })

    // Check for imbalanced spending
    const sortedCategories = Object.entries(categoryStats)
      .map(([category, stats]) => ({
        category,
        ...stats,
        percentage: (stats.spending / totalSpending) * 100
      }))
      .sort((a, b) => b.percentage - a.percentage)

    // If top category accounts for more than 60% of spending
    if (sortedCategories[0] && sortedCategories[0].percentage > 60) {
      insights.push({
        type: 'portfolio_analysis',
        category: 'spending_imbalance',
        priority: 'low',
        title: 'Subscription Portfolio Imbalance',
        description: `${sortedCategories[0].percentage.toFixed(1)}% of your spending is in ${sortedCategories[0].category}. Consider diversifying.`,
        recommendations: [
          'Review the necessity of each service in this category',
          'Look for all-in-one alternatives',
          'Balance with other essential categories'
        ],
        data: {
          distribution: sortedCategories
        }
      })
    }

    return insights
  }

  // Helper methods
  getMonthlyCost(subscription) {
    const { cost, billingCycle } = subscription
    const amount = cost?.amount || cost || 0

    switch (billingCycle) {
      case 'weekly':
        return amount * 4.33 // Average weeks per month
      case 'monthly':
        return amount
      case 'quarterly':
        return amount / 3
      case 'yearly':
        return amount / 12
      default:
        return amount
    }
  }

  calculatePeriodSpending(subscriptions, period) {
    const monthlyTotal = subscriptions.reduce((sum, sub) => sum + this.getMonthlyCost(sub), 0)
    
    switch (period) {
      case 'weekly':
        return monthlyTotal / 4.33
      case 'monthly':
        return monthlyTotal
      case 'quarterly':
        return monthlyTotal * 3
      case 'yearly':
        return monthlyTotal * 12
      default:
        return monthlyTotal
    }
  }

  calculateTrendGrowth(monthlyTrends) {
    if (!monthlyTrends || monthlyTrends.length < 2) return 0
    
    const recent = monthlyTrends.slice(-3) // Last 3 months
    let totalGrowth = 0
    
    for (let i = 1; i < recent.length; i++) {
      const growth = (recent[i].amount - recent[i-1].amount) / recent[i-1].amount
      totalGrowth += growth
    }
    
    return totalGrowth / (recent.length - 1)
  }

  prioritizeInsights(insights) {
    const priorityOrder = { high: 3, medium: 2, low: 1 }
    
    return insights.sort((a, b) => {
      // First sort by priority
      const priorityDiff = priorityOrder[b.priority] - priorityOrder[a.priority]
      if (priorityDiff !== 0) return priorityDiff
      
      // Then by potential savings/impact
      const aImpact = a.impact?.savings || a.impact?.amount || 0
      const bImpact = b.impact?.savings || b.impact?.amount || 0
      
      return bImpact - aImpact
    })
  }
}

// Export singleton instance
export const subscriptionAnalytics = new SubscriptionAnalytics()

// Convenience function to generate insights
export const generateUserInsights = async (userId, subscriptions, budgets = [], analytics = null) => {
  return subscriptionAnalytics.generateInsights(userId, subscriptions, budgets, analytics)
}

export default {
  SubscriptionAnalytics,
  subscriptionAnalytics,
  generateUserInsights
}
