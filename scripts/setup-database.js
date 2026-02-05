import dotenv from 'dotenv'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

// Load environment variables
const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)
const projectRoot = join(__dirname, '..')

// Load .env.local file
dotenv.config({ path: join(projectRoot, '.env.local') })

import { initializeDatabase, seedDatabase, healthCheck } from '../lib/database.js'

async function setupDatabase() {
  try {
    console.log('🔧 Setting up Subscription Manager database...\n')
    
    // First, check health
    console.log('🏥 Running health check...')
    const health = await healthCheck()
    console.log('Health status:', health.status)
    console.log('Database:', health.database || 'Not connected')
    
    if (!health.connected) {
      console.error('❌ Cannot connect to database. Please check your MONGODB_URI in .env.local')
      process.exit(1)
    }
    
    // Initialize database if needed
    if (health.status === 'needs_initialization') {
      console.log('\n📦 Initializing database...')
      await initializeDatabase()
    } else {
      console.log('\n✅ Database already initialized')
    }
    
    // Ask if user wants to seed with sample data
    const args = process.argv.slice(2)
    if (args.includes('--seed')) {
      console.log('\n🌱 Seeding database with sample data...')
      await seedDatabase()
    } else {
      console.log('\n💡 To seed with sample data, run: npm run db:setup -- --seed')
    }
    
    // Final health check
    console.log('\n🏥 Final health check...')
    const finalHealth = await healthCheck()
    console.log('✅ Database setup complete!')
    console.log('📊 Collections:', finalHealth.collections.join(', '))
    console.log('🏷️ System categories:', finalHealth.systemCategoriesCount)
    
  } catch (error) {
    console.error('❌ Database setup failed:', error)
    process.exit(1)
  }
}

// Run the setup
setupDatabase()
