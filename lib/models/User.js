import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'

const userSchema = new mongoose.Schema({
  // Basic Information
  firstName: {
    type: String,
    required: [true, 'First name is required'],
    trim: true,
    minlength: [2, 'First name must be at least 2 characters'],
    maxlength: [50, 'First name cannot exceed 50 characters']
  },
  
  lastName: {
    type: String,
    required: [true, 'Last name is required'],
    trim: true,
    minlength: [2, 'Last name must be at least 2 characters'],
    maxlength: [50, 'Last name cannot exceed 50 characters']
  },
  
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [
      /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
      'Please provide a valid email address'
    ]
  },
  
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [8, 'Password must be at least 8 characters'],
    select: false // Don't include password in queries by default
  },
  
  // Account Status & Verification
  isEmailVerified: {
    type: Boolean,
    default: false
  },
  
  emailVerificationToken: {
    type: String,
    select: false
  },
  
  emailVerificationExpires: {
    type: Date,
    select: false
  },
  
  isActive: {
    type: Boolean,
    default: true
  },
  
  // Authentication & Security
  role: {
    type: String,
    enum: ['user', 'admin', 'premium'],
    default: 'user'
  },
  
  passwordResetToken: {
    type: String,
    select: false
  },
  
  passwordResetExpires: {
    type: Date,
    select: false
  },
  
  passwordChangedAt: {
    type: Date,
    select: false
  },
  
  loginAttempts: {
    type: Number,
    default: 0,
    select: false
  },
  
  lockUntil: {
    type: Date,
    select: false
  },
  
  // OAuth Integration
  providers: [{
    provider: {
      type: String,
      enum: ['google', 'github', 'local'],
      required: true
    },
    providerId: {
      type: String,
      required: true
    },
    email: String,
    displayName: String
  }],
  
  // Profile Information
  avatar: {
    type: String,
    default: null
  },
  
  timezone: {
    type: String,
    default: 'UTC'
  },
  
  currency: {
    type: String,
    default: 'USD',
    enum: ['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'JPY', 'INR']
  },
  
  // Subscription Management Preferences
  preferences: {
    theme: {
      type: String,
      enum: ['light', 'dark', 'system'],
      default: 'dark'
    },
    
    notifications: {
      email: {
        type: Boolean,
        default: true
      },
      push: {
        type: Boolean,
        default: false
      },
      sms: {
        type: Boolean,
        default: false
      },
      reminderDays: {
        type: Number,
        default: 3,
        min: 1,
        max: 30
      }
    },
    
    dashboard: {
      defaultView: {
        type: String,
        enum: ['grid', 'list'],
        default: 'grid'
      },
      showUpcoming: {
        type: Boolean,
        default: true
      },
      showAnalytics: {
        type: Boolean,
        default: true
      }
    }
  },
  
  // Subscription Plan & Billing
  subscription: {
    plan: {
      type: String,
      enum: ['free', 'basic', 'premium', 'enterprise'],
      default: 'free'
    },
    
    status: {
      type: String,
      enum: ['active', 'inactive', 'cancelled', 'past_due'],
      default: 'active'
    },
    
    stripeCustomerId: String,
    stripeSubscriptionId: String,
    
    currentPeriodStart: Date,
    currentPeriodEnd: Date,
    
    limits: {
      maxSubscriptions: {
        type: Number,
        default: 10 // Free tier limit
      },
      maxCategories: {
        type: Number,
        default: 5
      },
      maxBudgets: {
        type: Number,
        default: 3
      }
    }
  },
  
  // Activity Tracking
  lastLogin: {
    type: Date,
    default: Date.now
  },
  
  lastActiveAt: {
    type: Date,
    default: Date.now
  },
  
  loginHistory: [{
    timestamp: {
      type: Date,
      default: Date.now
    },
    ipAddress: String,
    userAgent: String,
    location: String
  }],
  
  // Terms & Privacy
  agreedToTerms: {
    type: Boolean,
    required: true,
    default: false
  },
  
  agreedToTermsAt: {
    type: Date,
    required: function() {
      return this.agreedToTerms
    }
  },
  
  privacyPolicyVersion: {
    type: String,
    default: '1.0'
  }
  
}, {
  timestamps: true, // Adds createdAt and updatedAt
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
})

// Indexes for performance
userSchema.index({ email: 1 })
userSchema.index({ 'providers.provider': 1, 'providers.providerId': 1 })
userSchema.index({ passwordResetToken: 1 })
userSchema.index({ emailVerificationToken: 1 })
userSchema.index({ lastActiveAt: -1 })

// Virtual for full name
userSchema.virtual('fullName').get(function() {
  return `${this.firstName} ${this.lastName}`
})

// Virtual for account lock status
userSchema.virtual('isLocked').get(function() {
  return !!(this.lockUntil && this.lockUntil > Date.now())
})

// Pre-save middleware to hash password
userSchema.pre('save', async function(next) {
  // Only run if password is modified
  if (!this.isModified('password')) return next()
  
  // Hash password with cost from env or default 12
  const saltRounds = parseInt(process.env.BCRYPT_ROUNDS) || 12
  this.password = await bcrypt.hash(this.password, saltRounds)
  
  // Set passwordChangedAt
  if (!this.isNew) {
    this.passwordChangedAt = Date.now() - 1000 // Subtract 1s to ensure JWT is created after password change
  }
  
  next()
})

// Instance method to check password
userSchema.methods.correctPassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password)
}

// Instance method to check if password changed after JWT was issued
userSchema.methods.changedPasswordAfter = function(JWTTimestamp) {
  if (this.passwordChangedAt) {
    const changedTimestamp = parseInt(this.passwordChangedAt.getTime() / 1000, 10)
    return JWTTimestamp < changedTimestamp
  }
  return false
}

// Instance method to increment login attempts
userSchema.methods.incLoginAttempts = function() {
  // If we have a previous lock that has expired, restart at 1
  if (this.lockUntil && this.lockUntil < Date.now()) {
    return this.updateOne({
      $unset: { lockUntil: 1 },
      $set: { loginAttempts: 1 }
    })
  }
  
  const updates = { $inc: { loginAttempts: 1 } }
  
  // Lock account after 5 failed attempts for 2 hours
  if (this.loginAttempts + 1 >= 5 && !this.isLocked) {
    updates.$set = { lockUntil: Date.now() + 2 * 60 * 60 * 1000 } // 2 hours
  }
  
  return this.updateOne(updates)
}

// Instance method to reset login attempts
userSchema.methods.resetLoginAttempts = function() {
  return this.updateOne({
    $unset: { loginAttempts: 1, lockUntil: 1 }
  })
}

// Export the model
export default mongoose.models.User || mongoose.model('User', userSchema)
