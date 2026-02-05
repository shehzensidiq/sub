# BILLING HISTORY DOCUMENTATION

**Last Updated:** January 29, 2026  
**Project:** Subscription Manager  
**Purpose:** Complete documentation of the Billing History feature from database to UI

---

## TABLE OF CONTENTS

1. [Overview](#overview)
2. [Database Model](#database-model)
3. [API Endpoints](#api-endpoints)
4. [Data Flow](#data-flow)
5. [Frontend Component](#frontend-component)
6. [UI Layout & Design](#ui-layout--design)
7. [Features & Functionality](#features--functionality)
8. [Code Implementation](#code-implementation)
9. [Integration with Other Features](#integration-with-other-features)

---

## OVERVIEW

The Billing History feature provides users with a comprehensive view of all their past subscription payments. It tracks every payment made, allows filtering and searching, and displays summary statistics to help users understand their spending patterns.

### Key Features

- **Complete Payment Records**: Every payment made through "Mark as Paid" is recorded
- **Flexible Filtering**: Filter by time range (all time, 30 days, 90 days, 1 year)
- **Search Capability**: Search payments by service name or category
- **Sortable Columns**: Sort by date, amount, or service name
- **Summary Statistics**: Total paid, average payment, this month's spending
- **Monthly Breakdown**: Visual breakdown of spending by month
- **Real-time Updates**: Reflects new payments immediately

### Technology Stack

- **Database**: MongoDB with Mongoose ODM
- **Backend**: Next.js API Routes
- **Frontend**: React with Framer Motion animations
- **Date Handling**: date-fns library
- **Styling**: Tailwind CSS with gradient cards

---

## DATABASE MODEL

### Payment Model

**Location:** `lib/models/Payment.js`

The Payment model stores individual payment records with denormalized data for efficient queries.

#### Schema Structure

```javascript
const paymentSchema = new mongoose.Schema({
  // User reference
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User ID is required'],
    index: true
  },
  
  // Subscription reference
  subscriptionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subscription',
    required: [true, 'Subscription ID is required'],
    index: true
  },
  
  // Payment Information
  amount: {
    type: Number,
    required: [true, 'Payment amount is required'],
    min: [0, 'Payment amount cannot be negative']
  },
  
  currency: {
    type: String,
    required: [true, 'Currency is required'],
    default: 'USD',
    enum: ['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'JPY', 'INR', 'CNY', 
           'CHF', 'SEK', 'NOK', 'DKK', 'PLN', 'BRL', 'RUB', 'KRW', 
           'SGD', 'HKD', 'MXN', 'ZAR']
  },
  
  // Payment Date - when the payment was made
  paymentDate: {
    type: Date,
    required: [true, 'Payment date is required'],
    default: Date.now,
    index: true
  },
  
  // Due Date - when the payment was originally due
  dueDate: {
    type: Date,
    required: [true, 'Due date is required']
  },
  
  // Payment Status
  status: {
    type: String,
    enum: ['completed', 'pending', 'failed', 'refunded'],
    default: 'completed'
  },
  
  // Payment Method
  paymentMethod: {
    type: String,
    enum: ['credit_card', 'debit_card', 'paypal', 'bank_transfer', 
           'apple_pay', 'google_pay', 'cash', 'other'],
    default: 'other'
  },
  
  // Service Information (denormalized for analytics)
  serviceName: {
    type: String,
    required: true
  },
  
  billingCycle: {
    type: String,
    enum: ['weekly', 'monthly', 'quarterly', 'yearly', 'lifetime'],
    required: true
  },
  
  category: {
    type: String
  },
  
  // Additional Information
  notes: {
    type: String,
    maxlength: [500, 'Notes cannot exceed 500 characters']
  },
  
  // Metadata
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
})
```

#### Database Indexes

```javascript
// For efficient queries
paymentSchema.index({ userId: 1, paymentDate: -1 })      // User's payment history
paymentSchema.index({ subscriptionId: 1, paymentDate: -1 }) // Subscription payments
paymentSchema.index({ userId: 1, status: 1 })            // Filter by status
paymentSchema.index({ paymentDate: -1 })                 // Global date sorting
```

#### Virtual Fields

```javascript
// Check if payment was on time
paymentSchema.virtual('isOnTime').get(function() {
  return this.paymentDate <= this.dueDate
})

// Calculate days late (negative if early)
paymentSchema.virtual('daysLate').get(function() {
  const diffTime = this.paymentDate - this.dueDate
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
  return diffDays
})
```

#### Static Methods

**Get Payment History:**

```javascript
paymentSchema.statics.getPaymentHistory = async function(userId, options = {}) {
  const { 
    startDate, 
    endDate, 
    subscriptionId,
    limit = 100,
    skip = 0 
  } = options
  
  const query = { userId }
  
  if (startDate || endDate) {
    query.paymentDate = {}
    if (startDate) query.paymentDate.$gte = new Date(startDate)
    if (endDate) query.paymentDate.$lte = new Date(endDate)
  }
  
  if (subscriptionId) {
    query.subscriptionId = subscriptionId
  }
  
  return this.find(query)
    .populate('subscriptionId')
    .sort({ paymentDate: -1 })
    .limit(limit)
    .skip(skip)
}
```

**Get Payment Analytics:**

```javascript
paymentSchema.statics.getPaymentAnalytics = async function(userId, options = {}) {
  const { startDate, endDate } = options
  
  const matchStage = { userId: mongoose.Types.ObjectId(userId) }
  
  if (startDate || endDate) {
    matchStage.paymentDate = {}
    if (startDate) matchStage.paymentDate.$gte = new Date(startDate)
    if (endDate) matchStage.paymentDate.$lte = new Date(endDate)
  }
  
  const analytics = await this.aggregate([
    { $match: matchStage },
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
  
  return analytics[0] || {
    totalPayments: 0,
    totalAmount: 0,
    avgAmount: 0,
    onTimePayments: 0
  }
}
```

**Get Payments by Category:**

```javascript
paymentSchema.statics.getPaymentsByCategory = async function(userId, options = {}) {
  const { startDate, endDate } = options
  
  const matchStage = { userId: mongoose.Types.ObjectId(userId) }
  
  if (startDate || endDate) {
    matchStage.paymentDate = {}
    if (startDate) matchStage.paymentDate.$gte = new Date(startDate)
    if (endDate) matchStage.paymentDate.$lte = new Date(endDate)
  }
  
  return this.aggregate([
    { $match: matchStage },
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
}
```

---

## API ENDPOINTS

### 1. Get Payment History

**Endpoint:** `GET /api/payments`  
**Location:** `app/api/payments/route.js`

Fetches user's payment history with filtering and pagination.

#### Query Parameters

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `subscriptionId` | String | No | - | Filter by specific subscription |
| `startDate` | ISO Date | No | - | Start of date range |
| `endDate` | ISO Date | No | - | End of date range |
| `limit` | Number | No | 100 | Max records to return |
| `skip` | Number | No | 0 | Records to skip (pagination) |

#### Authentication

Requires valid JWT token in `auth-token` cookie.

#### Response Structure

```javascript
{
  success: true,
  payments: [
    {
      _id: "ObjectId",
      userId: "ObjectId",
      subscriptionId: {
        _id: "ObjectId",
        serviceName: "Netflix",
        // ... populated subscription data
      },
      amount: 15.99,
      currency: "USD",
      paymentDate: "2026-01-15T00:00:00.000Z",
      dueDate: "2026-01-15T00:00:00.000Z",
      status: "completed",
      paymentMethod: "credit_card",
      serviceName: "Netflix",
      billingCycle: "monthly",
      category: "Streaming",
      notes: "",
      createdAt: "2026-01-15T10:30:00.000Z",
      updatedAt: "2026-01-15T10:30:00.000Z"
    },
    // ... more payments
  ],
  pagination: {
    total: 150,
    limit: 100,
    skip: 0,
    hasMore: true
  }
}
```

#### Implementation

```javascript
// app/api/payments/route.js
export async function GET(request) {
  try {
    // Authenticate user
    const { user, error } = await authenticateUser(request)
    
    if (!user) {
      return NextResponse.json({
        success: false,
        message: error || 'Not authenticated'
      }, { status: 401 })
    }

    await connectDB()

    // Parse query parameters
    const { searchParams } = new URL(request.url)
    const subscriptionId = searchParams.get('subscriptionId')
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')
    const limit = parseInt(searchParams.get('limit')) || 100
    const skip = parseInt(searchParams.get('skip')) || 0

    // Fetch payment history
    const payments = await Payment.getPaymentHistory(user._id, {
      subscriptionId,
      startDate,
      endDate,
      limit,
      skip
    })

    // Get total count for pagination
    const query = { userId: user._id }
    if (subscriptionId) query.subscriptionId = subscriptionId
    if (startDate || endDate) {
      query.paymentDate = {}
      if (startDate) query.paymentDate.$gte = new Date(startDate)
      if (endDate) query.paymentDate.$lte = new Date(endDate)
    }
    const totalCount = await Payment.countDocuments(query)

    return NextResponse.json({
      success: true,
      payments,
      pagination: {
        total: totalCount,
        limit,
        skip,
        hasMore: skip + payments.length < totalCount
      }
    })

  } catch (error) {
    console.error('Error fetching payment history:', error)
    return NextResponse.json({
      success: false,
      message: 'Internal server error'
    }, { status: 500 })
  }
}
```

---

### 2. Get Payment Analytics

**Endpoint:** `GET /api/payments/analytics`  
**Location:** `app/api/payments/analytics/route.js`

Fetches aggregated payment statistics.

#### Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `startDate` | ISO Date | No | Start of date range |
| `endDate` | ISO Date | No | End of date range |

#### Response Structure

```javascript
{
  success: true,
  analytics: {
    totalPayments: 45,
    totalAmount: 543.87,
    avgAmount: 12.09,
    onTimePayments: 42,
    onTimePercentage: 93.33
  },
  byCategory: [
    {
      _id: "Streaming",
      totalPayments: 12,
      totalAmount: 191.88,
      avgAmount: 15.99
    },
    {
      _id: "Music",
      totalPayments: 12,
      totalAmount: 119.88,
      avgAmount: 9.99
    }
    // ... more categories
  ]
}
```

#### Implementation

```javascript
// app/api/payments/analytics/route.js
export async function GET(request) {
  try {
    const { user, error } = await authenticateUser(request)
    
    if (!user) {
      return NextResponse.json({
        success: false,
        message: error || 'Not authenticated'
      }, { status: 401 })
    }

    await connectDB()

    const { searchParams } = new URL(request.url)
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')

    // Get overall payment analytics
    const analytics = await Payment.getPaymentAnalytics(user._id, {
      startDate,
      endDate
    })

    // Get payments by category
    const byCategory = await Payment.getPaymentsByCategory(user._id, {
      startDate,
      endDate
    })

    // Calculate on-time payment percentage
    const onTimePercentage = analytics.totalPayments > 0 
      ? (analytics.onTimePayments / analytics.totalPayments) * 100 
      : 0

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

---

### 3. Mark Subscription as Paid

**Endpoint:** `POST /api/subscriptions/{id}/mark-paid`  
**Location:** `app/api/subscriptions/[id]/mark-paid/route.js`

Records a payment for a subscription and updates the next billing date.

#### Request Body

```javascript
{
  paymentDate: "2026-01-15T00:00:00.000Z",  // Optional, defaults to now
  paymentMethod: "credit_card",              // Optional, defaults to 'other'
  notes: "Paid via mobile app"               // Optional
}
```

#### Response Structure

```javascript
{
  success: true,
  message: "Payment recorded successfully",
  payment: {
    _id: "ObjectId",
    amount: 15.99,
    currency: "USD",
    paymentDate: "2026-01-15T00:00:00.000Z",
    dueDate: "2026-01-15T00:00:00.000Z"
  },
  subscription: {
    _id: "ObjectId",
    nextBillingDate: "2026-02-15T00:00:00.000Z"
  }
}
```

#### Implementation Flow

```javascript
// app/api/subscriptions/[id]/mark-paid/route.js
export async function POST(request, { params }) {
  try {
    const { user, error } = await authenticateUser(request)
    
    if (!user) {
      return NextResponse.json({
        success: false,
        message: error || 'Not authenticated'
      }, { status: 401 })
    }

    await connectDB()

    const { id } = params
    const body = await request.json()
    const { 
      paymentDate = new Date(),
      paymentMethod = 'other',
      notes = ''
    } = body

    // Find subscription and verify ownership
    const subscription = await Subscription.findOne({ 
      _id: id, 
      userId: user._id 
    }).populate('category')

    if (!subscription) {
      return NextResponse.json({
        success: false,
        message: 'Subscription not found'
      }, { status: 404 })
    }

    // Check if subscription is active
    if (subscription.status !== 'active') {
      return NextResponse.json({
        success: false,
        message: 'Can only mark active subscriptions as paid'
      }, { status: 400 })
    }

    // Create payment record
    const payment = new Payment({
      userId: user._id,
      subscriptionId: subscription._id,
      amount: subscription.cost.amount,
      currency: subscription.cost.currency,
      paymentDate: new Date(paymentDate),
      dueDate: subscription.nextBillingDate,
      status: 'completed',
      paymentMethod,
      serviceName: subscription.serviceName,
      billingCycle: subscription.billingCycle,
      category: subscription.category?.name || 'Other',
      notes
    })

    await payment.save()

    // Update subscription's next billing date
    const currentNextBillingDate = subscription.nextBillingDate
    const newNextBillingDate = calculateNextBillingDate(
      currentNextBillingDate, 
      subscription.billingCycle
    )
    
    subscription.nextBillingDate = newNextBillingDate
    
    // Add event to subscription history
    subscription.events.push({
      type: 'RENEWED',
      at: new Date(),
      meta: {
        paymentId: payment._id,
        amount: payment.amount,
        currency: payment.currency,
        previousBillingDate: currentNextBillingDate
      }
    })

    await subscription.save()

    return NextResponse.json({
      success: true,
      message: 'Payment recorded successfully',
      payment: {
        _id: payment._id,
        amount: payment.amount,
        currency: payment.currency,
        paymentDate: payment.paymentDate,
        dueDate: payment.dueDate
      },
      subscription: {
        _id: subscription._id,
        nextBillingDate: subscription.nextBillingDate
      }
    }, { status: 201 })

  } catch (error) {
    console.error('Error recording payment:', error)
    return NextResponse.json({
      success: false,
      message: 'Internal server error',
      error: error.message
    }, { status: 500 })
  }
}
```

---

## DATA FLOW

### Complete Data Flow Diagram

```
┌─────────────────────────────────────────────────────────────┐
│              BILLING HISTORY DATA FLOW                       │
└─────────────────────────────────────────────────────────────┘

1. PAYMENT CREATION (Mark as Paid)
   │
   ├─ User clicks "Mark as Paid" button on subscription
   │
   ├─ Frontend sends POST request:
   │  POST /api/subscriptions/{id}/mark-paid
   │  Body: { paymentDate, paymentMethod, notes }
   │
   ├─ Backend:
   │  ├─ Authenticates user (JWT cookie)
   │  ├─ Validates subscription exists and is owned by user
   │  ├─ Checks subscription status === 'active'
   │  ├─ Creates Payment document
   │  ├─ Updates subscription.nextBillingDate
   │  └─ Adds RENEWED event to subscription.events
   │
   └─ Response: { payment, subscription } data
   │
   ▼
2. PAYMENT STORED IN DATABASE
   │
   ├─ Payment collection
   │  {
   │    userId, subscriptionId, amount, currency,
   │    paymentDate, dueDate, status, paymentMethod,
   │    serviceName, billingCycle, category, notes
   │  }
   │
   └─ Indexes for fast retrieval
   │
   ▼
3. BILLING HISTORY VIEW REQUEST
   │
   ├─ User navigates to Billing History tab
   │
   ├─ Frontend sends GET request:
   │  GET /api/payments?limit=200
   │  Optional: &startDate=...&endDate=...
   │
   ├─ Backend:
   │  ├─ Authenticates user
   │  ├─ Builds query with filters
   │  ├─ Executes Payment.getPaymentHistory()
   │  ├─ Counts total for pagination
   │  └─ Returns payments array
   │
   └─ Response: { payments, pagination }
   │
   ▼
4. FRONTEND PROCESSING
   │
   ├─ Store payments in state
   │
   ├─ Apply client-side filters:
   │  ├─ Search term filtering
   │  └─ Sorting (date, amount, service)
   │
   ├─ Calculate summary statistics:
   │  ├─ totalPaid = sum of all amounts
   │  ├─ avgPayment = totalPaid / count
   │  └─ thisMonthTotal from paymentsByMonth
   │
   └─ Group payments by month for breakdown
   │
   ▼
5. UI RENDERING
   │
   ├─ Summary Cards (3 cards)
   ├─ Search & Filters
   ├─ Payment History Table (70%)
   └─ Monthly Breakdown (30%)
```

### Payment Creation Sequence

```
User                    Frontend                 API                    Database
 │                         │                      │                        │
 │  Click "Mark as Paid"   │                      │                        │
 │ ─────────────────────▶  │                      │                        │
 │                         │                      │                        │
 │                         │  POST /mark-paid     │                        │
 │                         │ ─────────────────▶   │                        │
 │                         │                      │                        │
 │                         │                      │  Find subscription    │
 │                         │                      │ ─────────────────────▶ │
 │                         │                      │                        │
 │                         │                      │  Create Payment        │
 │                         │                      │ ─────────────────────▶ │
 │                         │                      │                        │
 │                         │                      │  Update subscription   │
 │                         │                      │ ─────────────────────▶ │
 │                         │                      │                        │
 │                         │   { success: true }  │                        │
 │                         │ ◀─────────────────   │                        │
 │                         │                      │                        │
 │                         │  fetchSubscriptions()│                        │
 │                         │ ─────────────────▶   │                        │
 │                         │                      │                        │
 │   Toast: "Payment       │                      │                        │
 │   recorded: $15.99"     │                      │                        │
 │ ◀─────────────────────  │                      │                        │
```

---

## FRONTEND COMPONENT

### BillingHistoryView Component

**Location:** `app/dashboard/page.js` (lines 1947-2320)

### State Management

```javascript
const BillingHistoryView = () => {
  // Payment data
  const [paymentHistory, setPaymentHistory] = useState([])
  
  // Loading state
  const [isLoading, setIsLoading] = useState(true)
  
  // Filters
  const [timeRange, setTimeRange] = useState('all') // 'all', '30', '90', '365'
  const [searchTerm, setSearchTerm] = useState('')
  
  // Sorting
  const [sortBy, setSortBy] = useState('date')      // 'date', 'amount', 'service'
  const [sortOrder, setSortOrder] = useState('desc') // 'asc', 'desc'
  
  // ... component implementation
}
```

### Data Fetching

```javascript
useEffect(() => {
  const fetchPaymentHistory = async () => {
    try {
      setIsLoading(true)
      
      let url = '/api/payments?limit=200'
      
      // Apply time range filter
      if (timeRange !== 'all') {
        const endDate = new Date()
        const startDate = new Date()
        startDate.setDate(startDate.getDate() - parseInt(timeRange))
        url += `&startDate=${startDate.toISOString()}&endDate=${endDate.toISOString()}`
      }

      const response = await fetch(url, { credentials: 'include' })
      const data = await response.json()

      if (data.success) {
        setPaymentHistory(data.payments || [])
      }
      
      setIsLoading(false)
    } catch (error) {
      console.error('Error fetching payment history:', error)
      setIsLoading(false)
    }
  }

  fetchPaymentHistory()
}, [timeRange]) // Re-fetch when time range changes
```

### Client-Side Processing

**Filtering and Sorting:**

```javascript
const filteredAndSortedPayments = useMemo(() => {
  let filtered = [...paymentHistory]

  // Apply search filter
  if (searchTerm) {
    filtered = filtered.filter(payment =>
      payment.serviceName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      payment.category?.toLowerCase().includes(searchTerm.toLowerCase())
    )
  }

  // Sort payments
  filtered.sort((a, b) => {
    let comparison = 0
    
    switch (sortBy) {
      case 'date':
        comparison = new Date(b.paymentDate) - new Date(a.paymentDate)
        break
      case 'amount':
        comparison = b.amount - a.amount
        break
      case 'service':
        comparison = a.serviceName.localeCompare(b.serviceName)
        break
      default:
        comparison = 0
    }

    return sortOrder === 'asc' ? -comparison : comparison
  })

  return filtered
}, [paymentHistory, searchTerm, sortBy, sortOrder])
```

**Group by Month:**

```javascript
const paymentsByMonth = useMemo(() => {
  const grouped = {}
  
  filteredAndSortedPayments.forEach(payment => {
    const date = new Date(payment.paymentDate)
    const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
    
    if (!grouped[monthKey]) {
      grouped[monthKey] = {
        payments: [],
        total: 0,
        count: 0
      }
    }
    
    grouped[monthKey].payments.push(payment)
    grouped[monthKey].total += payment.amount
    grouped[monthKey].count++
  })

  return grouped
}, [filteredAndSortedPayments])
```

**Calculate Totals:**

```javascript
const totalPaid = filteredAndSortedPayments.reduce((sum, p) => sum + p.amount, 0)

const avgPayment = filteredAndSortedPayments.length > 0 
  ? totalPaid / filteredAndSortedPayments.length 
  : 0

// This month's key
const currentMonthKey = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`
const thisMonthTotal = paymentsByMonth[currentMonthKey]?.total || 0
const thisMonthCount = paymentsByMonth[currentMonthKey]?.count || 0
```

---

## UI LAYOUT & DESIGN

### Navigation Access

**Location:** Left sidebar in dashboard

```
┌─────────────────────────────┐
│  💳 Billing History         │
│  Past payments              │
└─────────────────────────────┘
```

**Active State:** `bg-primary text-primary-foreground shadow-sm`  
**Inactive State:** `text-muted-foreground hover:text-foreground hover:bg-muted`

### Main Layout Structure

```
┌─────────────────────────────────────────────────────────────────────┐
│  BILLING HISTORY VIEW                                               │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  ┌─────────────────────────────────────┐  ┌──────────────────────┐ │
│  │ Billing History                     │  │ [Time Range ▼]       │ │
│  │ View all your past subscription...  │  │                      │ │
│  └─────────────────────────────────────┘  └──────────────────────┘ │
│                                                                     │
│  ┌─────────────────┐ ┌─────────────────┐ ┌─────────────────┐       │
│  │ 💵 Total Paid   │ │ 📊 Avg Payment  │ │ 💳 This Month   │       │
│  │ $1,543.87       │ │ $12.09          │ │ $45.99          │       │
│  │ 128 payments    │ │ per transaction │ │ 4 payments      │       │
│  └─────────────────┘ └─────────────────┘ └─────────────────┘       │
│                                                                     │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │ 🔍 Search by service or category...                          │   │
│  └─────────────────────────────────────────────────────────────┘   │
│                                                                     │
│  ┌──────────────────────────────────┐ ┌────────────────────────┐   │
│  │ PAYMENT HISTORY TABLE (70%)      │ │ MONTHLY BREAKDOWN (30%)│   │
│  │                                  │ │                        │   │
│  │ Service | Category | Amount |... │ │ January 2026           │   │
│  │ ─────────────────────────────── │ │ $45.99    4 payments   │   │
│  │ Netflix | Streaming| $15.99 |... │ │ ████████████████       │   │
│  │ Spotify | Music    | $9.99  |... │ │                        │   │
│  │ ...                              │ │ December 2025          │   │
│  │                                  │ │ $128.45   12 payments  │   │
│  └──────────────────────────────────┘ │ ██████████████████████ │   │
│                                       │                        │   │
│                                       │ November 2025          │   │
│                                       │ $115.67   11 payments  │   │
│                                       │ ████████████████████   │   │
│                                       └────────────────────────┘   │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

### Summary Cards (3 Cards)

#### Card 1: Total Paid

```jsx
<motion.div
  initial={{ opacity: 0, y: 20 }}
  animate={{ opacity: 1, y: 0 }}
  className="bg-gradient-to-br from-blue-500/10 to-blue-600/5 
             border border-blue-500/20 rounded-xl p-6"
>
  <div className="flex items-center justify-between mb-2">
    <DollarSign className="text-blue-500" size={24} />
  </div>
  <h3 className="text-sm text-muted-foreground mb-1">Total Paid</h3>
  <p className="text-2xl font-bold text-blue-500">${totalPaid.toFixed(2)}</p>
  <p className="text-xs text-muted-foreground mt-2">
    {filteredAndSortedPayments.length} payment{filteredAndSortedPayments.length !== 1 ? 's' : ''}
  </p>
</motion.div>
```

| Property | Value |
|----------|-------|
| Background | Gradient: `blue-500/10` → `blue-600/5` |
| Border | `border-blue-500/20` |
| Icon | DollarSign (24px, blue-500) |
| Title | "Total Paid" |
| Value | Sum of all filtered payments |
| Subtitle | Payment count |

#### Card 2: Average Payment

```jsx
<motion.div
  initial={{ opacity: 0, y: 20 }}
  animate={{ opacity: 1, y: 0 }}
  transition={{ delay: 0.1 }}
  className="bg-gradient-to-br from-green-500/10 to-green-600/5 
             border border-green-500/20 rounded-xl p-6"
>
  <div className="flex items-center justify-between mb-2">
    <BarChart3 className="text-green-500" size={24} />
  </div>
  <h3 className="text-sm text-muted-foreground mb-1">Average Payment</h3>
  <p className="text-2xl font-bold text-green-500">${avgPayment.toFixed(2)}</p>
  <p className="text-xs text-muted-foreground mt-2">per transaction</p>
</motion.div>
```

| Property | Value |
|----------|-------|
| Background | Gradient: `green-500/10` → `green-600/5` |
| Border | `border-green-500/20` |
| Icon | BarChart3 (24px, green-500) |
| Animation Delay | 100ms |

#### Card 3: This Month

```jsx
<motion.div
  initial={{ opacity: 0, y: 20 }}
  animate={{ opacity: 1, y: 0 }}
  transition={{ delay: 0.2 }}
  className="bg-gradient-to-br from-purple-500/10 to-purple-600/5 
             border border-purple-500/20 rounded-xl p-6"
>
  <div className="flex items-center justify-between mb-2">
    <CreditCard className="text-purple-500" size={24} />
  </div>
  <h3 className="text-sm text-muted-foreground mb-1">This Month</h3>
  <p className="text-2xl font-bold text-purple-500">
    ${thisMonthTotal.toFixed(2)}
  </p>
  <p className="text-xs text-muted-foreground mt-2">
    {thisMonthCount} payment{thisMonthCount !== 1 ? 's' : ''}
  </p>
</motion.div>
```

| Property | Value |
|----------|-------|
| Background | Gradient: `purple-500/10` → `purple-600/5` |
| Border | `border-purple-500/20` |
| Icon | CreditCard (24px, purple-500) |
| Animation Delay | 200ms |

### Time Range Selector

```jsx
<select
  value={timeRange}
  onChange={(e) => setTimeRange(e.target.value)}
  className="px-4 py-2 bg-card border border-border rounded-lg 
             focus:ring-2 focus:ring-primary focus:border-transparent"
>
  <option value="all">All time</option>
  <option value="30">Last 30 days</option>
  <option value="90">Last 90 days</option>
  <option value="365">Last year</option>
</select>
```

**Behavior:** Triggers API refetch when changed

### Search Input

```jsx
<div className="flex-1 relative">
  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 
                     text-muted-foreground" size={18} />
  <input
    type="text"
    placeholder="Search by service or category..."
    value={searchTerm}
    onChange={(e) => setSearchTerm(e.target.value)}
    className="w-full pl-10 pr-4 py-2 bg-card border border-border rounded-lg 
               focus:ring-2 focus:ring-primary focus:border-transparent"
  />
</div>
```

**Behavior:** Client-side filtering, searches `serviceName` and `category`

### Payment History Table

#### Table Structure

```
┌────────────────┬───────────┬──────────┬──────────────┬──────────────┐
│ Service ↕      │ Category  │ Amount ↕ │ Payment Date │ Billing Cycle│
│                │           │          │ ↕            │              │
├────────────────┼───────────┼──────────┼──────────────┼──────────────┤
│ Netflix        │ Streaming │ $15.99   │ Jan 15, 2026 │ monthly      │
│                │           │ USD      │ 10:30 AM     │              │
├────────────────┼───────────┼──────────┼──────────────┼──────────────┤
│ Spotify        │ Music     │ $9.99    │ Jan 15, 2026 │ monthly      │
│                │           │ USD      │ 9:15 AM      │              │
└────────────────┴───────────┴──────────┴──────────────┴──────────────┘
```

#### Table Columns

| Column | Sortable | Width | Content |
|--------|----------|-------|---------|
| **Service** | ✅ Yes | Flexible | Service name + optional notes |
| **Category** | ❌ No | Auto | Category name (capitalized) |
| **Amount** | ✅ Yes | Auto | Amount + currency |
| **Payment Date** | ✅ Yes | Auto | Date + time |
| **Billing Cycle** | ❌ No | Auto | Cycle type (capitalized) |

#### Sortable Header Implementation

```jsx
<th 
  className="px-6 py-4 text-left text-sm font-semibold text-foreground 
             cursor-pointer hover:bg-muted transition-colors"
  onClick={() => handleSort('date')}
>
  <div className="flex items-center gap-2">
    Payment Date
    {sortBy === 'date' && (
      sortOrder === 'asc' ? <ArrowUp size={14} /> : <ArrowDown size={14} />
    )}
  </div>
</th>
```

#### Sort Handler

```javascript
const handleSort = (field) => {
  if (sortBy === field) {
    setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')
  } else {
    setSortBy(field)
    setSortOrder('desc')
  }
}
```

#### Table Row

```jsx
<motion.tr
  key={payment._id || index}
  initial={{ opacity: 0, y: 20 }}
  animate={{ opacity: 1, y: 0 }}
  transition={{ delay: index * 0.02 }}
  className="hover:bg-muted/50 transition-colors"
>
  <td className="px-6 py-4">
    <div className="font-medium">{payment.serviceName}</div>
    {payment.notes && (
      <div className="text-xs text-muted-foreground mt-1">{payment.notes}</div>
    )}
  </td>
  <td className="px-6 py-4">
    <span className="text-sm capitalize">{payment.category || 'Other'}</span>
  </td>
  <td className="px-6 py-4">
    <div className="font-semibold">${payment.amount.toFixed(2)}</div>
    <div className="text-xs text-muted-foreground">{payment.currency}</div>
  </td>
  <td className="px-6 py-4">
    <div className="text-sm">{formatBillingDate(paymentDate, 'MMM d, yyyy')}</div>
    <div className="text-xs text-muted-foreground">
      {formatBillingDate(paymentDate, 'h:mm a')}
    </div>
  </td>
  <td className="px-6 py-4">
    <span className="text-sm capitalize">{payment.billingCycle}</span>
  </td>
</motion.tr>
```

### Empty State

```jsx
<div className="bg-card border border-border rounded-xl p-12 text-center">
  <CreditCard className="mx-auto mb-4 text-muted-foreground" size={48} />
  <h3 className="text-lg font-semibold mb-2">No Payment History</h3>
  <p className="text-muted-foreground">
    {searchTerm 
      ? 'No payments match your search criteria.' 
      : 'Start marking subscriptions as paid to see your payment history here.'}
  </p>
</div>
```

### Monthly Breakdown Panel

```jsx
<motion.div
  initial={{ opacity: 0, y: 20 }}
  animate={{ opacity: 1, y: 0 }}
  transition={{ delay: 0.3 }}
  className="bg-card border border-border rounded-xl p-6"
>
  <h3 className="text-lg font-semibold mb-4">Monthly Breakdown</h3>
  <div className="space-y-4">
    {Object.entries(paymentsByMonth)
      .sort(([a], [b]) => b.localeCompare(a))  // Sort by date descending
      .map(([monthKey, data]) => {
        const [year, month] = monthKey.split('-')
        const date = new Date(parseInt(year), parseInt(month) - 1)
        const monthName = date.toLocaleString('default', { 
          month: 'long', 
          year: 'numeric' 
        })

        return (
          <div key={monthKey} className="border-b border-border pb-4 last:border-0">
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-medium">{monthName}</h4>
              <div className="text-right">
                <p className="font-bold text-lg">${data.total.toFixed(2)}</p>
                <p className="text-xs text-muted-foreground">
                  {data.count} payment{data.count !== 1 ? 's' : ''}
                </p>
              </div>
            </div>
            <div className="w-full bg-muted rounded-full h-2">
              <div
                className="h-2 rounded-full bg-primary transition-all duration-500"
                style={{
                  width: `${Math.min((data.total / totalPaid) * 100, 100)}%`
                }}
              />
            </div>
          </div>
        )
      })}
  </div>
</motion.div>
```

---

## FEATURES & FUNCTIONALITY

### 1. Time Range Filtering

**Options:**
| Option | Value | API Behavior |
|--------|-------|--------------|
| All time | `'all'` | No date filter |
| Last 30 days | `'30'` | `startDate = today - 30 days` |
| Last 90 days | `'90'` | `startDate = today - 90 days` |
| Last year | `'365'` | `startDate = today - 365 days` |

**Trigger:** Selecting a new option causes API refetch

### 2. Search Functionality

**Search Fields:**
- `serviceName` (e.g., "Netflix", "Spotify")
- `category` (e.g., "Streaming", "Music")

**Behavior:** Client-side filtering, case-insensitive

### 3. Column Sorting

**Sortable Columns:**

| Column | Sort Type | Default Order |
|--------|-----------|---------------|
| Service | Alphabetical | A-Z |
| Amount | Numerical | High to Low |
| Payment Date | Chronological | Newest First |

**Toggle Behavior:** Click same column to reverse order

### 4. Summary Statistics

**Calculations:**

```javascript
// Total amount paid
totalPaid = sum(payments.amount)

// Average payment
avgPayment = totalPaid / payments.length

// This month's spending
thisMonth = sum(payments in current month)
```

### 5. Monthly Breakdown

**Grouping Logic:**
- Group payments by `YYYY-MM` key
- Calculate total and count per month
- Sort by date descending (newest first)
- Progress bar shows proportion of total

### 6. Loading State

```jsx
if (isLoading) {
  return (
    <div className="mb-8">
      <div className="text-center py-12">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent 
                        rounded-full animate-spin mx-auto mb-4"></div>
        <p>Loading billing history...</p>
      </div>
    </div>
  )
}
```

---

## CODE IMPLEMENTATION

### Complete BillingHistoryView Component

```jsx
const BillingHistoryView = () => {
  const [paymentHistory, setPaymentHistory] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [timeRange, setTimeRange] = useState('all')
  const [searchTerm, setSearchTerm] = useState('')
  const [sortBy, setSortBy] = useState('date')
  const [sortOrder, setSortOrder] = useState('desc')

  // Fetch payment history when time range changes
  useEffect(() => {
    const fetchPaymentHistory = async () => {
      try {
        setIsLoading(true)
        
        let url = '/api/payments?limit=200'
        
        if (timeRange !== 'all') {
          const endDate = new Date()
          const startDate = new Date()
          startDate.setDate(startDate.getDate() - parseInt(timeRange))
          url += `&startDate=${startDate.toISOString()}&endDate=${endDate.toISOString()}`
        }

        const response = await fetch(url, { credentials: 'include' })
        const data = await response.json()

        if (data.success) {
          setPaymentHistory(data.payments || [])
        }
        
        setIsLoading(false)
      } catch (error) {
        console.error('Error fetching payment history:', error)
        setIsLoading(false)
      }
    }

    fetchPaymentHistory()
  }, [timeRange])

  // Filter and sort (memoized)
  const filteredAndSortedPayments = useMemo(() => {
    let filtered = [...paymentHistory]

    if (searchTerm) {
      filtered = filtered.filter(payment =>
        payment.serviceName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        payment.category?.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }

    filtered.sort((a, b) => {
      let comparison = 0
      
      switch (sortBy) {
        case 'date':
          comparison = new Date(b.paymentDate) - new Date(a.paymentDate)
          break
        case 'amount':
          comparison = b.amount - a.amount
          break
        case 'service':
          comparison = a.serviceName.localeCompare(b.serviceName)
          break
      }

      return sortOrder === 'asc' ? -comparison : comparison
    })

    return filtered
  }, [paymentHistory, searchTerm, sortBy, sortOrder])

  // Group by month (memoized)
  const paymentsByMonth = useMemo(() => {
    const grouped = {}
    
    filteredAndSortedPayments.forEach(payment => {
      const date = new Date(payment.paymentDate)
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
      
      if (!grouped[monthKey]) {
        grouped[monthKey] = { payments: [], total: 0, count: 0 }
      }
      
      grouped[monthKey].payments.push(payment)
      grouped[monthKey].total += payment.amount
      grouped[monthKey].count++
    })

    return grouped
  }, [filteredAndSortedPayments])

  // Calculate totals
  const totalPaid = filteredAndSortedPayments.reduce((sum, p) => sum + p.amount, 0)
  const avgPayment = filteredAndSortedPayments.length > 0 
    ? totalPaid / filteredAndSortedPayments.length 
    : 0

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')
    } else {
      setSortBy(field)
      setSortOrder('desc')
    }
  }

  // ... JSX rendering
}
```

### markAsPaid Function (Dashboard)

```javascript
const markAsPaid = useCallback(async (subscriptionId) => {
  const subscription = subscriptions.find(sub => 
    (sub._id || sub.id) === subscriptionId
  )
  
  if (!subscription) {
    showToast('Subscription not found', 'error')
    return
  }

  try {
    const response = await fetch(`/api/subscriptions/${subscriptionId}/mark-paid`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({
        paymentDate: new Date().toISOString(),
        paymentMethod: 'other',
        notes: ''
      })
    })
    
    const data = await response.json()
    
    if (data.success) {
      await fetchSubscriptions() // Refresh the subscription list
      showToast(
        `Payment recorded: ${formatCurrencyWithUSD(
          subscription.cost?.amount || subscription.cost || 0, 
          subscription.cost?.currency || subscription.currency || 'USD'
        )}`, 
        'success'
      )
    } else {
      showToast(data.message || 'Failed to record payment', 'error')
    }
  } catch (error) {
    console.error('Error recording payment:', error)
    showToast('Error recording payment', 'error')
  }
}, [subscriptions, showToast, formatCurrencyWithUSD, fetchSubscriptions])
```

---

## INTEGRATION WITH OTHER FEATURES

### 1. Mark as Paid (Subscription List)

**Trigger Location:** Subscription List View, each row action button

```jsx
<button
  onClick={() => markAsPaid(subscription._id || subscription.id)}
  className="p-2 hover:bg-muted rounded-lg text-green-500 
             hover:text-green-600 transition-colors"
  title="Mark as paid"
>
  <CheckCircle size={18} />
</button>
```

**Effect on Billing History:**
1. Creates new Payment record
2. Updates subscription's `nextBillingDate`
3. New payment appears in Billing History

### 2. Archived Subscription Modal

**Integration:** When viewing archived subscription details, payment history is fetched:

```javascript
const fetchPaymentHistory = async () => {
  const response = await fetch(`/api/payments?subscriptionId=${subscription._id}`)
  const data = await response.json()
  
  if (data.success) {
    setPaymentHistory(data.payments || [])
    // Calculate total spent from completed payments
    const completed = data.payments.filter(p => p.status === 'completed')
    const total = completed.reduce((sum, p) => sum + p.amount, 0)
    setTotalSpent(total)
  }
}
```

### 3. Analytics View

**Shared Data:** Analytics view uses same Payment model for:
- Payment analytics aggregation
- Category spending breakdown
- On-time payment percentage

### 4. Dashboard Stats

**Calendar View:** Payments influence `nextBillingDate` display on calendar

---

## SUMMARY

### Key Points

1. **Database**: Payment model stores denormalized data for efficient queries
2. **API**: Three endpoints - GET payments, GET analytics, POST mark-paid
3. **Data Flow**: Mark as Paid → Create Payment → Update Subscription → Refresh UI
4. **Frontend**: Client-side filtering, sorting, and grouping with memoization
5. **UI**: Summary cards + searchable table + monthly breakdown

### Component Relationships

```
Dashboard
├── markAsPaid function
│   └── POST /api/subscriptions/{id}/mark-paid
│       └── Creates Payment record
│
├── BillingHistoryView
│   └── GET /api/payments
│       └── Payment.getPaymentHistory()
│
├── AnalyticsView
│   └── GET /api/payments/analytics
│       └── Payment.getPaymentAnalytics()
│
└── ArchivedSubscriptionModal
    └── GET /api/payments?subscriptionId=...
        └── Payment history for specific subscription
```

### Performance Optimizations

- **Database Indexes** on `userId`, `paymentDate`, `subscriptionId`
- **useMemo** for expensive calculations (filtering, sorting, grouping)
- **Pagination** support in API (limit/skip)
- **Denormalized Data** avoids joins for common queries

---

**Last Updated:** January 29, 2026  
**Maintained By:** Development Team  
**Version:** 1.0.0
