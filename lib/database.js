import mongoose from 'mongoose'
import connectDB from './mongodb.js'
import User from './models/User.js'
import Category from './models/Category.js'
import Subscription from './models/Subscription.js'
import Budget from './models/Budget.js'
import Analytics from './models/Analytics.js'

/**
 * Initialize the database with all necessary collections and initial data
 */
export async function initializeDatabase() {
  try {
    console.log('🚀 Starting database initialization...')
    
    // Connect to MongoDB
    await connectDB()
    console.log('✅ Connected to MongoDB')
    
    // Initialize system categories
    await Category.initializeSystemCategories()
    console.log('✅ System categories initialized')
    
    // Create indexes for all models
    await createIndexes()
    console.log('✅ Database indexes created')
    
    // Verify collections exist
    await verifyCollections()
    console.log('✅ All collections verified')
    
    console.log('🎉 Database initialization completed successfully!')
    
    return {
      success: true,
      message: 'Database initialized successfully',
      collections: [
        'users',
        'categories', 
        'subscriptions',
        'budgets',
        'analytics'
      ]
    }
    
  } catch (error) {
    console.error('❌ Database initialization failed:', error)
    throw error
  }
}

/**
 * Create all necessary indexes for optimal performance
 */
async function createIndexes() {
  try {
    // Create indexes with error handling for existing indexes
    const models = [
      { model: User, name: 'User' },
      { model: Category, name: 'Category' },
      { model: Subscription, name: 'Subscription' },
      { model: Budget, name: 'Budget' },
      { model: Analytics, name: 'Analytics' }
    ]
    
    for (const { model, name } of models) {
      try {
        await model.createIndexes()
        console.log(`✅ ${name} indexes created`)
      } catch (error) {
        if (error.code === 86) {
          console.log(`⚠️ ${name} indexes already exist`)
        } else {
          console.error(`❌ Error creating ${name} indexes:`, error)
          throw error
        }
      }
    }
    
    console.log('📊 Database index creation completed')
  } catch (error) {
    console.error('❌ Error creating indexes:', error)
    // Don't throw error for index conflicts, just log
    if (error.code !== 86) {
      throw error
    }
  }
}

/**
 * Verify that all collections exist and are accessible
 */
async function verifyCollections() {
  const collections = [
    { model: User, name: 'users' },
    { model: Category, name: 'categories' },
    { model: Subscription, name: 'subscriptions' },
    { model: Budget, name: 'budgets' },
    { model: Analytics, name: 'analytics' }
  ]
  
  for (const { model, name } of collections) {
    try {
      await model.countDocuments({})
      console.log(`✅ ${name} collection verified`)
    } catch (error) {
      console.error(`❌ Error verifying ${name} collection:`, error)
      throw error
    }
  }
}

/**
 * Seed the database with sample data (for development/testing)
 */
export async function seedDatabase() {
  try {
    console.log('🌱 Starting database seeding...')
    
    // Check if data already exists
    const userCount = await User.countDocuments({})
    if (userCount > 0) {
      console.log('📚 Database already contains data, skipping seed')
      return
    }
    
    // Create a test user
    const testUser = new User({
      firstName: 'Test',
      lastName: 'User',
      email: 'test@subscriptionmanager.com',
      password: 'testpassword123',
      agreedToTerms: true,
      agreedToTermsAt: new Date(),
      isEmailVerified: true,
      providers: [{
        provider: 'local',
        providerId: 'test@subscriptionmanager.com',
        email: 'test@subscriptionmanager.com'
      }]
    })
    
    await testUser.save()
    console.log('✅ Test user created')
    
    // Get system categories
    const categories = await Category.find({ isSystem: true }).limit(5)
    
    // Create sample subscriptions
    const sampleSubscriptions = [
      {
        userId: testUser._id,
        serviceName: 'Netflix',
        category: categories[0]._id, // Entertainment
        cost: { amount: 15.99, currency: 'USD' },
        billingCycle: 'monthly',
        startDate: new Date('2024-01-01'),
        nextBillingDate: new Date('2025-10-01'),
        status: 'active',
        tags: ['entertainment', 'streaming']
      },
      {
        userId: testUser._id,
        serviceName: 'Spotify Premium',
        category: categories[0]._id, // Entertainment
        cost: { amount: 9.99, currency: 'USD' },
        billingCycle: 'monthly',
        startDate: new Date('2024-02-01'),
        nextBillingDate: new Date('2025-10-01'),
        status: 'active',
        tags: ['music', 'streaming']
      },
      {
        userId: testUser._id,
        serviceName: 'Adobe Creative Cloud',
        category: categories[1]._id, // Productivity
        cost: { amount: 52.99, currency: 'USD' },
        billingCycle: 'monthly',
        startDate: new Date('2024-03-01'),
        nextBillingDate: new Date('2025-10-15'),
        status: 'active',
        tags: ['design', 'productivity']
      }
    ]
    
    await Subscription.insertMany(sampleSubscriptions)
    console.log('✅ Sample subscriptions created')
    
    // Create a sample budget
    const sampleBudget = new Budget({
      userId: testUser._id,
      name: 'Monthly Entertainment Budget',
      description: 'Budget for streaming and entertainment subscriptions',
      amount: 50,
      currency: 'USD',
      period: 'monthly',
      startDate: new Date('2025-09-01'),
      endDate: new Date('2025-09-30'),
      categories: [categories[0]._id],
      defaultAlertAt: 80,
      isActive: true
    })
    
    await sampleBudget.save()
    console.log('✅ Sample budget created')
    
    // Generate analytics for the test user
    await Analytics.generateForPeriod(testUser._id, 'monthly', new Date())
    console.log('✅ Sample analytics generated')
    
    console.log('🎉 Database seeding completed successfully!')
    
  } catch (error) {
    console.error('❌ Database seeding failed:', error)
    throw error
  }
}

/**
 * Drop all collections (use with caution!)
 */
export async function dropDatabase() {
  try {
    console.log('🗑️ Dropping all collections...')
    
    await connectDB()
    
    const collections = [
      'users',
      'categories',
      'subscriptions', 
      'budgets',
      'analytics'
    ]
    
    for (const collectionName of collections) {
      try {
        await mongoose.connection.db.collection(collectionName).drop()
        console.log(`✅ Dropped ${collectionName} collection`)
      } catch (error) {
        if (error.code === 26) {
          console.log(`⚠️ ${collectionName} collection doesn't exist`)
        } else {
          throw error
        }
      }
    }
    
    console.log('🎉 All collections dropped successfully!')
    
  } catch (error) {
    console.error('❌ Error dropping collections:', error)
    throw error
  }
}

/**
 * Health check for database connection and collections
 */
export async function healthCheck() {
  try {
    const conn = await connectDB()
    
    const collections = await conn.connection.db.listCollections().toArray()
    const collectionNames = collections.map(c => c.name)
    
    const expectedCollections = [
      'users',
      'categories',
      'subscriptions',
      'budgets',
      'analytics'
    ]
    
    const missingCollections = expectedCollections.filter(
      name => !collectionNames.includes(name)
    )
    
    const categoryCount = await Category.countDocuments({ isSystem: true })
    
    return {
      connected: true,
      database: conn.connection.db.databaseName,
      collections: collectionNames,
      missingCollections,
      systemCategoriesCount: categoryCount,
      status: missingCollections.length === 0 ? 'healthy' : 'needs_initialization'
    }
    
  } catch (error) {
    return {
      connected: false,
      error: error.message,
      status: 'unhealthy'
    }
  }
}

// Export all models for easy access
export {
  User,
  Category,
  Subscription,
  Budget,
  Analytics
}
