import mongoose from 'mongoose'

const categorySchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Category name is required'],
    trim: true,
    maxlength: [50, 'Category name cannot exceed 50 characters']
  },
  
  icon: {
    type: String,
    default: 'folder'
  },
  
  color: {
    type: String,
    default: '#6366f1',
    match: [/^#[0-9A-F]{6}$/i, 'Please provide a valid hex color']
  },
  
  description: {
    type: String,
    maxlength: [200, 'Description cannot exceed 200 characters']
  },
  
  // User-specific categories
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null // null for system categories
  },
  
  isSystem: {
    type: Boolean,
    default: false
  },
  
  // Usage stats
  subscriptionCount: {
    type: Number,
    default: 0
  },
  
  isActive: {
    type: Boolean,
    default: true
  }
  
}, {
  timestamps: true
})

// Indexes
categorySchema.index({ userId: 1, isActive: 1 })
categorySchema.index({ isSystem: 1, isActive: 1 })
categorySchema.index({ name: 1, userId: 1 }, { unique: true })

// Static method to get default system categories
categorySchema.statics.getSystemCategories = function() {
  return [
    { 
      name: 'Entertainment', 
      icon: 'tv', 
      color: '#ef4444', 
      isSystem: true,
      description: 'Streaming services, games, and entertainment platforms'
    },
    { 
      name: 'Productivity', 
      icon: 'briefcase', 
      color: '#3b82f6', 
      isSystem: true,
      description: 'Business tools, project management, and productivity apps'
    },
    { 
      name: 'Cloud Storage', 
      icon: 'cloud', 
      color: '#10b981', 
      isSystem: true,
      description: 'File storage and backup services'
    },
    { 
      name: 'Software', 
      icon: 'code', 
      color: '#8b5cf6', 
      isSystem: true,
      description: 'Development tools and software licenses'
    },
    { 
      name: 'Health & Fitness', 
      icon: 'heart', 
      color: '#f59e0b', 
      isSystem: true,
      description: 'Health tracking and fitness applications'
    },
    { 
      name: 'Music', 
      icon: 'music', 
      color: '#ec4899', 
      isSystem: true,
      description: 'Music streaming and audio services'
    },
    { 
      name: 'Gaming', 
      icon: 'gamepad-2', 
      color: '#14b8a6', 
      isSystem: true,
      description: 'Gaming platforms and services'
    },
    { 
      name: 'News & Media', 
      icon: 'newspaper', 
      color: '#6366f1', 
      isSystem: true,
      description: 'News, magazines, and media subscriptions'
    },
    {
      name: 'Education',
      icon: 'book',
      color: '#f97316',
      isSystem: true,
      description: 'Online courses and educational platforms'
    },
    {
      name: 'Communication',
      icon: 'message-circle',
      color: '#06b6d4',
      isSystem: true,
      description: 'Chat, video calls, and communication tools'
    }
  ]
}

// Static method to initialize system categories
categorySchema.statics.initializeSystemCategories = async function() {
  try {
    const systemCategories = this.getSystemCategories()
    
    for (const category of systemCategories) {
      await this.findOneAndUpdate(
        { name: category.name, isSystem: true },
        category,
        { 
          upsert: true, 
          new: true,
          setDefaultsOnInsert: true
        }
      )
    }
    
    console.log('✅ System categories initialized')
  } catch (error) {
    console.error('❌ Error initializing system categories:', error)
  }
}

// Pre-save middleware to ensure system categories can't be modified
categorySchema.pre('save', function(next) {
  if (this.isSystem && this.isModified() && !this.isNew) {
    return next(new Error('System categories cannot be modified'))
  }
  next()
})

// Pre-remove middleware to prevent deletion of system categories
categorySchema.pre('remove', function(next) {
  if (this.isSystem) {
    return next(new Error('System categories cannot be deleted'))
  }
  next()
})

export default mongoose.models.Category || mongoose.model('Category', categorySchema)
