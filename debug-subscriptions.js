import mongoose from 'mongoose'
import Subscription from './lib/models/Subscription.js'
import connectDB from './lib/mongodb.js'

async function debugSubscriptions() {
  try {
    await connectDB()
    console.log('Connected to database')
    
    const subscriptions = await Subscription.find().populate('category')
    console.log('Found subscriptions:')
    console.log(JSON.stringify(subscriptions, null, 2))
    
    process.exit(0)
  } catch (error) {
    console.error('Error:', error)
    process.exit(1)
  }
}

debugSubscriptions()
