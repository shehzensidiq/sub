import mongoose from 'mongoose'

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
    enum: ['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'JPY', 'INR', 'CNY', 'CHF', 'SEK', 'NOK', 'DKK', 'PLN', 'BRL', 'RUB', 'KRW', 'SGD', 'HKD', 'MXN', 'ZAR']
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
    enum: ['credit_card', 'debit_card', 'paypal', 'bank_transfer', 'apple_pay', 'google_pay', 'cash', 'other'],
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

// Indexes for efficient queries
paymentSchema.index({ userId: 1, paymentDate: -1 })
paymentSchema.index({ subscriptionId: 1, paymentDate: -1 })
paymentSchema.index({ userId: 1, status: 1 })
paymentSchema.index({ paymentDate: -1 })

// Virtual for checking if payment was on time
paymentSchema.virtual('isOnTime').get(function() {
  return this.paymentDate <= this.dueDate
})

// Virtual for days late (negative if early)
paymentSchema.virtual('daysLate').get(function() {
  const diffTime = this.paymentDate - this.dueDate
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
  return diffDays
})

// Static method to get payment history for a user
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

// Static method to get payment analytics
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

// Static method to get payments by category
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

// Prevent model overwrite during hot reload
const Payment = mongoose.models.Payment || mongoose.model('Payment', paymentSchema)

export default Payment
