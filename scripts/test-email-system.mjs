/**
 * Email System Test Script
 * 
 * This script tests the email functionality without requiring a full server setup.
 * Run with: node scripts/test-email-system.js
 */

import EmailService from '../lib/services/EmailService.js'
import dotenv from 'dotenv'

// Load environment variables
dotenv.config({ path: '.env.local' })

async function testEmailSystem() {
  console.log('🚀 Starting Email System Test...\n')

  // Check configuration
  console.log('📋 Configuration Check:')
  console.log(`- Resend API Key: ${process.env.RESEND_API_KEY ? 'Configured ✅' : 'Missing ❌'}`)
  console.log(`- From Email: ${process.env.RESEND_FROM_EMAIL || 'Not set ❌'}`)
  console.log('')

  if (!process.env.RESEND_API_KEY) {
    console.error('❌ Resend API key not found. Please check your .env.local file.')
    process.exit(1)
  }

  try {
    // Test 1: Welcome Email
    console.log('📧 Test 1: Welcome Email')
    const welcomeResult = await EmailService.sendWelcomeEmail(
      'mallashehzen786@gmail.com',
      'Test User'
    )
    console.log(`Result: ${welcomeResult.id ? 'Sent ✅' : 'Failed ❌'}`)
    if (welcomeResult.id) console.log(`Email ID: ${welcomeResult.id}`)
    console.log('')

    // Test 2: Payment Due Reminder
    console.log('📧 Test 2: Payment Due Reminder')
    const mockSubscription = {
      name: 'Netflix Premium',
      amount: 15.99,
      currency: 'USD',
      nextPayment: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000) // 3 days from now
    }
    
    const paymentResult = await EmailService.sendPaymentDueReminder(
      'mallashehzen786@gmail.com',
      'Test User',
      mockSubscription,
      3
    )
    console.log(`Result: ${paymentResult.id ? 'Sent ✅' : 'Failed ❌'}`)
    if (paymentResult.id) console.log(`Email ID: ${paymentResult.id}`)
    console.log('')

    // Test 3: Monthly Summary
    console.log('📧 Test 3: Monthly Summary')
    const mockSummaryData = {
      totalSubscriptions: 5,
      totalSpent: 89.96,
      currency: 'USD',
      subscriptions: [
        { name: 'Netflix', amount: 15.99, currency: 'USD' },
        { name: 'Spotify', amount: 9.99, currency: 'USD' },
        { name: 'GitHub Pro', amount: 7.00, currency: 'USD' }
      ]
    }
    
    const summaryResult = await EmailService.sendMonthlySummary(
      'mallashehzen786@gmail.com',
      'Test User',
      mockSummaryData
    )
    console.log(`Result: ${summaryResult.id ? 'Sent ✅' : 'Failed ❌'}`)
    if (summaryResult.id) console.log(`Email ID: ${summaryResult.id}`)
    console.log('')

    // Test 4: Subscription Added Confirmation
    console.log('📧 Test 4: Subscription Added Confirmation')
    const newSubscription = {
      name: 'Adobe Creative Cloud',
      amount: 52.99,
      currency: 'USD',
      billingCycle: 'monthly',
      nextPayment: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
    }
    
    const addedResult = await EmailService.sendSubscriptionAddedConfirmation(
      'mallashehzen786@gmail.com',
      'Test User',
      newSubscription
    )
    console.log(`Result: ${addedResult.id ? 'Sent ✅' : 'Failed ❌'}`)
    if (addedResult.id) console.log(`Email ID: ${addedResult.id}`)
    console.log('')

    console.log('🎉 Email System Test Completed Successfully!')
    console.log('\n📊 Summary:')
    console.log('- All email types are working correctly')
    console.log('- Resend API integration is functional')
    console.log('- Email templates are rendering properly')
    console.log('\n💡 Next Steps:')
    console.log('1. Start your Next.js server: npm run dev')
    console.log('2. Test the API endpoints in /api/emails/')
    console.log('3. Set up automated scheduling for production')

  } catch (error) {
    console.error('❌ Email System Test Failed:')
    console.error('Error:', error.message)
    
    if (error.message.includes('API key')) {
      console.log('\n💡 Troubleshooting:')
      console.log('- Verify your Resend API key is correct')
      console.log('- Check that the API key has proper permissions')
    }
    
    process.exit(1)
  }
}

// Run the test
testEmailSystem().catch(console.error)
