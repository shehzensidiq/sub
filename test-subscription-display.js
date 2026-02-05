// Test file to verify subscription renewal display across months
const { 
  addMonths,
  startOfDay, 
  format,
  startOfMonth,
  endOfMonth,
  isSameDay
} = require('date-fns');

const { 
  calculateNextBillingDate,
  doesSubscriptionMatchCalendarDate,
  getSubscriptionDateType,
  getMonthNavigationBounds
} = require('./lib/dateUtils');

// Create a test subscription that started in August
const mockSubscription = {
  _id: 'test123',
  serviceName: 'Netflix',
  cost: {
    amount: 15.99,
    currency: 'USD'
  },
  billingCycle: 'monthly',
  startDate: new Date(2025, 7, 13), // August 13, 2025
  nextBillingDate: new Date(2025, 8, 13), // September 13, 2025
  status: 'active'
};

console.log('=== Testing Subscription Renewal Display Across Months ===');
console.log(`Subscription start date: ${format(mockSubscription.startDate, 'MMMM d, yyyy')}`);
console.log(`Next billing date: ${format(mockSubscription.nextBillingDate, 'MMMM d, yyyy')}`);

// Get the 3-month view bounds
const bounds = getMonthNavigationBounds();
console.log('\nMonth Navigation Bounds:');
console.log(`Min Month: ${format(bounds.minMonth, 'MMMM yyyy')}`);
console.log(`Current Month: ${format(bounds.currentMonth, 'MMMM yyyy')}`);
console.log(`Max Month: ${format(bounds.maxMonth, 'MMMM yyyy')}`);

// Test for August 13 (start date)
const aug13 = new Date(2025, 7, 13);
console.log(`\nAugust 13 match: ${doesSubscriptionMatchCalendarDate(mockSubscription, aug13)}`);
console.log(`August 13 date type: ${getSubscriptionDateType(mockSubscription, aug13)}`);

// Test for September 13 (next billing date)
const sep13 = new Date(2025, 8, 13);
console.log(`\nSeptember 13 match: ${doesSubscriptionMatchCalendarDate(mockSubscription, sep13)}`);
console.log(`September 13 date type: ${getSubscriptionDateType(mockSubscription, sep13)}`);

// Test for October 13 (future renewal)
const oct13 = new Date(2025, 9, 13);
console.log(`\nOctober 13 match: ${doesSubscriptionMatchCalendarDate(mockSubscription, oct13)}`);
console.log(`October 13 date type: ${getSubscriptionDateType(mockSubscription, oct13)}`);

// Test for a date without a subscription
const sep20 = new Date(2025, 8, 20);
console.log(`\nSeptember 20 match: ${doesSubscriptionMatchCalendarDate(mockSubscription, sep20)}`);
console.log(`September 20 date type: ${getSubscriptionDateType(mockSubscription, sep20)}`);

// Test with different billing cycles
console.log('\n=== Testing Different Billing Cycles ===');

// Quarterly subscription
const quarterlySubscription = {
  ...mockSubscription,
  billingCycle: 'quarterly',
  nextBillingDate: new Date(2025, 10, 13) // November 13, 2025
};

console.log('\nQuarterly Subscription:');
console.log(`Start date: ${format(quarterlySubscription.startDate, 'MMMM d, yyyy')}`);
console.log(`Next billing date: ${format(quarterlySubscription.nextBillingDate, 'MMMM d, yyyy')}`);

// Test for visibility in different months
console.log(`August 13 match: ${doesSubscriptionMatchCalendarDate(quarterlySubscription, aug13)}`);
console.log(`November 13 match: ${doesSubscriptionMatchCalendarDate(quarterlySubscription, new Date(2025, 10, 13))}`);
console.log(`October 13 match: ${doesSubscriptionMatchCalendarDate(quarterlySubscription, oct13)}`);

// Yearly subscription
const yearlySubscription = {
  ...mockSubscription,
  billingCycle: 'yearly',
  nextBillingDate: new Date(2026, 7, 13) // August 13, 2026
};

console.log('\nYearly Subscription:');
console.log(`Start date: ${format(yearlySubscription.startDate, 'MMMM d, yyyy')}`);
console.log(`Next billing date: ${format(yearlySubscription.nextBillingDate, 'MMMM d, yyyy')}`);

// Test if it shows up at all in the visible months
console.log(`August 13 match: ${doesSubscriptionMatchCalendarDate(yearlySubscription, aug13)}`);
console.log(`September 13 match: ${doesSubscriptionMatchCalendarDate(yearlySubscription, sep13)}`);
console.log(`October 13 match: ${doesSubscriptionMatchCalendarDate(yearlySubscription, oct13)}`);

console.log('\n=== Testing Complete ===');
