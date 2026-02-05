'use client'

import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, ExternalLink, Calendar, CreditCard, RefreshCw, Trash2 } from 'lucide-react'

// Pastel color palette for tiles (with dark mode support)
const PASTEL_COLORS = [
  { bg: 'bg-blue-50 dark:bg-blue-900/40', gradient: 'from-blue-50 to-blue-100 dark:from-blue-900/40 dark:to-blue-800/40', text: 'text-blue-900 dark:text-blue-100', accent: 'text-blue-600 dark:text-blue-300' },
  { bg: 'bg-emerald-50 dark:bg-emerald-900/40', gradient: 'from-emerald-50 to-emerald-100 dark:from-emerald-900/40 dark:to-emerald-800/40', text: 'text-emerald-900 dark:text-emerald-100', accent: 'text-emerald-600 dark:text-emerald-300' },
  { bg: 'bg-orange-50 dark:bg-orange-900/40', gradient: 'from-orange-50 to-orange-100 dark:from-orange-900/40 dark:to-orange-800/40', text: 'text-orange-900 dark:text-orange-100', accent: 'text-orange-600 dark:text-orange-300' },
  { bg: 'bg-violet-50 dark:bg-violet-900/40', gradient: 'from-violet-50 to-violet-100 dark:from-violet-900/40 dark:to-violet-800/40', text: 'text-violet-900 dark:text-violet-100', accent: 'text-violet-600 dark:text-violet-300' },
  { bg: 'bg-amber-50 dark:bg-amber-900/40', gradient: 'from-amber-50 to-amber-100 dark:from-amber-900/40 dark:to-amber-800/40', text: 'text-amber-900 dark:text-amber-100', accent: 'text-amber-600 dark:text-amber-300' },
  { bg: 'bg-rose-50 dark:bg-rose-900/40', gradient: 'from-rose-50 to-rose-100 dark:from-rose-900/40 dark:to-rose-800/40', text: 'text-rose-900 dark:text-rose-100', accent: 'text-rose-600 dark:text-rose-300' },
  { bg: 'bg-cyan-50 dark:bg-cyan-900/40', gradient: 'from-cyan-50 to-cyan-100 dark:from-cyan-900/40 dark:to-cyan-800/40', text: 'text-cyan-900 dark:text-cyan-100', accent: 'text-cyan-600 dark:text-cyan-300' },
  { bg: 'bg-fuchsia-50 dark:bg-fuchsia-900/40', gradient: 'from-fuchsia-50 to-fuchsia-100 dark:from-fuchsia-900/40 dark:to-fuchsia-800/40', text: 'text-fuchsia-900 dark:text-fuchsia-100', accent: 'text-fuchsia-600 dark:text-fuchsia-300' },
]

// Normalize cost to monthly
function normalizeToMonthlyCost(amount, billingCycle) {
  switch (billingCycle) {
    case 'weekly':
      return amount * 4.33
    case 'monthly':
      return amount
    case 'quarterly':
      return amount / 3
    case 'yearly':
      return amount / 12
    case 'lifetime':
      return 0
    default:
      return amount
  }
}

// Calculate yearly cost from monthly
function calculateYearlyCost(monthlyCost) {
  return monthlyCost * 12
}

// Squarified Treemap Algorithm
function squarify(children, row, width) {
  if (children.length === 0) return []
  
  const c = children[0]
  if (children.length === 1) {
    return [...row, c]
  }
  
  const newRow = [...row, c]
  const currentRatio = worst(row, width)
  const newRatio = worst(newRow, width)
  
  if (row.length === 0 || newRatio <= currentRatio) {
    return squarify(children.slice(1), newRow, width)
  } else {
    return row
  }
}

function worst(row, width) {
  if (row.length === 0) return Infinity
  
  const sum = row.reduce((acc, r) => acc + r.value, 0)
  const rowMax = Math.max(...row.map(r => r.value))
  const rowMin = Math.min(...row.map(r => r.value))
  
  const s2 = sum * sum
  const w2 = width * width
  
  return Math.max(
    (w2 * rowMax) / s2,
    s2 / (w2 * rowMin)
  )
}

function layoutRow(row, x, y, width, height, isVertical) {
  const rowSum = row.reduce((acc, r) => acc + r.value, 0)
  let offset = 0
  
  return row.map((item) => {
    const ratio = item.value / rowSum
    let rect
    
    if (isVertical) {
      const h = height * ratio
      rect = { x, y: y + offset, width, height: h, ...item }
      offset += h
    } else {
      const w = width * ratio
      rect = { x: x + offset, y, width: w, height, ...item }
      offset += w
    }
    
    return rect
  })
}

function treemapSquarify(data, x, y, width, height) {
  const totalValue = data.reduce((acc, d) => acc + d.value, 0)
  const normalizedData = data.map(d => ({
    ...d,
    value: (d.value / totalValue) * width * height
  }))
  
  const sortedData = [...normalizedData].sort((a, b) => b.value - a.value)
  
  const result = []
  let remaining = sortedData
  let currentX = x
  let currentY = y
  let currentWidth = width
  let currentHeight = height
  
  while (remaining.length > 0) {
    const isVertical = currentWidth >= currentHeight
    const side = isVertical ? currentHeight : currentWidth
    
    const row = squarify(remaining, [], side)
    const rowSum = row.reduce((acc, r) => acc + r.value, 0)
    
    let rowWidth, rowHeight
    if (isVertical) {
      rowWidth = rowSum / currentHeight
      rowHeight = currentHeight
    } else {
      rowWidth = currentWidth
      rowHeight = rowSum / currentWidth
    }
    
    const layoutRects = layoutRow(row, currentX, currentY, 
      isVertical ? rowWidth : rowWidth, 
      isVertical ? rowHeight : rowHeight, 
      isVertical)
    
    result.push(...layoutRects)
    
    if (isVertical) {
      currentX += rowWidth
      currentWidth -= rowWidth
    } else {
      currentY += rowHeight
      currentHeight -= rowHeight
    }
    
    remaining = remaining.slice(row.length)
  }
  
  return result
}

// Subscription Tile Component
const SubscriptionTile = ({ 
  subscription, 
  rect, 
  totalMonthlyCost, 
  colorIndex, 
  onClick,
  currency = 'USD'
}) => {
  const colors = PASTEL_COLORS[colorIndex % PASTEL_COLORS.length]
  
  const monthlyCost = subscription.monthlyCost
  const yearlyCost = calculateYearlyCost(monthlyCost)
  const percentage = totalMonthlyCost > 0 ? ((monthlyCost / totalMonthlyCost) * 100).toFixed(0) : 0
  
  // Determine if tile is too small for full content
  const isSmall = rect.width < 120 || rect.height < 100
  const isTiny = rect.width < 80 || rect.height < 70
  
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(amount)
  }

  // Get logo/icon for the subscription
  const getLogo = () => {
    if (subscription.serviceLogo) {
      return (
        <img 
          src={subscription.serviceLogo} 
          alt={subscription.name}
          className="w-full h-full object-contain rounded"
          onError={(e) => {
            e.target.style.display = 'none'
            e.target.nextSibling.style.display = 'flex'
          }}
        />
      )
    }
    return null
  }

  const getInitials = (name) => {
    return name
      .split(' ')
      .map(word => word[0])
      .join('')
      .toUpperCase()
      .slice(0, 2)
  }

  if (isTiny) {
    return (
      <motion.div
        className={`absolute bg-gradient-to-br ${colors.gradient} rounded-xl cursor-pointer overflow-hidden`}
        style={{
          left: rect.x,
          top: rect.y,
          width: rect.width - 4,
          height: rect.height - 4,
          margin: 2,
        }}
        onClick={() => onClick(subscription)}
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3 }}
      >
        <div className="w-full h-full flex items-center justify-center p-1">
          <div className={`w-8 h-8 rounded-lg ${colors.bg} flex items-center justify-center shadow-sm`}>
            {getLogo() || (
              <span className={`text-xs font-bold ${colors.accent}`}>
                {getInitials(subscription.name)}
              </span>
            )}
          </div>
        </div>
      </motion.div>
    )
  }

  return (
    <motion.div
      className={`absolute bg-gradient-to-br ${colors.gradient} rounded-2xl cursor-pointer overflow-hidden shadow-sm`}
      style={{
        left: rect.x,
        top: rect.y,
        width: rect.width - 6,
        height: rect.height - 6,
        margin: 3,
      }}
      onClick={() => onClick(subscription)}
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3, delay: colorIndex * 0.02 }}
    >
      <div className="w-full h-full p-3 flex flex-col">
        {/* Header: Logo and Percentage */}
        <div className="flex items-start justify-between mb-2">
          {/* Logo */}
          <div className={`${isSmall ? 'w-8 h-8' : 'w-10 h-10'} rounded-xl flex items-center justify-center overflow-hidden ${!getLogo() ? colors.bg + ' shadow-sm' : ''}`}>
            {getLogo() || (
              <span className={`${isSmall ? 'text-xs' : 'text-sm'} font-bold ${colors.accent}`}>
                {getInitials(subscription.name)}
              </span>
            )}
          </div>
          
          {/* Percentage */}
          <div className={`${colors.accent} ${isSmall ? 'text-xs' : 'text-sm'} font-semibold bg-white/60 dark:bg-black/30 px-2 py-0.5 rounded-full`}>
            {percentage}%
          </div>
        </div>
        
        {/* Center: Name and Price */}
        <div className="flex-1 flex flex-col justify-center">
          <h3 className={`${colors.text} ${isSmall ? 'text-sm' : 'text-base'} font-medium leading-tight mb-1 line-clamp-2`}>
            {subscription.name}
          </h3>
          <p className={`${colors.text} ${isSmall ? 'text-lg' : 'text-2xl'} font-bold`}>
            {formatCurrency(monthlyCost)}
          </p>
        </div>
        
        {/* Footer: Yearly cost */}
        {!isSmall && (
          <div className={`${colors.accent} text-xs opacity-70 mt-2`}>
            ~ {formatCurrency(yearlyCost)} / year
          </div>
        )}
      </div>
    </motion.div>
  )
}

// Summary Bar Component
const SummaryBar = ({ totalMonthly, totalYearly, currency = 'USD', subscriptionCount }) => {
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(amount)
  }

  return (
    <motion.div 
      className="bg-card rounded-2xl border border-border p-4 sm:p-6"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.2 }}
    >
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        {/* Total Monthly */}
        <div className="text-center sm:text-left">
          <p className="text-sm text-muted-foreground mb-1">Total / Month</p>
          <p className="text-2xl sm:text-3xl font-bold text-foreground">
            {formatCurrency(totalMonthly)}
          </p>
        </div>
        
        {/* Divider */}
        <div className="hidden sm:block w-px h-12 bg-border" />
        
        {/* Subscription Count */}
        <div className="text-center">
          <p className="text-sm text-muted-foreground mb-1">Active Subscriptions</p>
          <p className="text-2xl sm:text-3xl font-bold text-foreground">
            {subscriptionCount}
          </p>
        </div>
        
        {/* Divider */}
        <div className="hidden sm:block w-px h-12 bg-border" />
        
        {/* Yearly Projection */}
        <div className="text-center sm:text-right">
          <p className="text-sm text-muted-foreground mb-1">Yearly Projection</p>
          <p className="text-2xl sm:text-3xl font-bold text-foreground">
            {formatCurrency(totalYearly)}
          </p>
        </div>
      </div>
    </motion.div>
  )
}

// Detail Modal Component
const SubscriptionDetailModal = ({ subscription, onClose, onCancel, currency = 'USD' }) => {
  if (!subscription) return null

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(amount)
  }

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A'
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  const getBillingCycleLabel = (cycle) => {
    const labels = {
      weekly: 'Weekly',
      monthly: 'Monthly',
      quarterly: 'Quarterly',
      yearly: 'Yearly',
      lifetime: 'Lifetime'
    }
    return labels[cycle] || cycle
  }

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 bg-black/40 dark:bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      >
        <motion.div
          className="bg-white dark:bg-gray-800 rounded-3xl shadow-2xl max-w-md w-full overflow-hidden"
          initial={{ scale: 0.9, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 20 }}
          transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-700 dark:to-gray-800 p-6 border-b border-gray-100 dark:border-gray-700">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-4">
                <div className={`w-16 h-16 rounded-2xl flex items-center justify-center overflow-hidden ${!subscription.serviceLogo ? 'bg-white dark:bg-gray-600 shadow-sm' : ''}`}>
                  {subscription.serviceLogo ? (
                    <img 
                      src={subscription.serviceLogo} 
                      alt={subscription.name}
                      className="w-14 h-14 object-contain"
                    />
                  ) : (
                    <span className="text-xl font-bold text-gray-400 dark:text-gray-300">
                      {subscription.name.slice(0, 2).toUpperCase()}
                    </span>
                  )}
                </div>
                <div>
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white">{subscription.name}</h2>
                  <p className="text-sm text-gray-500 dark:text-gray-400">{subscription.category || 'Subscription'}</p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-2 hover:bg-white dark:hover:bg-gray-600 rounded-xl transition-colors"
              >
                <X size={20} className="text-gray-400 dark:text-gray-300" />
              </button>
            </div>
            
            {/* Price display */}
            <div className="mt-6 text-center">
              <p className="text-4xl font-bold text-gray-900 dark:text-white">
                {formatCurrency(subscription.monthlyCost)}
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">per month</p>
            </div>
          </div>
          
          {/* Details */}
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between py-3 border-b border-gray-100 dark:border-gray-700">
              <div className="flex items-center gap-3">
                <RefreshCw size={18} className="text-gray-400 dark:text-gray-500" />
                <span className="text-gray-600 dark:text-gray-300">Billing Cycle</span>
              </div>
              <span className="font-medium text-gray-900 dark:text-white">
                {getBillingCycleLabel(subscription.billingCycle)}
              </span>
            </div>
            
            <div className="flex items-center justify-between py-3 border-b border-gray-100 dark:border-gray-700">
              <div className="flex items-center gap-3">
                <Calendar size={18} className="text-gray-400 dark:text-gray-500" />
                <span className="text-gray-600 dark:text-gray-300">Next Renewal</span>
              </div>
              <span className="font-medium text-gray-900 dark:text-white">
                {formatDate(subscription.nextBillingDate)}
              </span>
            </div>
            
            <div className="flex items-center justify-between py-3 border-b border-gray-100 dark:border-gray-700">
              <div className="flex items-center gap-3">
                <CreditCard size={18} className="text-gray-400 dark:text-gray-500" />
                <span className="text-gray-600 dark:text-gray-300">Yearly Cost</span>
              </div>
              <span className="font-medium text-gray-900 dark:text-white">
                {formatCurrency(subscription.monthlyCost * 12)}
              </span>
            </div>
            
            {subscription.startDate && (
              <div className="flex items-center justify-between py-3 border-b border-gray-100 dark:border-gray-700">
                <div className="flex items-center gap-3">
                  <Calendar size={18} className="text-gray-400 dark:text-gray-500" />
                  <span className="text-gray-600 dark:text-gray-300">Started</span>
                </div>
                <span className="font-medium text-gray-900 dark:text-white">
                  {formatDate(subscription.startDate)}
                </span>
              </div>
            )}
          </div>
          
          {/* Actions */}
          <div className="p-6 pt-2 space-y-3">
            {subscription.serviceUrl && (
              <a
                href={subscription.serviceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 w-full py-3 bg-gray-900 hover:bg-gray-800 dark:bg-white dark:hover:bg-gray-100 text-white dark:text-gray-900 font-medium rounded-xl transition-colors"
              >
                <ExternalLink size={18} />
                Manage Subscription
              </a>
            )}
            
            <button
              onClick={() => onCancel && onCancel(subscription)}
              className="flex items-center justify-center gap-2 w-full py-3 bg-red-50 hover:bg-red-100 dark:bg-red-900/30 dark:hover:bg-red-900/50 text-red-600 dark:text-red-400 font-medium rounded-xl transition-colors"
            >
              <Trash2 size={18} />
              Cancel Subscription
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}

// Main Treemap Component
const SubscriptionTreemap = ({ 
  subscriptions = [], 
  onCancelSubscription,
  currency = 'USD',
  currentMonth = null,
  doesSubscriptionMatchDate = null
}) => {
  const containerRef = useRef(null)
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 })
  const [selectedSubscription, setSelectedSubscription] = useState(null)
  const [tiles, setTiles] = useState([])

  // Filter subscriptions based on current month if provided
  const filteredSubscriptions = useMemo(() => {
    if (!currentMonth || !doesSubscriptionMatchDate) {
      // No month filter, return all active subscriptions
      return subscriptions.filter(sub => sub.status === 'active')
    }

    // Filter subscriptions that appear in the current month
    const monthStart = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1)
    const monthEnd = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0)
    const daysInMonth = monthEnd.getDate()

    return subscriptions.filter(sub => {
      if (sub.status !== 'active') return false
      
      // Check if this subscription appears on any day in the month
      for (let day = 1; day <= daysInMonth; day++) {
        const dateToCheck = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day)
        if (doesSubscriptionMatchDate(sub, dateToCheck)) {
          return true
        }
      }
      return false
    })
  }, [subscriptions, currentMonth, doesSubscriptionMatchDate])

  // Process subscriptions to get normalized monthly costs
  const processedSubscriptions = useMemo(() => {
    return filteredSubscriptions
      .map((sub, index) => {
        const amount = sub.cost?.amount || sub.amount || 0
        const cycle = sub.billingCycle || 'monthly'
        const monthlyCost = normalizeToMonthlyCost(amount, cycle)
        
        return {
          id: sub._id || sub.id || index,
          name: sub.serviceName || sub.service?.name || sub.name || 'Unknown',
          serviceLogo: sub.serviceLogo || sub.service?.logo || sub.logo,
          monthlyCost,
          billingCycle: cycle,
          nextBillingDate: sub.nextBillingDate,
          startDate: sub.startDate,
          serviceUrl: sub.serviceUrl || sub.paymentUrl,
          category: sub.category?.name || sub.service?.category || sub.category,
          status: sub.status,
          originalData: sub,
          value: monthlyCost
        }
      })
      .filter(sub => sub.monthlyCost > 0)
      .sort((a, b) => b.monthlyCost - a.monthlyCost)
  }, [filteredSubscriptions])

  // Calculate totals
  const totalMonthlyCost = useMemo(() => {
    return processedSubscriptions.reduce((sum, sub) => sum + sub.monthlyCost, 0)
  }, [processedSubscriptions])

  const totalYearlyCost = useMemo(() => {
    return totalMonthlyCost * 12
  }, [totalMonthlyCost])

  // Update dimensions on resize
  useEffect(() => {
    const updateDimensions = () => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect()
        const style = window.getComputedStyle(containerRef.current)
        const paddingX = parseFloat(style.paddingLeft || '0') + parseFloat(style.paddingRight || '0')
        // Subtract a small buffer to prevent edge overflow from tile margins
        const contentWidth = Math.max(0, rect.width - paddingX - 4)
        // Calculate height based on content width
        setDimensions({
          width: contentWidth,
          height: Math.max(280, Math.min(420, contentWidth * 0.5))
        })
      }
    }

    updateDimensions()
    
    const resizeObserver = new ResizeObserver(updateDimensions)
    if (containerRef.current) {
      resizeObserver.observe(containerRef.current)
    }

    window.addEventListener('resize', updateDimensions)
    
    return () => {
      resizeObserver.disconnect()
      window.removeEventListener('resize', updateDimensions)
    }
  }, [])

  // Calculate treemap layout
  useEffect(() => {
    if (dimensions.width > 0 && dimensions.height > 0 && processedSubscriptions.length > 0) {
      const layout = treemapSquarify(
        processedSubscriptions,
        0,
        0,
        dimensions.width,
        dimensions.height
      )
      setTiles(layout)
    }
  }, [dimensions, processedSubscriptions])

  const handleTileClick = useCallback((subscription) => {
    setSelectedSubscription(subscription)
  }, [])

  const handleCloseModal = useCallback(() => {
    setSelectedSubscription(null)
  }, [])

  const handleCancelSubscription = useCallback((subscription) => {
    setSelectedSubscription(null)
    if (onCancelSubscription) {
      onCancelSubscription(subscription.originalData)
    }
  }, [onCancelSubscription])

  // Format current month for display
  const monthLabel = currentMonth 
    ? currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    : 'All Time'

  if (processedSubscriptions.length === 0) {
    return (
      <div className="space-y-6">
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 p-12 text-center">
          <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center">
            <CreditCard size={32} className="text-gray-400 dark:text-gray-500" />
          </div>
          <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">No Subscriptions This Month</h3>
          <p className="text-gray-500 dark:text-gray-400">No subscriptions are billing in {monthLabel}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Treemap Container */}
      <motion.div
        ref={containerRef}
        className="bg-card rounded-2xl border border-border p-4 sm:p-6 overflow-hidden"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <div 
          className="relative mx-auto"
          style={{ 
            width: dimensions.width || '100%',
            height: dimensions.height || 400 
          }}
        >
          {tiles.map((tile, index) => (
            <SubscriptionTile
              key={tile.id}
              subscription={tile}
              rect={tile}
              totalMonthlyCost={totalMonthlyCost}
              colorIndex={index}
              onClick={handleTileClick}
              currency={currency}
            />
          ))}
        </div>
      </motion.div>

      {/* Summary Bar */}
      <SummaryBar
        totalMonthly={totalMonthlyCost}
        totalYearly={totalYearlyCost}
        currency={currency}
        subscriptionCount={processedSubscriptions.length}
      />

      {/* Detail Modal */}
      {selectedSubscription && (
        <SubscriptionDetailModal
          subscription={selectedSubscription}
          onClose={handleCloseModal}
          onCancel={handleCancelSubscription}
          currency={currency}
        />
      )}
    </div>
  )
}

export default SubscriptionTreemap
export { SubscriptionTile, SummaryBar, SubscriptionDetailModal }
