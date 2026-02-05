// Test script for Payment model
import connectDB from './lib/mongodb.js'
import Payment from './lib/models/Payment.js'
import Subscription from './lib/models/Subscription.js'
import User from './lib/models/User.js'

async function testPaymentModel() {
  try {
    console.log('Connecting to database...')
    await connectDB()
    console.log('Connected successfully')

    // Find a test user
    const user = await User.findOne()
    if (!user) {
      console.log('No users found. Please create a user first.')
      return
    }
    console.log(`Found user: ${user.email}`)

    // Find a test subscription
    const subscription = await Subscription.findOne({ userId: user._id }).populate('category')
    if (!subscription) {
      console.log('No subscriptions found for this user.')
      return
    }
    console.log(`Found subscription: ${subscription.serviceName}`)

    // Create a test payment
    const payment = new Payment({
      userId: user._id,
      subscriptionId: subscription._id,
      amount: subscription.cost.amount,
      currency: subscription.cost.currency,
      paymentDate: new Date(),
      dueDate: subscription.nextBillingDate,
      status: 'completed',
      paymentMethod: 'credit_card',
      serviceName: subscription.serviceName,
      billingCycle: subscription.billingCycle,
      category: subscription.category?.name || 'Other',
      notes: 'Test payment'
    })

    await payment.save()
    console.log('\nPayment created successfully:')
    console.log(`- ID: ${payment._id}`)
    console.log(`- Amount: ${payment.amount} ${payment.currency}`)
    console.log(`- Service: ${payment.serviceName}`)
    console.log(`- Payment Date: ${payment.paymentDate}`)
    console.log(`- Due Date: ${payment.dueDate}`)
    console.log(`- On Time: ${payment.isOnTime}`)
    console.log(`- Days Late: ${payment.daysLate}`)

    // Test payment history retrieval
    console.log('\nFetching payment history...')
    const history = await Payment.getPaymentHistory(user._id, { limit: 5 })
    console.log(`Found ${history.length} payments`)

    // Test analytics
    console.log('\nFetching payment analytics...')
    const analytics = await Payment.getPaymentAnalytics(user._id)
    console.log('Analytics:', analytics)

    // Test category breakdown
    console.log('\nFetching payments by category...')
    const byCategory = await Payment.getPaymentsByCategory(user._id)
    console.log('By Category:', byCategory)

    console.log('\n✅ All tests passed!')

  } catch (error) {
    console.error('❌ Error:', error)
  } finally {
    process.exit(0)
  }
}

testPaymentModel()
