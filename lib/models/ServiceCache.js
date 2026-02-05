import mongoose from 'mongoose'

/**
 * ServiceCache Model
 * Caches enriched service data to avoid repeated API calls
 */

const serviceCacheSchema = new mongoose.Schema({
  // Normalized service name (lowercase, trimmed)
  normalizedName: {
    type: String,
    required: true,
    unique: true,
    index: true,
    lowercase: true,
    trim: true
  },
  
  // Display name
  displayName: {
    type: String,
    required: true,
    trim: true
  },
  
  // Logo/icon information
  logo: {
    url: {
      type: String,
      default: null
    },
    provider: {
      type: String,
      enum: ['simpleicons', 'clearbit', 'google', 'duckduckgo', 'custom', null],
      default: null
    },
    // SimpleIcons identifier if available
    iconName: {
      type: String,
      default: null
    }
  },
  
  // Category information
  category: {
    name: {
      type: String,
      required: true,
      default: 'Other'
    },
    confidence: {
      type: Number,
      default: 0,
      min: 0,
      max: 1
    },
    method: {
      type: String,
      enum: ['exact_match', 'fuzzy_match', 'keyword_detection', 'domain_analysis', 'ai_classification', 'user_defined', 'fallback'],
      default: 'fallback'
    }
  },
  
  // Brand color
  color: {
    type: String,
    default: '#6B7280',
    match: /^#[0-9A-Fa-f]{6}$/
  },
  
  // Associated website
  domain: {
    type: String,
    default: null
  },
  
  // Search keywords for better matching
  keywords: [{
    type: String,
    lowercase: true
  }],
  
  // Whether this is from the known services database
  isKnownService: {
    type: Boolean,
    default: false
  },
  
  // Source of the data
  source: {
    type: String,
    enum: ['database', 'api', 'user', 'ai'],
    default: 'api'
  },
  
  // Usage statistics
  usageCount: {
    type: Number,
    default: 0
  },
  
  // Last time this service was used/accessed
  lastUsed: {
    type: Date,
    default: Date.now
  },
  
  // Cache validity - when this should be refreshed
  expiresAt: {
    type: Date,
    default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days
  }
}, {
  timestamps: true
})

// Indexes for efficient querying
serviceCacheSchema.index({ normalizedName: 'text', keywords: 'text' })
serviceCacheSchema.index({ 'category.name': 1 })
serviceCacheSchema.index({ expiresAt: 1 })
serviceCacheSchema.index({ usageCount: -1 })

// Instance methods
serviceCacheSchema.methods.incrementUsage = async function() {
  this.usageCount += 1
  this.lastUsed = new Date()
  await this.save()
  return this
}

serviceCacheSchema.methods.isExpired = function() {
  return new Date() > this.expiresAt
}

serviceCacheSchema.methods.refresh = async function(newData) {
  Object.assign(this, newData)
  this.expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
  await this.save()
  return this
}

// Static methods
serviceCacheSchema.statics.findByName = async function(serviceName) {
  const normalized = serviceName.toLowerCase().trim()
  return this.findOne({ normalizedName: normalized })
}

serviceCacheSchema.statics.searchServices = async function(query, limit = 10) {
  const normalized = query.toLowerCase().trim()
  
  // Try exact match first
  const exact = await this.findOne({ normalizedName: normalized })
  if (exact) {
    await exact.incrementUsage()
    return [exact]
  }
  
  // Text search
  const results = await this.find(
    { $text: { $search: query } },
    { score: { $meta: 'textScore' } }
  )
    .sort({ score: { $meta: 'textScore' }, usageCount: -1 })
    .limit(limit)
  
  return results
}

serviceCacheSchema.statics.getOrCreate = async function(serviceName, serviceData = {}) {
  const normalized = serviceName.toLowerCase().trim()
  
  let service = await this.findOne({ normalizedName: normalized })
  
  if (service) {
    await service.incrementUsage()
    
    // Refresh if expired
    if (service.isExpired()) {
      await service.refresh(serviceData)
    }
    
    return { service, created: false }
  }
  
  // Create new cache entry
  service = new this({
    normalizedName: normalized,
    displayName: serviceData.displayName || serviceName,
    ...serviceData
  })
  
  await service.save()
  return { service, created: true }
}

serviceCacheSchema.statics.getPopularServices = async function(limit = 20) {
  return this.find({ isKnownService: true })
    .sort({ usageCount: -1 })
    .limit(limit)
}

serviceCacheSchema.statics.cleanExpired = async function() {
  const result = await this.deleteMany({
    expiresAt: { $lt: new Date() },
    isKnownService: false // Don't delete known services
  })
  return result.deletedCount
}

// Transform for JSON output
serviceCacheSchema.set('toJSON', {
  transform: (doc, ret) => {
    ret.id = ret._id.toString()
    delete ret._id
    delete ret.__v
    return ret
  }
})

export default mongoose.models.ServiceCache || mongoose.model('ServiceCache', serviceCacheSchema)
