/**
 * Timezone utilities for handling date operations with timezone support
 */
import { startOfDay, format, parseISO, isValid } from 'date-fns'
import { fromZonedTime, toZonedTime, getTimezoneOffset } from 'date-fns-tz'

// Default timezone if none is provided
const DEFAULT_TIMEZONE = 'UTC'

/**
 * Convert a date to UTC from a specific timezone
 * @param {Date|string} date - The date to convert
 * @param {string} timezone - The source timezone (e.g., 'America/New_York')
 * @returns {Date} Date in UTC
 */
export function convertToUTC(date, timezone = DEFAULT_TIMEZONE) {
  if (!date) return null
  
  const parsedDate = typeof date === 'string' ? parseISO(date) : date
  if (!isValid(parsedDate)) return null
  
  return fromZonedTime(parsedDate, timezone)
}

/**
 * Convert a UTC date to a specific timezone
 * @param {Date|string} utcDate - The UTC date to convert
 * @param {string} timezone - The target timezone (e.g., 'America/New_York')
 * @returns {Date} Date in the specified timezone
 */
export function convertFromUTC(utcDate, timezone = DEFAULT_TIMEZONE) {
  if (!utcDate) return null
  
  const parsedDate = typeof utcDate === 'string' ? parseISO(utcDate) : utcDate
  if (!isValid(parsedDate)) return null
  
  return toZonedTime(parsedDate, timezone)
}

/**
 * Format a date for display with timezone consideration
 * @param {Date|string} date - The date to format
 * @param {string} formatStr - The format string (date-fns format)
 * @param {string} timezone - The timezone to use for display
 * @returns {string} Formatted date string
 */
export function formatWithTimezone(date, formatStr = 'yyyy-MM-dd', timezone = DEFAULT_TIMEZONE) {
  if (!date) return ''
  
  const parsedDate = typeof date === 'string' ? parseISO(date) : date
  if (!isValid(parsedDate)) return ''
  
  const zonedDate = toZonedTime(parsedDate, timezone)
  return format(zonedDate, formatStr)
}

/**
 * Get the start of day in a specific timezone
 * @param {Date|string} date - The date to get start of day for
 * @param {string} timezone - The timezone to use
 * @returns {Date} Start of day in UTC
 */
export function startOfDayInTimezone(date, timezone = DEFAULT_TIMEZONE) {
  if (!date) return null
  
  const parsedDate = typeof date === 'string' ? parseISO(date) : date
  if (!isValid(parsedDate)) return null
  
  // Convert to zoned time, get start of day, then convert back to UTC
  const zonedDate = toZonedTime(parsedDate, timezone)
  const startDay = startOfDay(zonedDate)
  return fromZonedTime(startDay, timezone)
}

/**
 * Get the timezone offset in minutes for a specific date and timezone
 * @param {Date|string} date - The date to get the offset for
 * @param {string} timezone - The timezone to get the offset for
 * @returns {number} Offset in minutes
 */
export function getTimezoneOffsetInMinutes(date, timezone = DEFAULT_TIMEZONE) {
  if (!date) return 0
  
  const parsedDate = typeof date === 'string' ? parseISO(date) : date
  if (!isValid(parsedDate)) return 0
  
  return getTimezoneOffset(timezone, parsedDate) / (60 * 1000) // Convert ms to minutes
}

/**
 * Determine if a date should be considered the same in a specific timezone
 * @param {Date|string} date1 - First date to compare
 * @param {Date|string} date2 - Second date to compare
 * @param {string} timezone - The timezone to use for comparison
 * @returns {boolean} True if dates are the same day in the specified timezone
 */
export function isSameDayInTimezone(date1, date2, timezone = DEFAULT_TIMEZONE) {
  if (!date1 || !date2) return false
  
  const parsedDate1 = typeof date1 === 'string' ? parseISO(date1) : date1
  const parsedDate2 = typeof date2 === 'string' ? parseISO(date2) : date2
  
  if (!isValid(parsedDate1) || !isValid(parsedDate2)) return false
  
  const zonedDate1 = toZonedTime(parsedDate1, timezone)
  const zonedDate2 = toZonedTime(parsedDate2, timezone)
  
  return format(zonedDate1, 'yyyy-MM-dd') === format(zonedDate2, 'yyyy-MM-dd')
}

/**
 * Get a list of common timezones for user selection
 * @returns {Array} Array of timezone objects with name and label
 */
export function getCommonTimezones() {
  return [
    { value: 'UTC', label: 'UTC' },
    { value: 'America/New_York', label: 'Eastern Time (ET)' },
    { value: 'America/Chicago', label: 'Central Time (CT)' },
    { value: 'America/Denver', label: 'Mountain Time (MT)' },
    { value: 'America/Los_Angeles', label: 'Pacific Time (PT)' },
    { value: 'Europe/London', label: 'Greenwich Mean Time (GMT)' },
    { value: 'Europe/Paris', label: 'Central European Time (CET)' },
    { value: 'Asia/Tokyo', label: 'Japan Standard Time (JST)' },
    { value: 'Australia/Sydney', label: 'Australian Eastern Time (AET)' }
  ]
}

/**
 * Get the user's timezone from browser
 * @returns {string} Browser timezone or UTC if not available
 */
export function getUserTimezone() {
  if (typeof Intl !== 'undefined' && Intl.DateTimeFormat) {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || DEFAULT_TIMEZONE
  }
  return DEFAULT_TIMEZONE
}
