# Development Notes

## Server Instructions

**IMPORTANT**: Do not start the development server unless explicitly asked by the user, as they have a server running in the background.

- User prefers to manage the server manually
- Only run `npm run dev` when specifically requested
- Use `isBackground: false` for terminal commands that need output
- Use `isBackground: true` only when explicitly starting long-running processes

## Project Status

- Date-fns library has been fully integrated for all date handling
- All native JavaScript date methods replaced with date-fns equivalents
- All date calculations are now consistent across the application
- Analytics model has been updated to use date-fns for period calculations
- Dashboard calendar uses date-fns for generating dates and navigation
- Subscriptions now show recurring renewal dates across all three viewable months
- Testing script (test-date-fns.js) verifies all date functions work correctly
- Documentation added in DATE_STANDARDS.md to enforce date-fns usage

## Key Components Updated

- lib/dateUtils.js - Complete date utility library based on date-fns
- lib/models/Analytics.js - Updated to use date-fns for period calculations
- lib/models/Subscription.js - Uses date-fns for consistent date handling
- app/dashboard/page.js - Calendar and navigation use date-fns functions
- app/api/subscriptions - API endpoints use date-fns for date parsing

## Last Updates

- Enhanced doesSubscriptionMatchCalendarDate to show renewals across all three months
- Updated getSubscriptionDateType to identify future renewal dates correctly
- Extended date-fns imports to include all needed functions
- Created test-subscription-display.js to verify recurring renewals display correctly
- Added DATE_STANDARDS.md to document date handling practices
