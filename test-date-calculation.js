const { 
  addMonths, 
  startOfDay, 
  format 
} = require('date-fns');
const { 
  calculateNextBillingDate,
  parseDate
} = require('./lib/dateUtils');

// Test date calculation with a specific date
function testBillingDateCalculation() {
  console.log('=== Testing Date Calculation ===');
  
  // Test with August 13, 2023
  const startDate = new Date(2023, 7, 13); // Month is 0-indexed in JavaScript
  console.log(`Start date: ${format(startDate, 'yyyy-MM-dd')}`);
  
  // Test using date-fns addMonths directly
  const nextDateWithDateFns = addMonths(startDate, 1);
  console.log(`Next date using date-fns directly: ${format(nextDateWithDateFns, 'yyyy-MM-dd')}`);
  
  // Test using our calculateNextBillingDate function
  const nextDateWithOurFunc = calculateNextBillingDate(startDate, 'monthly');
  console.log(`Next date using our function: ${format(nextDateWithOurFunc, 'yyyy-MM-dd')}`);
  
  // Test JS native method
  const nativeJsDate = new Date(startDate);
  nativeJsDate.setMonth(nativeJsDate.getMonth() + 1);
  console.log(`Next date using JS native: ${format(nativeJsDate, 'yyyy-MM-dd')}`);
  
  // Test with edge cases (month ends)
  testMonthEndCase();
}

// Test with month-end dates
function testMonthEndCase() {
  console.log('\n=== Testing Month-End Cases ===');
  
  // Test with January 31 -> February
  const jan31 = new Date(2023, 0, 31);
  console.log(`\nStart date: ${format(jan31, 'yyyy-MM-dd')}`);
  
  const febWithDateFns = addMonths(jan31, 1);
  console.log(`Next date using date-fns: ${format(febWithDateFns, 'yyyy-MM-dd')}`);
  
  const febWithOurFunc = calculateNextBillingDate(jan31, 'monthly');
  console.log(`Next date using our function: ${format(febWithOurFunc, 'yyyy-MM-dd')}`);
  
  const nativeFebDate = new Date(jan31);
  nativeFebDate.setMonth(nativeFebDate.getMonth() + 1);
  console.log(`Next date using JS native: ${format(nativeFebDate, 'yyyy-MM-dd')}`);
}

// Run tests
testBillingDateCalculation();

// Test with parseDate and startOfDay
console.log('\n=== Testing Parse Date with startOfDay ===');
const dateString = '2023-08-13';
console.log(`Original date string: ${dateString}`);

const parsedDate = parseDate(dateString);
console.log(`After parseDate: ${parsedDate}`);

const parsedWithStartOfDay = startOfDay(parseDate(dateString));
console.log(`With startOfDay: ${parsedWithStartOfDay}`);

// This demonstrates the exact calculations happening in the API endpoints after our fix
console.log('\n=== Testing Full API Endpoint Flow ===');
const apiInputDate = '2023-08-13';
const apiStartDate = startOfDay(parseDate(apiInputDate));
const apiNextBillingDate = calculateNextBillingDate(apiStartDate, 'monthly');

console.log(`API Input Date: ${apiInputDate}`);
console.log(`API Start Date: ${format(apiStartDate, 'yyyy-MM-dd')}`);
console.log(`API Next Billing Date: ${format(apiNextBillingDate, 'yyyy-MM-dd')}`);
