import connectDB from '@/lib/mongodb'
import Subscription from '@/lib/models/Subscription'
import { calculateNextBillingDate } from '@/lib/dateUtils'

// Use consistent billing date calculation from dateUtils
// This ensures the same logic is used everywhere in the application

// Monthly job: Update renewal dates for the next month (run on 1st of every month)
export async function updateRenewalDatesForNextMonth(userId = null) {
  await connectDB()

  const now = new Date()
  const currentMonth = now.getMonth()
  const currentYear = now.getFullYear()
  
  // Get start and end of next month
  const nextMonth = new Date(currentYear, currentMonth + 1, 1)
  const endOfNextMonth = new Date(currentYear, currentMonth + 2, 0)

  // Query for active subscriptions (if userId provided, filter by user)
  const query = { 
    status: 'active',
    billingCycle: { $ne: 'lifetime' } // Exclude lifetime subscriptions
  }
  
  if (userId) {
    query.userId = userId
  }

  const subscriptions = await Subscription.find(query)

  let updatedCount = 0

  for (const sub of subscriptions) {
    // Calculate next renewal date using the consistent function from dateUtils
    const nextRenewalDate = calculateNextBillingDate(sub.nextBillingDate, sub.billingCycle)
    
    if (nextRenewalDate) {
      // Check if the next renewal falls in the next month
      if (nextRenewalDate >= nextMonth && nextRenewalDate <= endOfNextMonth) {
        // Update the subscription's nextBillingDate
        await Subscription.findByIdAndUpdate(sub._id, {
          nextBillingDate: nextRenewalDate
        })
        
        updatedCount++
      }
    }
  }

  console.log(`Monthly renewal update completed:`)
  console.log(`- Updated ${updatedCount} subscription renewal dates`)

  return {
    updatedSubscriptions: updatedCount
  }
}

// Function to check if today is the 1st of the month and run the update
export async function checkAndRunMonthlyUpdate(userId = null) {
  const today = new Date()
  const isFirstOfMonth = today.getDate() === 1

  if (isFirstOfMonth) {
    console.log('Running monthly renewal update (1st of the month)')
    return await updateRenewalDatesForNextMonth(userId)
  }

  return { message: 'Not the 1st of the month, skipping update' }
}
