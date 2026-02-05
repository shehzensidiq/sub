# ANALYTICS SYSTEM DOCUMENTATION

**Last Updated:** January 29, 2026  
**Project:** Subscription Manager  
**Purpose:** Complete documentation of the analytics and insights system

---

## TABLE OF CONTENTS

1. [Overview](#overview)
2. [Architecture](#architecture)
3. [Database Models](#database-models)
4. [API Endpoints](#api-endpoints)
5. [Data Flow](#data-flow)
6. [Analytics Types](#analytics-types)
7. [Frontend Rendering](#frontend-rendering)
8. [Graph & Chart Types](#graph--chart-types)
9. [Caching Strategy](#caching-strategy)
10. [AI-Powered Insights](#ai-powered-insights)
11. [Code Examples](#code-examples)

---

## OVERVIEW

The analytics system provides comprehensive insights into subscription spending, payment history, trends, and cost optimization opportunities. It combines real-time data from subscriptions and payments with AI-powered analysis to deliver actionable insights.

### Key Features

- **Real-time Analytics**: Live data from subscriptions and payment history
- **Historical Trends**: Track spending patterns over time
- **Category Breakdown**: Analyze spending by service categories
- **Predictive Insights**: AI-powered recommendations and forecasts
- **Performance Metrics**: Budget compliance, payment timeliness, and more
- **Custom Date Ranges**: Flexible time period selection (7d, 30d, 90d, 1y)
- **Visual Dashboards**: Interactive charts and graphs
- **Export Capabilities**: Download analytics data for external analysis

### Technology Stack

- **Backend**: Next.js API Routes
- **Database**: MongoDB with Mongoose ODM
- **Caching**: Redis-compatible cache manager
- **Frontend**: React with Framer Motion animations
- **Charts**: Custom SVG-based visualizations
- **AI Engine**: Custom analytics service with pattern recognition

---

## ARCHITECTURE

### System Components

```
┌─────────────────────────────────────────────────────────────┐
│                    ANALYTICS SYSTEM                          │
└─────────────────────────────────────────────────────────────┘

┌──────────────┐      ┌──────────────┐      ┌──────────────┐
│   Frontend   │─────▶│   API Layer  │─────▶│   Database   │
│  Dashboard   │      │   Routes     │      │   MongoDB    │
└──────────────┘      └──────────────┘      └──────────────┘
       │                     │                      │
       │                     ▼                      │
       │              ┌──────────────┐              │
       │              │Cache Manager │              │
       │              │    (Redis)   │              │
       │              └──────────────┘              │
       │                     │                      │
       ▼                     ▼                      ▼
┌──────────────────────────────────────────────────────────┐
│                  Data Processing Layer                    │
│  • Analytics Model      • AI Insights      • Aggregation │
└──────────────────────────────────────────────────────────┘
```

### Data Flow Layers

1. **Presentation Layer** (Frontend)
   - React components
   - Chart rendering
   - User interactions
   - State management

2. **API Layer** (Backend)
   - Authentication middleware
   - Rate limiting
   - Request validation
   - Response formatting

3. **Business Logic Layer**
   - Analytics calculations
   - AI insights generation
   - Data aggregation
   - Trend analysis

4. **Data Access Layer**
   - MongoDB queries
   - Cache operations
   - Model methods
   - Aggregation pipelines

5. **Storage Layer**
   - MongoDB collections
   - Redis cache
   - Session storage

---

## DATABASE MODELS

### Analytics Model

**Location:** `lib/models/Analytics.js`

The Analytics model stores pre-calculated analytics data for different time periods.

#### Schema Structure

```javascript
{
  userId: ObjectId,              // Reference to User
  period: String,                // 'daily', 'weekly', 'monthly', 'quarterly', 'yearly'
  date: Date,                    // Period date
  
  // Spending data
  totalSpent: {
    amount: Number,
    currency: String
  },
  
  // Category breakdown
  categorySpending: [{
    categoryId: ObjectId,
    categoryName: String,
    amount: Number,
    subscriptionCount: Number,
    percentage: Number
  }],
  
  // Subscription statistics
  subscriptionStats: {
    active: Number,
    cancelled: Number,
    paused: Number,
    expired: Number,
    total: Number
  },
  
  // New subscriptions in period
  newSubscriptions: {
    count: Number,
    totalCost: Number,
    services: [String]
  },
  
  // Cancelled subscriptions in period
  cancelledSubscriptions: {
    count: Number,
    totalSavings: Number,
    services: [String]
  },
  
  // Billing cycle breakdown
  billingCycleBreakdown: [{
    cycle: String,              // 'weekly', 'monthly', 'quarterly', 'yearly', 'lifetime'
    count: Number,
    totalAmount: Number,
    percentage: Number
  }],
  
  // Budget performance
  budgetPerformance: [{
    budgetId: ObjectId,
    budgetName: String,
    allocated: Number,
    spent: Number,
    remaining: Number,
    percentage: Number,
    status: String              // 'under_budget', 'on_track', 'warning', 'exceeded'
  }],
  
  // Payment method breakdown
  paymentMethodBreakdown: [{
    method: String,
    count: Number,
    totalAmount: Number,
    percentage: Number
  }],
  
  // Growth metrics (vs previous period)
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
  
  // AI-generated insights
  insights: [{
    type: String,               // 'cost_saving', 'spending_trend', 'budget_alert', etc.
    title: String,
    description: String,
    severity: String,           // 'info', 'warning', 'critical'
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
}
```

#### Key Methods

**Static Methods:**

```javascript
// Generate analytics for a specific period
Analytics.generateForPeriod(userId, period, date)

// Get analytics summary for user
Analytics.getSummaryForUser(userId, months = 6)
```

**Instance Methods:**

```javascript
// Calculate growth compared to previous period
analytics.calculateGrowth()

// Generate AI insights based on data
analytics.generateInsights()
```

#### Virtual Fields

```javascript
// Average cost per subscription
analytics.averageSubscriptionCost

// Most expensive category
analytics.mostExpensiveCategory
```

#### Indexes

```javascript
// Compound indexes for efficient queries
{ userId: 1, period: 1, date: -1 }
{ userId: 1, date: -1 }
{ period: 1, date: -1 }
```

---

### Payment Model

**Location:** `lib/models/Payment.js`

The Payment model tracks individual payment records for analytics and history.

#### Schema Structure

```javascript
{
  userId: ObjectId,              // Reference to User
  subscriptionId: ObjectId,      // Reference to Subscription
  
  // Payment details
  amount: Number,
  currency: String,
  paymentDate: Date,
  dueDate: Date,
  status: String,                // 'completed', 'pending', 'failed', 'refunded'
  paymentMethod: String,         // 'credit_card', 'debit_card', 'paypal', etc.
  
  // Denormalized data for analytics
  serviceName: String,
  billingCycle: String,
  category: String,
  notes: String,
  metadata: Mixed
}
```

#### Virtual Fields

```javascript
// Check if payment was on time
payment.isOnTime

// Calculate days late (negative if early)
payment.daysLate
```

#### Static Methods

**Payment Analytics:**

```javascript
// Get payment history
Payment.getPaymentHistory(userId, {
  startDate: Date,
  endDate: Date,
  subscriptionId: ObjectId,
  limit: Number,
  skip: Number
})

// Get aggregated payment analytics
Payment.getPaymentAnalytics(userId, {
  startDate: Date,
  endDate: Date
})
// Returns: {
//   totalPayments: Number,
//   totalAmount: Number,
//   avgAmount: Number,
//   onTimePayments: Number
// }

// Get payments grouped by category
Payment.getPaymentsByCategory(userId, {
  startDate: Date,
  endDate: Date
})
```

#### Indexes

```javascript
{ userId: 1, paymentDate: -1 }
{ subscriptionId: 1, paymentDate: -1 }
{ userId: 1, status: 1 }
{ paymentDate: -1 }
```

---

## API ENDPOINTS

### Dashboard Analytics

**Endpoint:** `GET /api/analytics/dashboard`  
**Location:** `app/api/analytics/dashboard/route.js`

Main endpoint for dashboard analytics with caching and rate limiting.

#### Query Parameters

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `timeframe` | String | `'7d'` | Time period: '24h', '7d', '30d', '90d', '1y' |
| `details` | Boolean | `false` | Include detailed data (activity, alerts, recommendations) |

#### Authentication

Requires valid JWT token in `auth-token` cookie.

#### Rate Limiting

- **Window:** 1 minute
- **Max Requests:** 30 per minute
- **Message:** "Too many analytics requests, please slow down."

#### Response Structure

```javascript
{
  success: true,
  message: "Dashboard analytics retrieved",
  data: {
    overview: {
      totalSpending: Number,
      activeSubscriptions: Number,
      monthlyAverage: Number,
      annualProjection: Number
    },
    trends: {
      subscriptions: [...],
      costs: [...]
    },
    breakdown: {
      categories: [...],
      billingCycles: [...]
    },
    usage: {
      loginFrequency: Number,
      lastActive: Date,
      featuresUsed: [...]
    },
    timeframe: String,
    generatedAt: String (ISO Date),
    
    // If details=true
    details: {
      recentActivity: [...],
      alerts: [...],
      recommendations: [...]
    }
  }
}
```

#### Caching Strategy

```javascript
Cache Key: `analytics:dashboard:${userId}:${timeframe}:${details}`

Cache Duration:
- 24h timeframe: 5 minutes (300s)
- 7d timeframe: 15 minutes (900s)
- 30d timeframe: 1 hour (3600s)
- 90d+ timeframe: 2 hours (7200s)
```

#### Implementation Flow

```javascript
1. Authenticate user
2. Parse query parameters
3. Check cache for existing data
4. If cache miss:
   a. Calculate date range from timeframe
   b. Fetch data from multiple sources in parallel:
      - User overview
      - Subscription trends
      - Cost analysis
      - Category breakdown
      - Usage statistics
   c. Optionally fetch detailed data:
      - Recent activity
      - Active alerts
      - AI recommendations
   d. Store in cache with appropriate TTL
5. Track analytics access event
6. Return formatted response
```

---

### Custom Analytics Query

**Endpoint:** `POST /api/analytics/dashboard`  
**Location:** `app/api/analytics/dashboard/route.js`

Advanced endpoint for custom analytics queries with flexible parameters.

#### Request Body

```javascript
{
  metrics: ['overview', 'trends', 'costs', 'categories', 'usage'],
  filters: {
    category: String,
    billingCycle: String,
    minAmount: Number,
    maxAmount: Number
  },
  dateRange: {
    start: Date,
    end: Date
  },
  groupBy: String,              // 'day', 'week', 'month'
  compare: Boolean              // Include comparison with previous period
}
```

#### Rate Limiting

- **Window:** 1 minute
- **Max Requests:** 20 per minute
- **Message:** "Too many custom analytics requests, please slow down."

#### Response Structure

```javascript
{
  success: true,
  message: "Custom analytics retrieved",
  data: {
    // Requested metrics
    overview: {...},
    trends: [...],
    costs: [...],
    categories: [...],
    usage: {...},
    
    // If compare=true, includes comparison data
    overview_compare: {...},
    trends_compare: [...],
    costs_compare: [...],
    
    query: {
      metrics: [...],
      filters: {...},
      dateRange: {...},
      groupBy: String,
      compare: Boolean
    },
    generatedAt: String
  }
}
```

#### Cache Duration

Custom queries are cached for 15 minutes (900s) with a hash-based cache key.

---

### Payment Analytics

**Endpoint:** `GET /api/payments/analytics`  
**Location:** `app/api/payments/analytics/route.js`

Specialized endpoint for payment-specific analytics.

#### Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `startDate` | String (ISO) | No | Start date for analytics period |
| `endDate` | String (ISO) | No | End date for analytics period |

#### Response Structure

```javascript
{
  success: true,
  analytics: {
    totalPayments: Number,
    totalAmount: Number,
    avgAmount: Number,
    onTimePayments: Number,
    onTimePercentage: Number
  },
  byCategory: [
    {
      _id: String,              // Category name
      totalPayments: Number,
      totalAmount: Number,
      avgAmount: Number
    }
  ]
}
```

#### Database Aggregation

Uses MongoDB aggregation pipeline for efficient calculations:

```javascript
// Overall analytics
db.payments.aggregate([
  { $match: { userId, paymentDate: { $gte: startDate, $lte: endDate } } },
  {
    $group: {
      _id: null,
      totalPayments: { $sum: 1 },
      totalAmount: { $sum: '$amount' },
      avgAmount: { $avg: '$amount' },
      onTimePayments: {
        $sum: {
          $cond: [{ $lte: ['$paymentDate', '$dueDate'] }, 1, 0]
        }
      }
    }
  }
])

// Category breakdown
db.payments.aggregate([
  { $match: { userId, paymentDate: { $gte: startDate, $lte: endDate } } },
  {
    $group: {
      _id: '$category',
      totalPayments: { $sum: 1 },
      totalAmount: { $sum: '$amount' },
      avgAmount: { $avg: '$amount' }
    }
  },
  { $sort: { totalAmount: -1 } }
])
```

---

### Analytics Export

**Endpoint:** `GET /api/analytics/export`  
**Location:** `app/api/analytics/export/route.js`

Export analytics data in various formats (CSV, JSON, Excel).

#### Query Parameters

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `format` | String | `'json'` | Export format: 'json', 'csv', 'excel' |
| `timeframe` | String | `'30d'` | Time period to export |
| `includeDetails` | Boolean | `true` | Include detailed breakdowns |

#### Response

Returns downloadable file with appropriate content-type header.

---

## DATA FLOW

### Complete Analytics Generation Flow

```
┌─────────────────────────────────────────────────────────────┐
│              ANALYTICS DATA FLOW                             │
└─────────────────────────────────────────────────────────────┘

1. USER REQUEST
   │
   ├─ Dashboard page loads
   │  └─ React component mounts
   │
   ▼
2. FRONTEND FETCHES DATA
   │
   ├─ useEffect hook triggers
   ├─ Parallel fetch requests:
   │  ├─ GET /api/payments/analytics
   │  └─ GET /api/payments (history)
   │
   ▼
3. API AUTHENTICATION
   │
   ├─ Extract JWT from cookie
   ├─ Verify token signature
   ├─ Decode user ID
   └─ Load user from database
   │
   ▼
4. RATE LIMITING CHECK
   │
   ├─ Check request count for IP/user
   ├─ If exceeded: Return 429 error
   └─ If OK: Proceed
   │
   ▼
5. CACHE LOOKUP
   │
   ├─ Generate cache key from parameters
   ├─ Check Redis/cache for existing data
   │  ├─ If HIT: Return cached data
   │  └─ If MISS: Continue to database
   │
   ▼
6. DATABASE QUERIES (Parallel Execution)
   │
   ├─ Query 1: Subscription data
   │  └─ Subscription.find({ userId, status: 'active' })
   │
   ├─ Query 2: Payment analytics
   │  └─ Payment.getPaymentAnalytics(userId, dateRange)
   │
   ├─ Query 3: Payment by category
   │  └─ Payment.getPaymentsByCategory(userId, dateRange)
   │
   ├─ Query 4: Budget data
   │  └─ Budget.find({ userId, isActive: true })
   │
   └─ Query 5: Analytics records
      └─ Analytics.getSummaryForUser(userId, months)
   │
   ▼
7. DATA PROCESSING
   │
   ├─ Calculate metrics:
   │  ├─ Total monthly spending
   │  ├─ Active subscription count
   │  ├─ Category breakdown
   │  ├─ Billing cycle distribution
   │  ├─ Upcoming payments
   │  └─ Average costs
   │
   ├─ Generate insights:
   │  ├─ High spending alerts
   │  ├─ Budget warnings
   │  ├─ Duplicate services
   │  ├─ Cost-saving opportunities
   │  └─ Trend predictions
   │
   └─ Format response data
   │
   ▼
8. CACHE STORAGE
   │
   ├─ Store processed data in cache
   └─ Set TTL based on timeframe
   │
   ▼
9. RESPONSE SENT TO CLIENT
   │
   └─ JSON with analytics data
   │
   ▼
10. FRONTEND PROCESSING
    │
    ├─ Update React state
    ├─ Trigger re-render
    └─ Display analytics
    │
    ▼
11. CHART RENDERING
    │
    ├─ Process data for visualization
    ├─ Generate SVG charts
    ├─ Apply animations
    └─ Handle interactions
```

### Real-Time Data Calculation

Many analytics are calculated on-the-fly from subscription data:

```javascript
// Frontend calculations (app/dashboard/page.js)

// 1. Active subscription count
const activeSubscriptions = subscriptions.filter(sub => sub.status === 'active')

// 2. Total monthly spending
const totalMonthlySpend = activeSubscriptions.reduce((sum, sub) => 
  sum + getMonthlyCostFromDb(sub), 0
)

// 3. Total annual spending
const totalAnnualSpend = activeSubscriptions.reduce((sum, sub) => 
  sum + getAnnualCostFromDb(sub), 0
)

// 4. Category breakdown
const categorySpending = activeSubscriptions.reduce((acc, sub) => {
  const category = sub.service?.category || sub.category?.name || 'Other'
  const cost = getMonthlyCostFromDb(sub)
  acc[category] = (acc[category] || 0) + cost
  return acc
}, {})

// 5. Billing cycle distribution
const billingCycleDistribution = activeSubscriptions.reduce((acc, sub) => {
  acc[sub.billingCycle] = (acc[sub.billingCycle] || 0) + 1
  return acc
}, {})

// 6. Upcoming payments (next 30 days)
const today = new Date()
const next30Days = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000)
const upcomingPayments = activeSubscriptions.filter(sub => {
  const nextBilling = new Date(sub.nextBillingDate || sub.date)
  return nextBilling >= today && nextBilling <= next30Days
})

// 7. Most expensive subscriptions
const topExpensive = [...activeSubscriptions]
  .sort((a, b) => getMonthlyCostFromDb(b) - getMonthlyCostFromDb(a))
  .slice(0, 5)
```

---

## ANALYTICS TYPES

### 1. Overview Analytics

**What it shows:** High-level summary of subscription portfolio

**Metrics:**
- Total monthly spending
- Total annual spending
- Active subscription count
- Average cost per subscription
- Upcoming payments count and total
- Canceled subscriptions count

**Data Sources:**
- Subscription collection (filtered by status)
- Real-time calculations

**Update Frequency:** Real-time on page load

---

### 2. Payment Analytics

**What it shows:** Payment history and performance metrics

**Metrics:**
- Total payments made
- Total amount paid
- Average payment amount
- On-time payment percentage
- Late payments count
- Failed payments count

**Data Sources:**
- Payment collection (MongoDB aggregation)
- Date range filtering

**Update Frequency:** Updates when time range changes

**Calculation Method:**
```javascript
// Aggregation pipeline
{
  totalPayments: COUNT(payments),
  totalAmount: SUM(payments.amount),
  avgAmount: AVG(payments.amount),
  onTimePayments: COUNT(payments WHERE paymentDate <= dueDate),
  onTimePercentage: (onTimePayments / totalPayments) * 100
}
```

---

### 3. Category Analytics

**What it shows:** Spending breakdown by service categories

**Metrics:**
- Amount per category
- Percentage of total budget per category
- Subscription count per category
- Most expensive category
- Category with most subscriptions

**Visualization:** 
- Horizontal bar charts
- Donut/pie charts with hover effects
- Progress bars with percentages

**Data Processing:**
```javascript
// Group by category and aggregate
categories = subscriptions.reduce((acc, sub) => {
  const category = sub.service.category
  const cost = getMonthlyCost(sub)
  
  if (!acc[category]) {
    acc[category] = { name: category, amount: 0, count: 0 }
  }
  
  acc[category].amount += cost
  acc[category].count += 1
  return acc
}, {})

// Calculate percentages
categories.forEach(cat => {
  cat.percentage = (cat.amount / totalSpending) * 100
})

// Sort by amount descending
categories.sort((a, b) => b.amount - a.amount)
```

---

### 4. Billing Cycle Analytics

**What it shows:** Distribution of subscription billing frequencies

**Metrics:**
- Count per billing cycle (weekly, monthly, quarterly, yearly, lifetime)
- Percentage distribution
- Total amount per cycle

**Use Case:** Understand cash flow patterns

---

### 5. Trend Analytics

**What it shows:** Historical spending patterns and predictions

**Metrics:**
- Monthly spending trends (last 12 months)
- Growth rate (month-over-month)
- Subscription count trends
- Category trends over time
- Seasonal patterns

**Data Sources:**
- Analytics collection (historical records)
- Real-time calculations for current period

**Visualization:** 
- Radar chart (12-month cycle)
- Line charts
- Area charts

---

### 6. Budget Performance Analytics

**What it shows:** Budget compliance and spending control

**Metrics:**
- Budget vs actual spending
- Remaining budget
- Budget utilization percentage
- Over-budget alerts
- Budget by category

**Status Indicators:**
- ✅ Under Budget (< 75% spent)
- ⚠️ On Track (75-95% spent)
- 🚨 Warning (95-100% spent)
- ❌ Exceeded (> 100% spent)

---

### 7. Upcoming Payments

**What it shows:** Future payment obligations

**Metrics:**
- Next 30 days payments
- Total amount due
- Days until payment
- New subscriptions starting

**Sorting:** By due date ascending

**Special Indicators:**
- 🆕 New subscription (first payment)
- 🔴 Due within 7 days
- 🟡 Due within 14 days
- 🟢 Due within 30 days

---

### 8. Cost Optimization Analytics

**What it shows:** Savings opportunities and recommendations

**Metrics:**
- Duplicate services
- Unused subscriptions
- Overpriced services
- Annual vs monthly savings
- Bundle opportunities

**AI-Powered:** Uses AI insights engine for recommendations

---

## FRONTEND RENDERING

### Analytics View Component

**Location:** `app/dashboard/page.js` (AnalyticsView component)

**State Management:**

```javascript
const [paymentAnalytics, setPaymentAnalytics] = useState(null)
const [paymentHistory, setPaymentHistory] = useState([])
const [timeRange, setTimeRange] = useState('30') // days
const [isLoading, setIsLoading] = useState(true)
const [hoveredMonth, setHoveredMonth] = useState(null)
const [hoveredCategory, setHoveredCategory] = useState(null)
```

**Data Fetching:**

```javascript
useEffect(() => {
  const fetchAnalytics = async () => {
    setIsLoading(true)
    
    // Calculate date range
    const endDate = new Date()
    const startDate = new Date()
    startDate.setDate(startDate.getDate() - parseInt(timeRange))

    // Parallel fetch
    const [analyticsRes, historyRes] = await Promise.all([
      fetch(`/api/payments/analytics?startDate=${startDate.toISOString()}&endDate=${endDate.toISOString()}`, 
        { credentials: 'include' }
      ),
      fetch(`/api/payments?startDate=${startDate.toISOString()}&endDate=${endDate.toISOString()}&limit=50`, 
        { credentials: 'include' }
      )
    ])
    
    const analyticsData = await analyticsRes.json()
    const historyData = await historyRes.json()
    
    if (analyticsData.success) setPaymentAnalytics(analyticsData)
    if (historyData.success) setPaymentHistory(historyData.payments)
    
    setIsLoading(false)
  }

  fetchAnalytics()
}, [timeRange]) // Re-fetch when time range changes
```

**Loading State:**

```javascript
if (isLoading) {
  return (
    <div className="text-center py-12">
      <div className="w-8 h-8 border-4 border-primary border-t-transparent 
                      rounded-full animate-spin mx-auto mb-4"></div>
      <p>Loading analytics...</p>
    </div>
  )
}
```

---

## GRAPH & CHART TYPES

### 1. Overview Cards

**Type:** Metric cards with gradient backgrounds

**Components:** 4 cards in grid layout

**Styling:**
- Gradient backgrounds (blue, green, yellow, purple)
- Large number display
- Secondary metrics below
- Icons for visual identification
- Framer Motion entrance animations

**Example:**
```jsx
<motion.div
  initial={{ opacity: 0, y: 20 }}
  animate={{ opacity: 1, y: 0 }}
  className="bg-gradient-to-br from-blue-500/10 to-blue-600/5 
             border border-blue-500/20 rounded-xl p-6"
>
  <DollarSign className="text-blue-500" size={24} />
  <h3 className="text-sm text-muted-foreground">Monthly Spending</h3>
  <p className="text-2xl font-bold text-blue-500">${totalMonthlySpend.toFixed(2)}</p>
  <p className="text-xs text-muted-foreground">${totalAnnualSpend.toFixed(2)}/year</p>
</motion.div>
```

**Animation Delays:**
- Card 1: 0ms
- Card 2: 100ms
- Card 3: 200ms
- Card 4: 300ms

---

### 2. Radar Chart (12-Month Spending Cycle)

**Type:** Custom SVG radar chart

**Purpose:** Visualize spending across 12 months of the year

**Data Processing:**
```javascript
// Calculate monthly costs for current year
const monthlyData = Array.from({ length: 12 }, (_, monthIndex) => {
  return activeSubscriptions.reduce((sum, sub) => {
    const startDate = new Date(sub.startDate || sub.date)
    const subStartMonth = startDate.getMonth()
    const subStartYear = startDate.getFullYear()
    
    // Check if subscription was active in this month
    if (subStartYear < currentYear || 
        (subStartYear === currentYear && subStartMonth <= monthIndex)) {
      return sum + getMonthlyCostFromDb(sub)
    }
    return sum
  }, 0)
})

const maxValue = Math.max(...monthlyData, 1)
```

**SVG Rendering:**
```javascript
<svg viewBox="0 0 280 280" className="w-full h-full">
  {/* Background grid circles (4 levels: 25%, 50%, 75%, 100%) */}
  {[0.25, 0.5, 0.75, 1].map((scale, i) => (
    <polygon
      key={i}
      points={Array.from({ length: 12 }, (_, month) => {
        const angle = (month * 30 - 90) * (Math.PI / 180)
        const radius = 100 * scale
        const x = 140 + radius * Math.cos(angle)
        const y = 140 + radius * Math.sin(angle)
        return `${x},${y}`
      }).join(' ')}
      fill="none"
      stroke="currentColor"
      strokeOpacity="0.1"
    />
  ))}
  
  {/* Axis lines from center to each month */}
  {Array.from({ length: 12 }, (_, month) => {
    const angle = (month * 30 - 90) * (Math.PI / 180)
    const x = 140 + 100 * Math.cos(angle)
    const y = 140 + 100 * Math.sin(angle)
    return (
      <line
        key={month}
        x1="140" y1="140"
        x2={x} y2={y}
        stroke="currentColor"
        strokeOpacity="0.1"
      />
    )
  })}
  
  {/* Data polygon (actual spending) */}
  <polygon
    points={monthlyData.map((value, monthIndex) => {
      const angle = (monthIndex * 30 - 90) * (Math.PI / 180)
      const normalizedValue = value / maxValue
      const radius = 90 * Math.max(normalizedValue, 0.05)
      const x = 140 + radius * Math.cos(angle)
      const y = 140 + radius * Math.sin(angle)
      return `${x},${y}`
    }).join(' ')}
    fill="rgba(59, 130, 246, 0.2)"
    stroke="#3B82F6"
    strokeWidth="2"
  />
  
  {/* Interactive data points */}
  {monthlyData.map((value, monthIndex) => (
    <circle
      key={monthIndex}
      cx={calculatedX}
      cy={calculatedY}
      r={hoveredMonth === monthIndex ? 6 : 4}
      fill={hoveredMonth === monthIndex ? '#60A5FA' : '#3B82F6'}
      className="cursor-pointer transition-all duration-150"
      onMouseEnter={() => setHoveredMonth(monthIndex)}
      onMouseLeave={() => setHoveredMonth(null)}
    />
  ))}
  
  {/* Month labels around the circle */}
  {['Jan', 'Feb', 'Mar', ...].map((month, i) => (
    <text x={calculatedX} y={calculatedY} textAnchor="middle">
      {month}
    </text>
  ))}
</svg>
```

**Hover Interaction:**
- Enlarges hovered data point
- Shows tooltip in center with month name and cost
- Smooth transition animations
- Glow effect on hovered point

**Calculations:**
- **Angle:** `(monthIndex * 30 - 90) * (Math.PI / 180)` 
  - 30° per month (360° / 12 months)
  - Start from -90° (top of circle)
- **Radius:** `90 * (value / maxValue)`
  - Normalized to 0-90 radius
  - Minimum 5% to show zero values
- **X Coordinate:** `140 + radius * cos(angle)`
- **Y Coordinate:** `140 + radius * sin(angle)`

---

### 3. Donut/Pie Chart (Category Breakdown)

**Type:** Custom SVG donut chart with interactive segments

**Purpose:** Show spending distribution by category

**Styling:**
- Gray default color
- Highlight color on hover
- 5-pixel gaps between segments
- Donut hole in center
- Center text shows hovered category or total

**Path Calculation:**
```javascript
let currentAngle = -90 // Start from top
const gapAngle = 5 // Gap between slices

categoryData.forEach((category, index) => {
  const percentage = (category.amount / totalAmount) * 100
  const angle = (percentage / 100) * 360 - gapAngle
  const endAngle = currentAngle + angle
  
  // Arc path coordinates
  const startRad = (currentAngle * Math.PI) / 180
  const endRad = (endAngle * Math.PI) / 180
  const radius = 80
  const innerRadius = 75
  
  const midRadius = (radius + innerRadius) / 2
  const strokeWidth = radius - innerRadius
  
  // Generate arc path
  const strokePath = `
    M ${100 + midRadius * cos(startRad)} ${100 + midRadius * sin(startRad)}
    A ${midRadius} ${midRadius} 0 ${largeArc} 1 
      ${100 + midRadius * cos(endRad)} ${100 + midRadius * sin(endRad)}
  `
  
  currentAngle = endAngle + gapAngle
})
```

**Center Display Logic:**
```javascript
{hoveredCategory !== null ? (
  // Show hovered category
  <>
    <text x="100" y="95" className="text-base font-bold">
      {categoryData[hoveredCategory].name}
    </text>
    <text x="100" y="110" className="text-xs">
      {percentage.toFixed(1)}%
    </text>
  </>
) : (
  // Show total
  <>
    <text x="100" y="95" className="text-xl font-bold">
      ${totalMonthlySpend.toFixed(0)}
    </text>
    <text x="100" y="110" className="text-xs">
      Total
    </text>
  </>
)}
```

**Interaction:**
- Hover: Scale segment to 1.05x, change from gray to category color
- Click: (Not implemented, could trigger category filter)
- Smooth CSS transitions

---

### 4. Horizontal Bar Charts (Category Spending)

**Type:** Stacked progress bars with labels

**Purpose:** Detailed breakdown of spending by category

**Layout:**
```jsx
{categoryData.map((category, index) => (
  <div key={category.name}>
    {/* Header with name and amount */}
    <div className="flex items-center justify-between mb-1">
      <span className="text-sm font-medium">{category.name}</span>
      <span className="text-sm font-bold">${category.amount.toFixed(2)}</span>
    </div>
    
    {/* Progress bar */}
    <div className="w-full bg-muted rounded-full h-2">
      <div
        className="h-2 rounded-full transition-all duration-500"
        style={{
          width: `${percentage}%`,
          backgroundColor: colors[index % colors.length]
        }}
      />
    </div>
    
    {/* Percentage label */}
    <p className="text-xs text-muted-foreground mt-1">
      {percentage.toFixed(1)}% of total
    </p>
  </div>
))}
```

**Color Palette:**
```javascript
const colors = [
  '#3B82F6',  // Blue
  '#10B981',  // Green
  '#F59E0B',  // Amber
  '#EF4444',  // Red
  '#8B5CF6',  // Purple
  '#EC4899',  // Pink
  '#14B8A6',  // Teal
  '#F97316',  // Orange
  '#6366F1',  // Indigo
  '#84CC16'   // Lime
]
```

---

### 5. List Views

#### Top Expensive Subscriptions

**Type:** Card list with service icons and bars

**Components:**
- Service icon/logo
- Service name
- Monthly cost
- Billing cycle
- Progress bar showing percentage of budget

```jsx
{topExpensive.map((sub, index) => (
  <div key={sub._id} className="flex items-center gap-4">
    <ServiceIcon service={sub.service} size={32} />
    
    <div className="flex-1">
      <div className="flex items-center justify-between">
        <span className="font-medium">{sub.service.name}</span>
        <span className="font-bold">${monthlyCost.toFixed(2)}/mo</span>
      </div>
      
      <div className="w-full bg-muted rounded-full h-2">
        <div
          className="h-2 rounded-full"
          style={{
            width: `${percentage}%`,
            backgroundColor: colors[index]
          }}
        />
      </div>
      
      <p className="text-xs text-muted-foreground">
        {sub.billingCycle} • {percentage.toFixed(1)}% of budget
      </p>
    </div>
  </div>
))}
```

#### Upcoming Payments Timeline

**Type:** Timeline list with date sorting

**Components:**
- Service icon/logo
- Service name
- Due date
- Days until payment
- "New" badge for first payments
- Payment amount

```jsx
{upcomingPayments.map((sub, index) => {
  const dueDate = new Date(sub.nextBillingDate)
  const daysUntil = Math.ceil((dueDate - today) / (1000 * 60 * 60 * 24))
  
  return (
    <div key={sub._id} className="flex items-center justify-between p-3 
                                   bg-muted/50 rounded-lg">
      <div className="flex items-center gap-3">
        <ServiceIcon service={sub.service} size={32} />
        <div>
          <p className="font-medium">
            {sub.service.name}
            {isNewSubscription && (
              <span className="ml-2 text-xs px-1.5 py-0.5 
                             bg-green-500/10 text-green-500 rounded">
                New
              </span>
            )}
          </p>
          <p className="text-xs text-muted-foreground">
            {formatDate(dueDate)} • {daysUntil} days
          </p>
        </div>
      </div>
      <div className="text-right">
        <p className="font-bold">${sub.cost.amount.toFixed(2)}</p>
        <p className="text-xs text-muted-foreground capitalize">
          {sub.billingCycle}
        </p>
      </div>
    </div>
  )
})}
```

**Sorting:** By due date ascending (earliest first)

---

### 6. Payment History Cards

**Type:** Metric grid (4 columns)

**Metrics Display:**

```jsx
<div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
  <div>
    <p className="text-sm text-muted-foreground">Total Payments</p>
    <p className="text-xl font-bold">{paymentAnalytics.totalPayments}</p>
  </div>
  
  <div>
    <p className="text-sm text-muted-foreground">Total Paid</p>
    <p className="text-xl font-bold">
      ${paymentAnalytics.totalAmount.toFixed(2)}
    </p>
  </div>
  
  <div>
    <p className="text-sm text-muted-foreground">Average Payment</p>
    <p className="text-xl font-bold">
      ${paymentAnalytics.avgAmount.toFixed(2)}
    </p>
  </div>
  
  <div>
    <p className="text-sm text-muted-foreground">On-Time Rate</p>
    <p className="text-xl font-bold text-green-500">
      {paymentAnalytics.onTimePercentage.toFixed(0)}%
    </p>
  </div>
</div>
```

**Color Coding:**
- On-time rate: Green if > 90%, Yellow if 75-90%, Red if < 75%

---

### 7. Time Range Selector

**Type:** Dropdown select

**Options:**
- Last 7 days
- Last 30 days
- Last 90 days
- Last year

**Implementation:**
```jsx
<select
  value={timeRange}
  onChange={(e) => setTimeRange(e.target.value)}
  className="px-4 py-2 bg-card border border-border rounded-lg"
>
  <option value="7">Last 7 days</option>
  <option value="30">Last 30 days</option>
  <option value="90">Last 90 days</option>
  <option value="365">Last year</option>
</select>
```

**Effect:** Triggers `useEffect` to re-fetch analytics data

---

## CACHING STRATEGY

### Cache Manager

**Location:** `lib/cache/cacheManager.js`

**Implementation:** Redis-compatible caching layer

### Cache Keys

```javascript
// Dashboard analytics
`analytics:dashboard:${userId}:${timeframe}:${includeDetails}`

// Custom queries
`analytics:custom:${userId}:${queryHash}`

// User insights
`insights:${userId}`

// Payment analytics
`payments:analytics:${userId}:${startDate}:${endDate}`
```

### TTL (Time To Live) Strategy

| Data Type | TTL | Reason |
|-----------|-----|--------|
| 24h Dashboard | 5 minutes | Frequent updates needed |
| 7d Dashboard | 15 minutes | Balance between freshness and performance |
| 30d Dashboard | 1 hour | Less frequent changes |
| 90d+ Dashboard | 2 hours | Historical data rarely changes |
| Custom Queries | 15 minutes | Varied queries need shorter cache |
| AI Insights | 1 hour | Computationally expensive |
| Payment Analytics | 30 minutes | Moderate update frequency |

### Cache Invalidation

**Triggers:**
1. New subscription created
2. Subscription updated (cost, status, etc.)
3. Subscription deleted
4. Payment recorded
5. Budget created/updated
6. User settings changed

**Implementation:**
```javascript
// On subscription create/update/delete
await cache.analytics.delete(`analytics:*:${userId}:*`)
await cache.insights.delete(userId)

// On payment recorded
await cache.analytics.delete(`payments:analytics:${userId}:*`)
```

### Cache Warming

**Strategy:** Preload common analytics on login

```javascript
// After successful login
async function warmCache(userId) {
  // Prefetch common dashboards
  await Promise.all([
    analytics.getDashboard(userId, '7d'),
    analytics.getDashboard(userId, '30d'),
    insights.generate(userId)
  ])
}
```

---

## AI-POWERED INSIGHTS

### Insights Engine

**Location:** `lib/ai/insights.js`

**Class:** `SubscriptionAnalytics`

### Insight Types

#### 1. Duplicate Services

**Detection Logic:**
```javascript
// Group subscriptions by category
const categoryGroups = {}
subscriptions.forEach(sub => {
  const category = sub.service.category
  if (!categoryGroups[category]) {
    categoryGroups[category] = []
  }
  categoryGroups[category].push(sub)
})

// Find categories with multiple subscriptions
Object.entries(categoryGroups).forEach(([category, subs]) => {
  if (subs.length >= 2) {
    const totalCost = subs.reduce((sum, sub) => sum + getMonthlyCost(sub), 0)
    const potentialSavings = totalCost - Math.max(...subs.map(getMonthlyCost))
    
    insights.push({
      type: 'cost_optimization',
      category: 'duplicate_services',
      priority: 'medium',
      title: `Multiple ${category} Subscriptions`,
      description: `You have ${subs.length} ${category} subscriptions.`,
      impact: {
        savings: potentialSavings,
        percentage: (potentialSavings / totalCost) * 100
      },
      recommendations: [
        'Compare features of each service',
        'Keep the most comprehensive service',
        `Potential monthly savings: $${potentialSavings.toFixed(2)}`
      ]
    })
  }
})
```

#### 2. High Category Spending

**Detection Logic:**
```javascript
// Calculate category percentages
const categorySpending = {}
subscriptions.forEach(sub => {
  const category = sub.service.category
  const cost = getMonthlyCost(sub)
  categorySpending[category] = (categorySpending[category] || 0) + cost
})

// Find dominant category
const sortedCategories = Object.entries(categorySpending)
  .sort(([,a], [,b]) => b - a)

const topCategory = sortedCategories[0]
const percentage = (topCategory[1] / totalSpending) * 100

if (percentage > 40) {
  insights.push({
    type: 'spending_analysis',
    category: 'high_category_spending',
    priority: 'medium',
    title: `High Spending in ${topCategory[0]}`,
    description: `${topCategory[0]} accounts for ${percentage.toFixed(1)}% of spending.`,
    impact: {
      amount: topCategory[1],
      percentage: percentage
    },
    recommendations: [
      `Review ${topCategory[0]} subscriptions for value`,
      'Consider bundled alternatives',
      'Look for annual discounts'
    ]
  })
}
```

#### 3. Spending Growth

**Detection Logic:**
```javascript
// Calculate recent growth rate
if (analytics && analytics.monthlyTrends) {
  const recentMonths = analytics.monthlyTrends.slice(-3)
  const growthRate = (recentMonths[2] - recentMonths[0]) / recentMonths[0]
  
  if (growthRate > 0.15) { // 15% growth threshold
    insights.push({
      type: 'trend_analysis',
      category: 'spending_growth',
      priority: 'high',
      title: 'Rapid Spending Growth',
      description: `Spending grew by ${(growthRate * 100).toFixed(1)}% recently.`,
      impact: {
        growthRate: growthRate,
        projectedIncrease: monthlyTotal * growthRate
      },
      recommendations: [
        'Review recent subscription additions',
        'Set spending alerts',
        'Consider subscription audit'
      ]
    })
  }
}
```

#### 4. Budget Exceeded

**Detection Logic:**
```javascript
// Check budget compliance
budgets.forEach(async budget => {
  await budget.calculateCurrentSpent()
  
  if (budget.status === 'exceeded') {
    const overAmount = budget.currentSpent - budget.amount
    const percentage = (overAmount / budget.amount) * 100
    
    insights.push({
      type: 'budget_alert',
      category: 'budget_exceeded',
      priority: 'critical',
      title: `Budget Exceeded: ${budget.name}`,
      description: `You've exceeded your ${budget.name} budget by $${overAmount.toFixed(2)}.`,
      impact: {
        overAmount: overAmount,
        percentage: percentage
      },
      recommendations: [
        'Review subscriptions in this category',
        'Consider pausing non-essential services',
        'Adjust budget allocation'
      ]
    })
  }
})
```

#### 5. Unused Subscriptions

**Detection Logic:**
```javascript
// Find subscriptions with no recent activity
const unusedThresholdDays = 30

subscriptions.forEach(sub => {
  const lastUsed = sub.lastUsedAt || sub.createdAt
  const daysSinceUse = Math.floor((Date.now() - lastUsed) / (1000 * 60 * 60 * 24))
  
  if (daysSinceUse > unusedThresholdDays) {
    insights.push({
      type: 'usage_analysis',
      category: 'unused_subscription',
      priority: 'medium',
      title: `Unused Service: ${sub.service.name}`,
      description: `No activity for ${daysSinceUse} days. Consider canceling.`,
      impact: {
        potentialSavings: getMonthlyCost(sub),
        unusedDays: daysSinceUse
      },
      recommendations: [
        'Review if still needed',
        'Consider canceling',
        `Save $${getMonthlyCost(sub).toFixed(2)}/month`
      ]
    })
  }
})
```

#### 6. Annual vs Monthly Savings

**Detection Logic:**
```javascript
// Find monthly subscriptions that offer annual discounts
subscriptions.forEach(sub => {
  if (sub.billingCycle === 'monthly') {
    // Check if annual plan exists and calculate savings
    const monthlyAnnualCost = getMonthlyCost(sub) * 12
    const typicalAnnualDiscount = 0.20 // 20% typical discount
    const potentialSavings = monthlyAnnualCost * typicalAnnualDiscount
    
    if (potentialSavings > 5) { // Minimum $5 savings threshold
      insights.push({
        type: 'cost_optimization',
        category: 'billing_optimization',
        priority: 'low',
        title: `Annual Savings Available: ${sub.service.name}`,
        description: `Save by switching to annual billing.`,
        impact: {
          annualSavings: potentialSavings,
          percentage: typicalAnnualDiscount * 100
        },
        recommendations: [
          'Check if annual plan is available',
          `Potential annual savings: $${potentialSavings.toFixed(2)}`,
          'Compare annual vs monthly pricing'
        ]
      })
    }
  }
})
```

### Insight Prioritization

**Algorithm:**
```javascript
prioritizeInsights(insights) {
  // Priority weights
  const priorityScores = {
    critical: 100,
    high: 75,
    medium: 50,
    low: 25
  }
  
  // Category weights
  const categoryScores = {
    budget_exceeded: 50,
    spending_growth: 40,
    duplicate_services: 30,
    high_category_spending: 20,
    unused_subscription: 15,
    billing_optimization: 10
  }
  
  return insights.sort((a, b) => {
    // Calculate scores
    const scoreA = (priorityScores[a.priority] || 0) + 
                   (categoryScores[a.category] || 0) +
                   (a.impact?.savings || 0)
    
    const scoreB = (priorityScores[b.priority] || 0) + 
                   (categoryScores[b.category] || 0) +
                   (b.impact?.savings || 0)
    
    return scoreB - scoreA
  })
}
```

### Insight Display

**Location:** Frontend dashboard

**Format:**
```jsx
{insights.map(insight => (
  <div className={`p-4 rounded-lg border ${getSeverityColor(insight.priority)}`}>
    <div className="flex items-center justify-between mb-2">
      <h4 className="font-semibold">{insight.title}</h4>
      <Badge variant={insight.priority}>{insight.priority}</Badge>
    </div>
    
    <p className="text-sm text-muted-foreground mb-3">
      {insight.description}
    </p>
    
    {insight.impact && (
      <div className="mb-3">
        <p className="text-sm font-medium">
          💰 Potential Savings: ${insight.impact.savings.toFixed(2)}/month
        </p>
      </div>
    )}
    
    <div className="space-y-1">
      {insight.recommendations.map((rec, idx) => (
        <p key={idx} className="text-xs">✓ {rec}</p>
      ))}
    </div>
    
    {insight.actionable && (
      <button className="mt-3 text-sm font-medium text-primary">
        {insight.actionText}
      </button>
    )}
  </div>
))}
```

---

## CODE EXAMPLES

### Complete Analytics Fetch Flow

```javascript
// Frontend Component
const AnalyticsView = ({ subscriptions }) => {
  const [analytics, setAnalytics] = useState(null)
  const [timeRange, setTimeRange] = useState('30')
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        setIsLoading(true)
        
        // Calculate date range
        const endDate = new Date()
        const startDate = new Date()
        startDate.setDate(startDate.getDate() - parseInt(timeRange))

        // Parallel requests
        const [paymentAnalyticsRes, paymentHistoryRes] = await Promise.all([
          fetch(
            `/api/payments/analytics?` + 
            `startDate=${startDate.toISOString()}&` +
            `endDate=${endDate.toISOString()}`,
            { credentials: 'include' }
          ),
          fetch(
            `/api/payments?` +
            `startDate=${startDate.toISOString()}&` +
            `endDate=${endDate.toISOString()}&` +
            `limit=50`,
            { credentials: 'include' }
          )
        ])

        const [paymentData, historyData] = await Promise.all([
          paymentAnalyticsRes.json(),
          paymentHistoryRes.json()
        ])

        if (paymentData.success) {
          setAnalytics(paymentData)
        }
        
        setIsLoading(false)
      } catch (error) {
        console.error('Error fetching analytics:', error)
        setIsLoading(false)
      }
    }

    fetchAnalytics()
  }, [timeRange])

  // ... rest of component
}
```

### Backend API Handler

```javascript
// app/api/payments/analytics/route.js
export async function GET(request) {
  try {
    // 1. Authenticate
    const { user, error } = await authenticateUser(request)
    if (!user) {
      return NextResponse.json({
        success: false,
        message: 'Not authenticated'
      }, { status: 401 })
    }

    // 2. Connect to database
    await connectDB()

    // 3. Parse query parameters
    const { searchParams } = new URL(request.url)
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')

    // 4. Get analytics using aggregation
    const analytics = await Payment.getPaymentAnalytics(user._id, {
      startDate,
      endDate
    })

    // 5. Get category breakdown
    const byCategory = await Payment.getPaymentsByCategory(user._id, {
      startDate,
      endDate
    })

    // 6. Calculate derived metrics
    const onTimePercentage = analytics.totalPayments > 0 
      ? (analytics.onTimePayments / analytics.totalPayments) * 100 
      : 0

    // 7. Return formatted response
    return NextResponse.json({
      success: true,
      analytics: {
        ...analytics,
        onTimePercentage: Math.round(onTimePercentage * 100) / 100
      },
      byCategory
    })

  } catch (error) {
    console.error('Error fetching payment analytics:', error)
    return NextResponse.json({
      success: false,
      message: 'Internal server error'
    }, { status: 500 })
  }
}
```

### MongoDB Aggregation Pipeline

```javascript
// lib/models/Payment.js
paymentSchema.statics.getPaymentAnalytics = async function(userId, options = {}) {
  const { startDate, endDate } = options
  
  // Build match stage
  const matchStage = {
    userId: mongoose.Types.ObjectId(userId)
  }
  
  if (startDate || endDate) {
    matchStage.paymentDate = {}
    if (startDate) matchStage.paymentDate.$gte = new Date(startDate)
    if (endDate) matchStage.paymentDate.$lte = new Date(endDate)
  }
  
  // Run aggregation
  const result = await this.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: null,
        totalPayments: { $sum: 1 },
        totalAmount: { $sum: '$amount' },
        avgAmount: { $avg: '$amount' },
        onTimePayments: {
          $sum: {
            $cond: [
              { $lte: ['$paymentDate', '$dueDate'] },
              1,
              0
            ]
          }
        }
      }
    }
  ])
  
  return result[0] || {
    totalPayments: 0,
    totalAmount: 0,
    avgAmount: 0,
    onTimePayments: 0
  }
}
```

### Generate Analytics Record

```javascript
// lib/models/Analytics.js
analyticsSchema.statics.generateForPeriod = async function(userId, period, date) {
  // 1. Determine date range
  let startDate, endDate
  switch(period) {
    case 'monthly':
      startDate = startOfMonth(date)
      endDate = endOfMonth(date)
      break
    // ... other periods
  }
  
  // 2. Get user's subscriptions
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
  
  // 3. Calculate spending metrics
  let totalSpent = 0
  const categorySpending = new Map()
  
  subscriptions.forEach(sub => {
    const monthlyCost = sub.monthlyCost || 0
    totalSpent += monthlyCost
    
    // Group by category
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
  })
  
  // 4. Calculate percentages
  Array.from(categorySpending.values()).forEach(cat => {
    cat.percentage = totalSpent > 0 ? (cat.amount / totalSpent) * 100 : 0
  })
  
  // 5. Get subscription statistics
  const subscriptionStats = {
    active: subscriptions.filter(s => s.status === 'active').length,
    cancelled: subscriptions.filter(s => s.status === 'cancelled').length,
    paused: subscriptions.filter(s => s.status === 'paused').length,
    expired: subscriptions.filter(s => s.status === 'expired').length,
    total: subscriptions.length
  }
  
  // 6. Create/update analytics record
  const analytics = await this.findOneAndUpdate(
    { userId, period, date: startDate },
    {
      userId,
      period,
      date: startDate,
      totalSpent: {
        amount: totalSpent,
        currency: 'USD'
      },
      categorySpending: Array.from(categorySpending.values()),
      subscriptionStats
      // ... other fields
    },
    { 
      upsert: true, 
      new: true 
    }
  )
  
  // 7. Generate insights and growth data
  await analytics.calculateGrowth()
  analytics.generateInsights()
  await analytics.save()
  
  return analytics
}
```

---

## PERFORMANCE OPTIMIZATION

### 1. Query Optimization

**Indexes:**
```javascript
// Ensure proper indexes exist
Analytics: { userId: 1, period: 1, date: -1 }
Payment: { userId: 1, paymentDate: -1 }
Subscription: { userId: 1, status: 1 }
```

**Aggregation Pipeline:**
- Use `$match` early to reduce document set
- Use `$project` to limit fields returned
- Avoid `$lookup` when possible (use denormalization)

### 2. Parallel Processing

```javascript
// Fetch multiple analytics in parallel
const [overview, trends, costs, categories] = await Promise.all([
  analytics.getUserOverview(userId, startDate, endDate),
  analytics.getSubscriptionTrends(userId, startDate, endDate),
  analytics.getCostAnalysis(userId, startDate, endDate),
  analytics.getCategoryBreakdown(userId, startDate, endDate)
])
```

### 3. Caching Strategy

- **Dashboard:** Cache for 15 minutes to 2 hours based on timeframe
- **Custom Queries:** Cache for 15 minutes
- **Insights:** Cache for 1 hour (computationally expensive)
- **Invalidate on data changes:** Clear relevant caches when subscriptions/payments updated

### 4. Frontend Optimization

**React Optimization:**
```javascript
// Memoize expensive calculations
const categoryData = useMemo(() => {
  return subscriptions.reduce((acc, sub) => {
    // ... calculation
  }, {})
}, [subscriptions])

// Debounce chart hover effects
const debouncedHover = debounce((index) => {
  setHoveredCategory(index)
}, 50)
```

**Lazy Loading:**
```javascript
// Load detailed analytics only when tab is active
const [activeTab, setActiveTab] = useState('overview')

useEffect(() => {
  if (activeTab === 'analytics') {
    fetchDetailedAnalytics()
  }
}, [activeTab])
```

### 5. Data Denormalization

Store frequently accessed data directly in documents:

```javascript
// Payment model includes denormalized data
{
  serviceName: String,      // From subscription
  category: String,         // From service
  billingCycle: String      // From subscription
}
```

Benefits:
- Eliminates joins/lookups
- Faster queries
- Reduced database load

Trade-off:
- Data duplication
- Requires sync on updates

---

## TROUBLESHOOTING

### Common Issues

#### 1. Analytics Not Loading

**Symptoms:** Loading spinner indefinitely

**Causes:**
- API authentication failure
- Network error
- Database connection issue

**Debug:**
```javascript
// Check browser console
console.log('Analytics fetch error:', error)

// Check network tab for failed requests
// Look for 401 (auth), 500 (server), or timeout errors
```

**Solutions:**
- Verify auth token exists and is valid
- Check MongoDB connection
- Review API error logs

#### 2. Incorrect Calculations

**Symptoms:** Numbers don't match expectations

**Causes:**
- Date range issues
- Timezone problems
- Billing cycle conversion errors

**Debug:**
```javascript
// Log intermediate calculations
console.log('Active subscriptions:', activeSubscriptions.length)
console.log('Total monthly cost:', totalMonthlySpend)
console.log('Category breakdown:', categorySpending)
```

**Solutions:**
- Use consistent date handling (date-fns)
- Verify billing cycle conversions
- Check currency conversions

#### 3. Charts Not Rendering

**Symptoms:** Blank chart areas

**Causes:**
- No data available
- SVG calculation errors
- CSS conflicts

**Debug:**
```javascript
// Check if data exists
console.log('Chart data:', monthlyData)
console.log('Max value:', maxValue)

// Verify SVG coordinates
console.log('Point coordinates:', { x, y, radius })
```

**Solutions:**
- Handle empty data gracefully
- Add minimum values for visibility
- Validate coordinate calculations

#### 4. Cache Stale Data

**Symptoms:** Old data displayed after updates

**Causes:**
- Cache not invalidated
- TTL too long
- Cache key mismatch

**Solutions:**
```javascript
// Force cache refresh
await cache.analytics.delete(`analytics:*:${userId}:*`)

// Reduce TTL for testing
await cache.analytics.set(key, data, 60) // 1 minute
```

---

## FUTURE ENHANCEMENTS

### Planned Features

1. **Export Functionality**
   - CSV export
   - PDF reports
   - Excel spreadsheets
   - Email scheduled reports

2. **Advanced Filters**
   - Multiple category selection
   - Amount range filtering
   - Status filtering
   - Custom date ranges

3. **Comparison Views**
   - Month-over-month comparison
   - Year-over-year comparison
   - Benchmark against averages
   - Goal tracking

4. **Predictive Analytics**
   - Spending forecasts
   - Trend predictions
   - Anomaly detection
   - Budget recommendations

5. **Interactive Charts**
   - Drill-down capabilities
   - Click to filter
   - Zoom and pan
   - Custom time ranges

6. **Real-Time Updates**
   - WebSocket integration
   - Live dashboard updates
   - Instant notifications
   - Push alerts

7. **Mobile Optimization**
   - Responsive charts
   - Touch gestures
   - Simplified views
   - Native app integration

---

## SUMMARY

### Key Takeaways

1. **Architecture:** Multi-layered system with clear separation of concerns
2. **Data Flow:** Frontend → API → Cache → Database → Processing → Response
3. **Models:** Analytics and Payment models store pre-calculated and raw data
4. **API:** RESTful endpoints with authentication, rate limiting, and caching
5. **Visualization:** Custom SVG charts with interactive features
6. **AI Insights:** Pattern recognition and recommendation engine
7. **Performance:** Caching, parallel processing, and query optimization
8. **Scalability:** Designed to handle growing data volumes efficiently

### Technology Highlights

- **MongoDB Aggregation:** Efficient data processing
- **Redis Caching:** Fast repeated queries
- **Framer Motion:** Smooth animations
- **Custom SVG:** Flexible, lightweight charts
- **JWT Auth:** Secure API access
- **Rate Limiting:** Prevent abuse
- **AI Engine:** Intelligent recommendations

---

**Last Updated:** January 29, 2026  
**Maintained By:** Development Team  
**Version:** 1.0.0
