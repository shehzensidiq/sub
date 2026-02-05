/**
 * Migration script to ensure all subscriptions have the required fields
 * - Backfills status: "active" where absent
 * - Backfills timezone: "Asia/Kolkata" where absent
 * - Ensures indexes exist
 * 
 * This script is idempotent and safe to re-run.
 */

import mongoose from 'mongoose'
import connectDB from '../lib/mongodb'
import Subscription from '../lib/models/Subscription'

async function migrateSubscriptions() {
  try {
    console.log('Connecting to database...')
    await connectDB()
    console.log('Connected to database')

    console.log('Starting subscription migration...')
    
    // Count before migration
    const countBefore = await Subscription.countDocuments()
    console.log(`Found ${countBefore} subscriptions to process`)
    
    // Backfill status field
    const statusResult = await Subscription.updateMany(
      { status: { $exists: false } },
      { $set: { status: 'active' } }
    )
    
    console.log(`Updated status for ${statusResult.modifiedCount} subscriptions`)
    
    // Backfill timezone field
    const timezoneResult = await Subscription.updateMany(
      { timezone: { $exists: false } },
      { $set: { timezone: 'Asia/Kolkata' } }
    )
    
    console.log(`Updated timezone for ${timezoneResult.modifiedCount} subscriptions`)
    
    // Initialize events array if needed
    const eventsResult = await Subscription.updateMany(
      { events: { $exists: false } },
      { $set: { events: [] } }
    )
    
    console.log(`Initialized events array for ${eventsResult.modifiedCount} subscriptions`)

    // Backfill events with CREATED event if empty
    const addCreatedEventResult = await Subscription.updateMany(
      { events: { $size: 0 } },
      [
        {
          $set: {
            events: [
              {
                type: 'CREATED',
                at: '$createdAt',
                meta: null
              }
            ]
          }
        }
      ]
    )
    
    console.log(`Added CREATED event for ${addCreatedEventResult.modifiedCount} subscriptions`)
    
    // Update status field from 'cancelled' to 'canceled' for consistency
    const statusNormalizeResult = await Subscription.updateMany(
      { status: 'cancelled' },
      { $set: { status: 'canceled' } }
    )
    
    console.log(`Normalized status from 'cancelled' to 'canceled' for ${statusNormalizeResult.modifiedCount} subscriptions`)
    
    // Migration complete
    console.log('Subscription migration completed successfully')
    
    // Verify indexes
    console.log('Verifying indexes...')
    
    // The indexes should be defined in the model schema
    // Mongoose will create them automatically, but we'll force it here to be sure
    await Subscription.syncIndexes()
    
    console.log('Index verification complete')
    
    return {
      success: true,
      countBefore,
      statusUpdated: statusResult.modifiedCount,
      timezoneUpdated: timezoneResult.modifiedCount,
      eventsInitialized: eventsResult.modifiedCount,
      createdEventsAdded: addCreatedEventResult.modifiedCount,
      statusNormalized: statusNormalizeResult.modifiedCount
    }
  } catch (error) {
    console.error('Error during subscription migration:', error)
    return { success: false, error: error.message }
  } finally {
    // Close database connection
    await mongoose.connection.close()
    console.log('Database connection closed')
  }
}

// Run the migration if this script is executed directly
if (require.main === module) {
  migrateSubscriptions()
    .then(result => {
      console.log('Migration result:', result)
      process.exit(0)
    })
    .catch(error => {
      console.error('Migration failed:', error)
      process.exit(1)
    })
}

export default migrateSubscriptions
