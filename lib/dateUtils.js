import { 
  addDays, 
  addWeeks, 
  addMonths, 
  addYears,
  subDays,
  subWeeks,
  subMonths, 
  subYears,
  differenceInDays,
  differenceInWeeks,
  differenceInMonths,
  differenceInYears,
  isSameDay,
  isSameMonth,
  isSameYear,
  format,
  formatISO,
  parseISO,
  isValid,
  startOfDay,
  endOfDay,
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  startOfQuarter,
  endOfQuarter,
  startOfYear,
  endOfYear,
  isBefore,
  isAfter,
  compareAsc,
  getYear,
  getMonth,
  getDate,
  getDay,
  getDaysInMonth,
  eachDayOfInterval,
  setMonth,
  setYear
} from 'date-fns'
import { convertToUTC, convertFromUTC, formatWithTimezone, startOfDayInTimezone, getUserTimezone } from './timezoneUtils.js'

/**
 * Calculate the next billing date based on billing cycle
 * Handles all edge cases like month-end dates, leap years, etc.
 * 
 * @param {Date|string} currentDate - The current billing date
 * @param {string} billingCycle - The billing cycle (daily, weekly, monthly, quarterly, yearly, lifetime)
 * @param {string} timezone - Optional timezone (default: user's timezone or UTC)
 * @returns {Date} The next billing date (in UTC)
 */
export function calculateNextBillingDate(currentDate, billingCycle, timezone = null) {
  const userTimezone = timezone || getUserTimezone()
  const date = parseDate(currentDate)
  
  if (!date) {
    throw new Error('Invalid date provided')
  }
  
  // Convert to timezone for calculation
  const zonedDate = convertFromUTC(date, userTimezone)
  let nextDate
  
  switch (billingCycle) {
    case 'daily':
      nextDate = addDays(zonedDate, 1)
      break
    case 'weekly':
      nextDate = addWeeks(zonedDate, 1)
      break
    case 'monthly':
      nextDate = addMonths(zonedDate, 1) // Automatically handles month-end edge cases
      break
    case 'quarterly':
      nextDate = addMonths(zonedDate, 3)
      break
    case 'yearly':
      nextDate = addYears(zonedDate, 1) // Handles leap years
      break
    case 'lifetime':
      return null // No next billing for lifetime subscriptions
    case 'trial':
      // Trial subscriptions don't auto-renew, return null or handle separately
      return null
    default:
      throw new Error(`Unsupported billing cycle: ${billingCycle}`)
  }
  
  // Convert back to UTC for storage
  return convertToUTC(nextDate, userTimezone)
}

/**
 * Calculate the previous billing date based on billing cycle
 */
export function calculatePreviousBillingDate(currentDate, billingCycle) {
  const date = new Date(currentDate)
  
  if (!isValid(date)) {
    throw new Error('Invalid date provided')
  }
  
  switch (billingCycle) {
    case 'daily':
      return addDays(date, -1)
    case 'weekly':
      return addWeeks(date, -1)
    case 'monthly':
      return addMonths(date, -1)
    case 'quarterly':
      return addMonths(date, -3)
    case 'yearly':
      return addYears(date, -1)
    case 'lifetime':
      return null
    case 'trial':
      return null
    default:
      throw new Error(`Unsupported billing cycle: ${billingCycle}`)
  }
}

/**
 * Calculate how many billing periods have passed between two dates
 */
export function getBillingPeriodsBetween(startDate, endDate, billingCycle) {
  const start = new Date(startDate)
  const end = new Date(endDate)
  
  if (!isValid(start) || !isValid(end)) {
    throw new Error('Invalid dates provided')
  }
  
  switch (billingCycle) {
    case 'daily':
      return Math.max(0, differenceInDays(end, start))
    case 'weekly':
      return Math.max(0, differenceInWeeks(end, start))
    case 'monthly':
      return Math.max(0, differenceInMonths(end, start))
    case 'quarterly':
      return Math.max(0, Math.floor(differenceInMonths(end, start) / 3))
    case 'yearly':
      return Math.max(0, differenceInYears(end, start))
    case 'lifetime':
      return 0
    default:
      throw new Error(`Unsupported billing cycle: ${billingCycle}`)
  }
}

/**
 * Check if two dates are the same day (ignoring time)
 */
export function isSameBillingDate(date1, date2) {
  if (!date1 || !date2) return false
  
  const d1 = new Date(date1)
  const d2 = new Date(date2)
  
  if (!isValid(d1) || !isValid(d2)) return false
  
  return isSameDay(d1, d2)
}

/**
 * Get the billing status of a subscription
 */
export function getBillingStatus(nextBillingDate, reminderDays = 3) {
  if (!nextBillingDate) return 'inactive'
  
  const billingDate = new Date(nextBillingDate)
  const today = startOfDay(new Date())
  const billing = startOfDay(billingDate)
  
  if (!isValid(billingDate)) return 'invalid'
  
  const daysUntilBilling = differenceInDays(billing, today)
  
  if (daysUntilBilling < 0) return 'overdue'
  if (daysUntilBilling === 0) return 'due_today'
  if (daysUntilBilling <= reminderDays) return 'due_soon'
  if (daysUntilBilling <= 7) return 'upcoming'
  return 'normal'
}

/**
 * Get days until next billing
 */
export function getDaysUntilBilling(nextBillingDate) {
  if (!nextBillingDate) return null
  
  const billingDate = new Date(nextBillingDate)
  const today = startOfDay(new Date())
  
  if (!isValid(billingDate)) return null
  
  return differenceInDays(startOfDay(billingDate), today)
}

/**
 * Format date for display with optional timezone support
 * 
 * @param {Date|string} date - The date to format
 * @param {string} formatString - The format string (date-fns format)
 * @param {string} timezone - Optional timezone (default: user's timezone or UTC)
 * @returns {string} Formatted date string
 */
export function formatBillingDate(date, formatString = 'MMM d, yyyy', timezone = null) {
  if (!date) return 'N/A'
  
  const userTimezone = timezone || getUserTimezone()
  return formatWithTimezone(date, formatString, userTimezone)
}

/**
 * Check if a subscription matches a specific calendar date
 * Checks start date, billing date, and future renewal dates
 * Respects cancellation:
 * - Shows all dates before and including the cancelEffectiveDate
 * - Doesn't show dates after the cancelEffectiveDate
 */
export function doesSubscriptionMatchCalendarDate(subscription, targetDate) {
  if (!subscription || !targetDate) return false
  
  const target = startOfDay(new Date(targetDate))
  if (!isValid(target)) return false
  
  // Debug: Check if target is today
  const isTargetToday = isSameDay(target, startOfDay(new Date()))
  
  // Determine if the subscription is canceled
  const isCanceled = isSubscriptionCanceled(subscription)
  const cancelEffectiveDate = subscription.cancelEffectiveDate ? startOfDay(new Date(subscription.cancelEffectiveDate)) : null
  
  // Check if this date is on or after the cancelEffectiveDate (if canceled)
  // Don't show canceled subscriptions on or after their cancellation date
  if (isCanceled && cancelEffectiveDate) {
    // Don't show on the cancelEffectiveDate or any date after it
    if (compareAsc(target, cancelEffectiveDate) >= 0) {
      return false
    }
    
    // Otherwise, continue normal checks for dates before cancelEffectiveDate
  }
  
  // Check start date
  if (subscription.startDate) {
    const startDate = startOfDay(new Date(subscription.startDate))
    if (isValid(startDate) && isSameDay(startDate, target)) {
      return true
    }
  }
  
  // Check next billing date
  if (subscription.nextBillingDate) {
    const billingDate = startOfDay(new Date(subscription.nextBillingDate))
    if (isValid(billingDate) && isSameDay(billingDate, target)) {
      if (isTargetToday) {
        console.log('✅ Matched nextBillingDate for today:', {
          serviceName: subscription.serviceName || subscription.service?.name,
          nextBillingDate: subscription.nextBillingDate,
          billingDate: billingDate.toISOString(),
          target: target.toISOString()
        })
      }
      return true
    }
    if (isTargetToday) {
      console.log('❌ nextBillingDate does not match today:', {
        serviceName: subscription.serviceName || subscription.service?.name,
        nextBillingDate: subscription.nextBillingDate,
        billingDate: billingDate.toISOString(),
        target: target.toISOString(),
        isSameDay: isSameDay(billingDate, target)
      })
    }
  }
  
  // Check transformed date field (fallback)
  if (subscription.date) {
    const subDate = startOfDay(new Date(subscription.date))
    if (isValid(subDate) && isSameDay(subDate, target)) {
      if (isTargetToday) {
        console.log('✅ Matched date field for today:', {
          serviceName: subscription.serviceName || subscription.service?.name,
          date: subscription.date
        })
      }
      return true
    }
  }
  
  // Check for recurring renewal dates
  // For canceled subscriptions, we still need to check past dates and dates up to the cancellation date
  if (subscription.startDate && subscription.billingCycle && subscription.billingCycle !== 'lifetime') {
    // Get the bounds for the 3-month view
    const bounds = getMonthNavigationBounds()
    const minDate = startOfMonth(bounds.minMonth)
    const maxDate = endOfMonth(bounds.maxMonth)
    
    // Get first billing date (either the next billing date or calculated from start date)
    let currentBillingDate
    if (subscription.nextBillingDate) {
      currentBillingDate = startOfDay(new Date(subscription.nextBillingDate))
    } else {
      currentBillingDate = calculateNextBillingDate(subscription.startDate, subscription.billingCycle)
    }
    
    // If the billing cycle starts after our min date, we need to work backwards too
    // to catch previous occurrences for canceled subscriptions
    let previousBillingDates = [];
    if (isCanceled && currentBillingDate && compareAsc(currentBillingDate, minDate) > 0) {
      // Work backwards from nextBillingDate to find previous occurrences
      let prevDate = subscription.startDate ? startOfDay(new Date(subscription.startDate)) : null;
      if (prevDate) {
        while (prevDate && compareAsc(prevDate, currentBillingDate) < 0) {
          if (compareAsc(prevDate, minDate) >= 0) {
            previousBillingDates.push(prevDate);
          }
          prevDate = calculateNextBillingDate(prevDate, subscription.billingCycle);
        }
      }
    }
    
    // Check if any previous billing date matches our target
    for (const prevBillingDate of previousBillingDates) {
      if (isSameDay(prevBillingDate, target)) {
        return true;
      }
    }
    
    // Generate future billing dates until we exceed the max date
    while (currentBillingDate && isValid(currentBillingDate) && 
           compareAsc(currentBillingDate, maxDate) <= 0) {
      
      // For canceled subscriptions, stop generating dates past the cancelEffectiveDate
      if (isCanceled && cancelEffectiveDate && compareAsc(currentBillingDate, cancelEffectiveDate) > 0) {
        break;
      }
      
      // Check if this billing date matches our target date
      if (isSameDay(currentBillingDate, target)) {
        return true;
      }
      
      // Move to next billing date
      currentBillingDate = calculateNextBillingDate(currentBillingDate, subscription.billingCycle);
    }
  }
  
  return false
}

/**
 * Get the type of date for a subscription on a specific calendar date
 * Respects cancellation status for proper labeling
 * For canceled subscriptions, all dates on or before the cancelEffectiveDate 
 * will get appropriate marking to show their canceled status
 */
export function getSubscriptionDateType(subscription, targetDate) {
  if (!subscription || !targetDate) return null
  
  const target = startOfDay(new Date(targetDate))
  if (!isValid(target)) return null
  
  let isStartDate = false
  let isBillingDate = false
  let isCancelDate = false
  let isCanceled = false
  
  // Check if the subscription is canceled
  if (isSubscriptionCanceled(subscription)) {
    isCanceled = true;
    
    // Check if this is the cancellation date
    if (subscription.cancelEffectiveDate) {
      const cancelDate = startOfDay(new Date(subscription.cancelEffectiveDate))
      if (isValid(cancelDate) && isSameDay(cancelDate, target)) {
        isCancelDate = true;
      }
    }
  }
  
  // Check start date
  if (subscription.startDate) {
    const startDate = startOfDay(new Date(subscription.startDate))
    if (isValid(startDate) && isSameDay(startDate, target)) {
      isStartDate = true
    }
  }
  
  // Check next billing date
  if (subscription.nextBillingDate) {
    const billingDate = startOfDay(new Date(subscription.nextBillingDate))
    if (isValid(billingDate) && isSameDay(billingDate, target)) {
      isBillingDate = true
    }
  }
  
  // Check for recurring renewal dates
  if (!isBillingDate && subscription.startDate && subscription.billingCycle && 
      subscription.billingCycle !== 'lifetime') {
    
    // Get first billing date (either the next billing date or calculated from start date)
    let currentBillingDate
    if (subscription.nextBillingDate) {
      currentBillingDate = startOfDay(new Date(subscription.nextBillingDate))
    } else {
      currentBillingDate = calculateNextBillingDate(subscription.startDate, subscription.billingCycle)
    }
    
    // Generate future billing dates to check if target is a future renewal
    const bounds = getMonthNavigationBounds()
    const maxDate = endOfMonth(bounds.maxMonth)
    
    while (currentBillingDate && isValid(currentBillingDate) && 
           compareAsc(currentBillingDate, maxDate) <= 0) {
      
      if (isSameDay(currentBillingDate, target)) {
        isBillingDate = true
        break;
      }
      
      // Move to next billing date
      currentBillingDate = calculateNextBillingDate(currentBillingDate, subscription.billingCycle)
    }
  }
  
  // Handle cancellation date specifically
  if (isCancelDate) {
    if (isStartDate && isBillingDate) return 'cancel_start_billing'
    if (isStartDate) return 'cancel_start'
    if (isBillingDate) return 'cancel_billing'
    return 'cancel'
  }
  
  // Add canceled_ prefix to all date types if the subscription is canceled
  if (isCanceled) {
    if (isStartDate && isBillingDate) return 'canceled_start_and_billing'
    if (isStartDate) return 'canceled_start'
    if (isBillingDate) return 'canceled_billing'
    return 'canceled'
  }
  
  // Regular date types for active subscriptions
  if (isStartDate && isBillingDate) return 'start_and_billing'
  if (isStartDate) return 'start'
  if (isBillingDate) return 'billing'
  return null
}

/**
 * Calculate monthly cost from any billing cycle
 */
export function calculateMonthlyCost(cost, billingCycle) {
  if (!cost || isNaN(cost)) return 0
  
  switch (billingCycle) {
    case 'daily':
      return cost * 30.44 // Average days in a month
    case 'weekly':
      return cost * 4.33 // Average weeks in a month
    case 'monthly':
      return cost
    case 'quarterly':
      return cost / 3
    case 'yearly':
      return cost / 12
    case 'lifetime':
      return 0 // No recurring cost
    default:
      return cost
  }
}

/**
 * Calculate annual cost from any billing cycle
 */
export function calculateAnnualCost(cost, billingCycle) {
  if (!cost || isNaN(cost)) return 0
  
  switch (billingCycle) {
    case 'daily':
      return cost * 365.25 // Account for leap years
    case 'weekly':
      return cost * 52
    case 'monthly':
      return cost * 12
    case 'quarterly':
      return cost * 4
    case 'yearly':
      return cost
    case 'lifetime':
      return cost // One-time payment
    default:
      return cost * 12
  }
}

/**
 * Generate an array of upcoming billing dates
 * Respects cancelEffectiveDate if provided
 * 
 * @param {Date|string} startDate - The start date of the subscription
 * @param {string} billingCycle - The billing cycle
 * @param {number} count - The number of dates to generate
 * @param {Date|string} cancelEffectiveDate - Optional cancellation date
 * @param {string} timezone - Optional timezone
 * @returns {Array} Array of upcoming billing dates
 */
export function getUpcomingBillingDates(
  startDate, 
  billingCycle, 
  count = 12, 
  cancelEffectiveDate = null,
  timezone = null
) {
  if (!startDate || billingCycle === 'lifetime') return []
  
  const userTimezone = timezone || getUserTimezone()
  const dates = []
  let currentDate = parseDate(startDate, userTimezone)
  
  // Parse cancelEffectiveDate if provided
  const cancellationDate = cancelEffectiveDate ? parseDate(cancelEffectiveDate, userTimezone) : null
  
  for (let i = 0; i < count; i++) {
    const nextDate = calculateNextBillingDate(currentDate, billingCycle, userTimezone)
    if (!nextDate) break
    
    // If there's a cancellation date and this billing date is after it, stop
    if (cancellationDate && isAfter(nextDate, cancellationDate)) {
      break
    }
    
    dates.push(nextDate)
    currentDate = nextDate
  }
  
  return dates
}

/**
 * Safe date parsing with validation
 * Returns a UTC date
 * 
 * @param {Date|string} dateInput - The date to parse
 * @param {string} timezone - Optional timezone (default: user's timezone or UTC)
 * @returns {Date|null} Parsed date in UTC or null if invalid
 */
export function parseDate(dateInput, timezone = null) {
  if (!dateInput) return null
  
  let date
  if (typeof dateInput === 'string') {
    // Try ISO format first, then regular parsing
    try {
      date = parseISO(dateInput)
    } catch (e) {
      date = new Date(dateInput)
    }
  } else if (dateInput instanceof Date) {
    date = dateInput
  } else {
    return null
  }
  
  if (!isValid(date)) return null
  
  // If timezone is provided, ensure we return a UTC date
  if (timezone) {
    const userTimezone = timezone || getUserTimezone()
    return convertToUTC(date, userTimezone)
  }
  
  return date
}

/**
 * Check if a date is in the future
 */
export function isFutureDate(date) {
  if (!date) return false
  const d = parseDate(date)
  if (!d) return false
  
  return isAfter(d, new Date())
}

/**
 * Check if a date is in the past
 */
export function isPastDate(date) {
  if (!date) return false
  const d = parseDate(date)
  if (!d) return false
  
  return isBefore(d, startOfDay(new Date()))
}

/**
 * Sort subscriptions by next billing date
 */
export function sortSubscriptionsByBillingDate(subscriptions, order = 'asc') {
  return [...subscriptions].sort((a, b) => {
    const dateA = parseDate(a.nextBillingDate)
    const dateB = parseDate(b.nextBillingDate)
    
    // Handle null dates (put them at the end)
    if (!dateA && !dateB) return 0
    if (!dateA) return 1
    if (!dateB) return -1
    
    const comparison = compareAsc(dateA, dateB)
    return order === 'desc' ? -comparison : comparison
  })
}

/**
 * Get month navigation boundaries (current month -1 to current month +1)
 */
export function getMonthNavigationBounds() {
  const today = new Date()
  const currentYear = getYear(today)
  const currentMonth = getMonth(today)
  
  return {
    minMonth: new Date(currentYear, currentMonth - 1, 1),
    currentMonth: new Date(currentYear, currentMonth, 1),
    maxMonth: new Date(currentYear, currentMonth + 1, 1)
  }
}

/**
 * Check if a month is within allowed navigation range
 */
export function isMonthInNavigationRange(monthDate) {
  const bounds = getMonthNavigationBounds()
  const targetMonth = startOfMonth(monthDate)
  
  return (
    compareAsc(targetMonth, bounds.minMonth) >= 0 && 
    compareAsc(targetMonth, bounds.maxMonth) <= 0
  )
}

/**
 * Get the relative month position (-1, 0, +1) compared to current month
 */
export function getRelativeMonthPosition(monthDate) {
  const today = new Date()
  const currentMonth = startOfMonth(today)
  const targetMonth = startOfMonth(monthDate)
  
  const monthDiff = differenceInMonths(targetMonth, currentMonth)
  
  return Math.max(-1, Math.min(1, monthDiff)) // Clamp to -1, 0, +1
}

/**
 * Get month name abbreviations for navigation
 */
export function getMonthAbbreviation(monthDate) {
  return format(monthDate, 'MMM')
}

/**
 * Check if a subscription is canceled
 * 
 * @param {Object} subscription - The subscription object
 * @returns {boolean} True if the subscription is canceled
 */
export function isSubscriptionCanceled(subscription) {
  // Check for status field first (most reliable)
  if (subscription && subscription.status === 'canceled') {
    return true;
  }
  
  // Fall back to checking canceledAt field
  return subscription && subscription.canceledAt !== undefined && subscription.canceledAt !== null;
}

/**
 * Get the cancellation status of a subscription
 * 
 * @param {Object} subscription - The subscription object
 * @param {string} timezone - Optional timezone
 * @returns {Object} Cancellation status object
 */
export function getCancellationStatus(subscription, timezone = null) {
  if (!isSubscriptionCanceled(subscription)) {
    return { 
      isCanceled: false,
      status: 'active',
      daysUntilCancellation: null
    };
  }
  
  const userTimezone = timezone || getUserTimezone();
  const today = startOfDayInTimezone(new Date(), userTimezone);
  const effectiveDate = subscription.cancelEffectiveDate 
    ? parseDate(subscription.cancelEffectiveDate, userTimezone)
    : null;
  
  // If no effective date, or it's in the past, the subscription is already terminated
  if (!effectiveDate || isBefore(effectiveDate, today)) {
    return {
      isCanceled: true,
      status: 'terminated',
      daysUntilCancellation: 0
    };
  }
  
  // Calculate days until cancellation takes effect
  const daysUntilCancellation = differenceInDays(effectiveDate, today);
  
  let status;
  if (daysUntilCancellation === 0) {
    status = 'terminating_today';
  } else if (daysUntilCancellation <= 7) {
    status = 'terminating_soon';
  } else {
    status = 'pending_cancellation';
  }
  
  return {
    isCanceled: true,
    status,
    daysUntilCancellation
  };
}

/**
 * Calculate subscription duration in human-readable format
 * 
 * @param {Date|string} startDate - Start date of subscription
 * @param {Date|string} endDate - End date of subscription (cancellation date)
 * @returns {Object} - Duration object with human-readable string
 */
export function calculateSubscriptionDuration(startDate, endDate) {
  if (!startDate || !endDate) {
    return {
      duration: 'N/A',
      days: 0,
      months: 0,
      years: 0
    };
  }

  const start = typeof startDate === 'string' ? parseISO(startDate) : startDate;
  const end = typeof endDate === 'string' ? parseISO(endDate) : endDate;

  if (!isValid(start) || !isValid(end)) {
    return {
      duration: 'N/A',
      days: 0,
      months: 0,
      years: 0
    };
  }

  const totalDays = differenceInDays(end, start);
  const years = differenceInYears(end, start);
  const months = differenceInMonths(end, start) % 12;
  const days = totalDays % 30; // Approximation

  let durationString = '';
  
  if (years > 0) {
    durationString += `${years} year${years !== 1 ? 's' : ''}`;
    if (months > 0) {
      durationString += `, ${months} month${months !== 1 ? 's' : ''}`;
    }
  } else if (months > 0) {
    durationString += `${months} month${months !== 1 ? 's' : ''}`;
    if (days > 0 && months < 2) {
      durationString += `, ${days} day${days !== 1 ? 's' : ''}`;
    }
  } else {
    durationString = `${totalDays} day${totalDays !== 1 ? 's' : ''}`;
  }

  return {
    duration: durationString,
    days: totalDays,
    months: differenceInMonths(end, start),
    years
  };
}
