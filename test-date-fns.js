// Test file to verify date-fns implementation
const { 
  addMonths, 
  subMonths,
  startOfDay, 
  format,
  parseISO,
  differenceInDays,
  getMonth,
  getYear,
  startOfMonth,
  endOfMonth,
  isValid,
  isSameDay
} = require('date-fns');

const { 
  calculateNextBillingDate,
  parseDate,
  formatBillingDate,
  getDaysUntilBilling,
  getMonthNavigationBounds,
  getRelativeMonthPosition,
  getMonthAbbreviation
} = require('./lib/dateUtils');

// Test next billing date calculation
console.log('=== Testing Next Billing Date Calculation ===');
const startDate = new Date(2023, 7, 13); // August 13, 2023
console.log(`Start date: ${format(startDate, 'yyyy-MM-dd')}`);

const nextMonthlyDate = calculateNextBillingDate(startDate, 'monthly');
console.log(`Next monthly date: ${format(nextMonthlyDate, 'yyyy-MM-dd')}`);

// Test with month-end dates
console.log('\n=== Testing Month-End Cases ===');
const jan31 = new Date(2023, 0, 31); // January 31, 2023
console.log(`Start date (Jan 31): ${format(jan31, 'yyyy-MM-dd')}`);

const febDate = calculateNextBillingDate(jan31, 'monthly');
console.log(`Next date (Feb): ${format(febDate, 'yyyy-MM-dd')}`);

// Test month navigation functions
console.log('\n=== Testing Month Navigation Functions ===');
const bounds = getMonthNavigationBounds();
console.log(`Min month: ${format(bounds.minMonth, 'yyyy-MM-dd')}`);
console.log(`Current month: ${format(bounds.currentMonth, 'yyyy-MM-dd')}`);
console.log(`Max month: ${format(bounds.maxMonth, 'yyyy-MM-dd')}`);

// Test relative month position
const currentMonth = new Date();
const prevMonth = subMonths(currentMonth, 1);
const nextMonth = addMonths(currentMonth, 1);
const twoMonthsAhead = addMonths(currentMonth, 2);

console.log(`\nRelative position of previous month: ${getRelativeMonthPosition(prevMonth)}`);
console.log(`Relative position of current month: ${getRelativeMonthPosition(currentMonth)}`);
console.log(`Relative position of next month: ${getRelativeMonthPosition(nextMonth)}`);
console.log(`Relative position of two months ahead: ${getRelativeMonthPosition(twoMonthsAhead)}`);

// Test month abbreviation
console.log(`\nAbbreviation for current month: ${getMonthAbbreviation(currentMonth)}`);
console.log(`Abbreviation for previous month: ${getMonthAbbreviation(prevMonth)}`);
console.log(`Abbreviation for next month: ${getMonthAbbreviation(nextMonth)}`);

// Test parseDate
console.log('\n=== Testing Date Parsing ===');
const dateStr = '2023-09-15';
const parsedDate = parseDate(dateStr);
console.log(`Parsed date: ${format(parsedDate, 'yyyy-MM-dd')}`);

// Test formatBillingDate
console.log(`\nFormatted date: ${formatBillingDate(parsedDate)}`);
console.log(`Formatted date (custom format): ${formatBillingDate(parsedDate, 'yyyy/MM/dd')}`);

console.log('\n=== Completed Tests ===');
