import React from 'react'
import { format } from 'date-fns'
import { formatWithTimezone, getUserTimezone } from '@/lib/timezoneUtils'
import { getCancellationStatus } from '@/lib/dateUtils'

/**
 * Component to display a subscription's cancellation status
 * 
 * @param {Object} props 
 * @param {Object} props.subscription - The subscription object
 * @param {boolean} props.showDetails - Whether to show detailed cancellation info
 * @param {string} props.className - Additional CSS classes
 * @param {Function} props.onResumeClick - Optional callback for resume action
 * @returns {JSX.Element}
 */
const CancellationBadge = ({ 
  subscription, 
  showDetails = true,
  className = '',
  onResumeClick = null
}) => {
  if (!subscription) return null

  const cancellation = getCancellationStatus(subscription)
  if (!cancellation.isCanceled) return null
  
  // Format the effective date for display
  const effectiveDate = subscription.cancelEffectiveDate 
    ? formatWithTimezone(
        subscription.cancelEffectiveDate, 
        'MMM d, yyyy', 
        subscription.timezone || getUserTimezone()
      ) 
    : 'Unknown'

  // Determine badge style based on status
  let badgeStyle = 'bg-gray-100 text-gray-800'
  let statusText = 'Canceled'
  
  switch (cancellation.status) {
    case 'terminating_today':
      badgeStyle = 'bg-red-100 text-red-800'
      statusText = 'Terminating Today'
      break
    case 'terminating_soon':
      badgeStyle = 'bg-orange-100 text-orange-800'
      statusText = 'Terminating Soon'
      break
    case 'pending_cancellation':
      badgeStyle = 'bg-yellow-100 text-yellow-800'
      statusText = 'Pending Cancellation'
      break
    case 'terminated':
      badgeStyle = 'bg-gray-100 text-gray-800'
      statusText = 'Canceled'
      break
  }

  return (
    <div className={`rounded-md ${className}`}>
      <div className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${badgeStyle}`}>
        {statusText}
      </div>
      
      {showDetails && (
        <div className="mt-2 text-sm text-gray-600">
          {cancellation.status !== 'terminated' ? (
            <>
              <p>Will cancel on {effectiveDate}</p>
              {cancellation.daysUntilCancellation > 0 && (
                <p className="text-xs mt-1">
                  ({cancellation.daysUntilCancellation} days remaining)
                </p>
              )}
            </>
          ) : (
            <p>Canceled on {effectiveDate}</p>
          )}
          
          {subscription.cancelReason && (
            <p className="mt-1 italic text-xs">
              Reason: {subscription.cancelReason}
            </p>
          )}
          
          {onResumeClick && cancellation.status !== 'terminated' && (
            <button
              onClick={onResumeClick}
              className="mt-2 text-xs text-blue-600 hover:text-blue-800 underline"
            >
              Resume Subscription
            </button>
          )}
        </div>
      )}
    </div>
  )
}

export default CancellationBadge
