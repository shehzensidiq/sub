# Date Handling Standards

## Overview

This document outlines the standardized approach to date handling in the Subscription Manager application. We use the date-fns library exclusively for all date-related operations to ensure consistent, reliable date handling across the application.

## Why date-fns?

- **Immutability**: Unlike native JavaScript Date methods, date-fns uses immutable patterns
- **Consistency**: Handles edge cases like month-end dates and leap years correctly
- **Modularity**: Only import the functions you need
- **Timezone Handling**: Better timezone support than native methods
- **Predictable Behavior**: Consistent results across browsers and environments

## Key date-fns Functions Used

| Function | Purpose | Example |
|----------|---------|---------|
| `addMonths()` | Add months to a date | `addMonths(date, 1)` |
| `subMonths()` | Subtract months from a date | `subMonths(date, 1)` |
| `startOfDay()` | Set time to beginning of day | `startOfDay(date)` |
| `endOfDay()` | Set time to end of day | `endOfDay(date)` |
| `format()` | Format date for display | `format(date, 'yyyy-MM-dd')` |
| `parseISO()` | Parse ISO date string | `parseISO('2023-09-10')` |
| `differenceInDays()` | Get days between dates | `differenceInDays(date1, date2)` |

## Best Practices

1. **Always normalize dates** by using `startOfDay()` when comparing dates
2. **Use date-fns parsers** instead of `new Date()`
3. **Format dates consistently** using the format function
4. **Avoid native JavaScript date methods** (like `setMonth()`)
5. **Use the dateUtils.js wrapper functions** for business logic calculations

## Important Functions in dateUtils.js

- `calculateNextBillingDate()`: Calculate the next billing date based on billing cycle
- `parseDate()`: Safely parse dates with validation
- `formatBillingDate()`: Format dates for display
- `getMonthNavigationBounds()`: Get navigation boundaries for calendar
- `isSameBillingDate()`: Check if two dates represent the same billing date
- `doesSubscriptionMatchCalendarDate()`: Determines if a subscription should be shown on a specific date in the calendar, including recurring renewals
- `getSubscriptionDateType()`: Identifies whether a date is a start date, billing date, or both

## Example: Calculating Next Billing Date

```javascript
// Do NOT use this:
const nextDate = new Date(currentDate);
nextDate.setMonth(nextDate.getMonth() + 1);

// DO use this:
const { addMonths } = require('date-fns');
const nextDate = addMonths(currentDate, 1);

// Or better, use our utility:
const nextDate = calculateNextBillingDate(currentDate, 'monthly');
```

## Testing

Run the date-fns test script to verify your date handling:

```bash
node test-date-fns.js
```
