# Subscription Cancellation Implementation

## Overview

This document outlines the implementation of the subscription cancellation feature, which allows users to cancel their subscriptions with different options for when the cancellation takes effect. The implementation includes timezone support to ensure consistent date handling across different user locations.

## Key Features

- **Immediate Cancellation**: Cancel a subscription effective immediately
- **End-of-Period Cancellation**: Cancel a subscription at the end of the current billing period
- **Custom Cancellation Date**: Cancel a subscription on a specific future date
- **Resumption**: Resume a canceled subscription before the effective date
- **Timezone Support**: All cancellation operations respect the user's timezone

## Implementation Details

### 1. Data Model Changes

The `Subscription` model now includes the following cancellation-related fields:

- `canceledAt`: Timestamp when the cancellation was requested
- `cancelEffectiveDate`: Date when the cancellation takes effect
- `cancelReason`: Optional reason for cancellation
- `canceledBy`: Reference to the user who initiated the cancellation
- `status`: Updated to include 'canceled' state

### 2. Timezone Utilities

A new `timezoneUtils.js` module provides timezone handling functions:

- `convertToUTC`: Convert a date from a specific timezone to UTC
- `convertFromUTC`: Convert a UTC date to a specific timezone
- `formatWithTimezone`: Format a date for display with timezone consideration
- `startOfDayInTimezone`: Get the start of day in a specific timezone
- `getUserTimezone`: Get the user's timezone from the browser

### 3. Date Utilities Extensions

The `dateUtils.js` module has been extended with cancellation-specific functions:

- `isSubscriptionCanceled`: Check if a subscription is canceled
- `getCancellationStatus`: Get detailed cancellation status (terminated, terminating_today, etc.)
- `getUpcomingBillingDates`: Generate billing dates with respect to cancelEffectiveDate

### 4. API Endpoints

#### Cancel Endpoint

`POST /api/subscriptions/[id]/cancel`

Supports three cancellation modes:
- `IMMEDIATE`: Cancel effective immediately
- `PERIOD_END`: Cancel at the end of the current billing period
- `CUSTOM`: Cancel on a specific date provided in the request

Request body:
```json
{
  "mode": "IMMEDIATE | PERIOD_END | CUSTOM",
  "cancelEffectiveDate": "ISO date string (required for CUSTOM mode)",
  "cancelReason": "Optional reason for cancellation"
}
```

#### Resume Endpoint

`POST /api/subscriptions/[id]/resume`

Resumes a canceled subscription if the cancellation hasn't taken effect yet.
- Clears cancellation fields
- Recalculates the next billing date
- Updates subscription status back to active

### 5. UI Components

A `CancellationBadge` component displays the cancellation status with:
- Visual indicators for different cancellation states
- Countdown to effective date
- Cancellation reason (if provided)
- Resume button (if applicable)

## Usage Guidelines

### Canceling a Subscription

```javascript
// Cancel at the end of the current billing period
const response = await fetch(`/api/subscriptions/${subscriptionId}/cancel`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    mode: 'PERIOD_END',
    cancelReason: 'Switching to another service'
  })
});

// Cancel immediately
const response = await fetch(`/api/subscriptions/${subscriptionId}/cancel`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    mode: 'IMMEDIATE'
  })
});

// Cancel on a specific date
const response = await fetch(`/api/subscriptions/${subscriptionId}/cancel`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    mode: 'CUSTOM',
    cancelEffectiveDate: '2025-12-31T00:00:00.000Z'
  })
});
```

### Resuming a Subscription

```javascript
const response = await fetch(`/api/subscriptions/${subscriptionId}/resume`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' }
});
```

### Displaying Cancellation Status

```jsx
import CancellationBadge from '@/components/CancellationBadge';

function SubscriptionCard({ subscription }) {
  const handleResume = async () => {
    // Implementation of resume logic
  };

  return (
    <div className="subscription-card">
      <h3>{subscription.service.name}</h3>
      <CancellationBadge 
        subscription={subscription} 
        showDetails={true}
        onResumeClick={handleResume}
      />
    </div>
  );
}
```

## Testing

The implementation includes unit tests for:
- Cancellation status utilities
- Timezone conversion utilities
- API endpoints

Run the tests with:
```bash
npm test tests/subscription-cancel.test.js
```

## Future Enhancements

- Cancellation survey to gather feedback
- Prorated refunds for immediate cancellations
- Cancellation retention offers
- Email notifications for cancellation events
