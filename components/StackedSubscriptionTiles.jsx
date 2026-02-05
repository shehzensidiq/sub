'use client'

import { motion, AnimatePresence } from 'framer-motion'
import { useState } from 'react'

/**
 * ServiceIcon component to display subscription service icons
 * Handles icon loading, fallback, and visual states
 */
export const ServiceIcon = ({ service, size = 32, isPaused = false, className = "" }) => {
  const [iconSrc, setIconSrc] = useState(() => {
    if (service?.icon) {
      // Handle data URLs (base64), http URLs, and https URLs
      if (service.icon.startsWith('data:') || service.icon.startsWith('http://') || service.icon.startsWith('https://')) {
        return service.icon
      }
      return `https://cdn.simpleicons.org/${service.icon}`
    }
    return ''
  })
  const [hasError, setHasError] = useState(false)

  // Generate a consistent color based on service name
  const getServiceColor = (serviceName) => {
    if (!serviceName) return '#6B7280'
    
    const colors = [
      '#EF4444', '#F97316', '#F59E0B', '#EAB308', '#84CC16',
      '#22C55E', '#10B981', '#14B8A6', '#06B6D4', '#0EA5E9',
      '#3B82F6', '#6366F1', '#8B5CF6', '#A855F7', '#D946EF',
      '#EC4899', '#F43F5E'
    ]
    
    let hash = 0
    for (let i = 0; i < serviceName.length; i++) {
      hash = serviceName.charCodeAt(i) + ((hash << 5) - hash)
    }
    
    return colors[Math.abs(hash) % colors.length]
  }

  if (hasError || !service?.icon || !iconSrc) {
    return (
      <div 
        className={`flex items-center justify-center text-white font-bold rounded-full ${isPaused ? 'opacity-40 grayscale' : ''} ${className}`}
        style={{ 
          width: size, 
          height: size, 
          backgroundColor: service?.color || getServiceColor(service?.name),
          fontSize: Math.max(12, size * 0.5)
        }}
      >
        {service?.name?.charAt(0).toUpperCase() || '?'}
      </div>
    )
  }

  return (
    <div 
      className={`service-icon-wrapper ${isPaused ? 'opacity-40 grayscale' : ''} ${className}`}
      style={{ 
        width: size, 
        height: size
      }}
    >
      <img
        src={iconSrc}
        alt={service?.name || 'Service'}
        className="object-contain w-full h-full"
        style={{ 
          width: size, 
          height: size
        }}
        onError={() => setHasError(true)}
      />
    </div>
  )
}

/**
 * StackedSubscriptionTiles component
 * Displays subscription icons in a stacked/overlapping layout with hover interactions
 */
export default function StackedSubscriptionTiles({ 
  subscriptions = [], 
  maxVisible = 3,
  size = 40,
  onTileClick,
  showDetails = false,
  compact = false
}) {
  const [isHovered, setIsHovered] = useState(false)
  
  const visibleSubscriptions = subscriptions.slice(0, maxVisible)
  const remainingCount = Math.max(0, subscriptions.length - maxVisible)
  const hasMultiple = subscriptions.length > 1
  
  // Calculate stacking offset based on size and number of items
  const stackOffset = compact ? size * 0.6 : size * 0.8
  const totalWidth = stackOffset * (visibleSubscriptions.length - 1) + size
  
  return (
    <div 
      className="relative flex items-center justify-center"
      style={{ 
        width: totalWidth,
        height: size,
        margin: '0 auto'
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Stacked tiles */}
      <AnimatePresence mode="popLayout">
        {visibleSubscriptions.map((subscription, index) => {
          const isPaused = subscription.status === 'paused'
          const isCanceled = subscription.status === 'canceled'
          const zIndex = visibleSubscriptions.length - index
          
          return (
            <motion.div
              key={subscription._id || subscription.id || index}
              className="absolute subscription-tile"
              initial={{ 
                opacity: 0, 
                scale: 0.5,
                x: index * stackOffset
              }}
              animate={{ 
                opacity: 1, 
                scale: isHovered ? 1.05 : 1,
                x: index * stackOffset,
                y: 0
              }}
              exit={{ 
                opacity: 0, 
                scale: 0.5 
              }}
              transition={{
                type: "spring",
                stiffness: 300,
                damping: 25,
                delay: index * 0.05
              }}
              whileHover={{ 
                scale: 1.1,
                y: -2,
                zIndex: 50,
                transition: { duration: 0 }
              }}
              whileTap={{ scale: 0.95 }}
              onClick={(e) => {
                e.stopPropagation()
                onTileClick?.(subscription)
              }}
              style={{
                left: 0,
                zIndex: zIndex,
                cursor: 'pointer'
              }}
            >
              {/* Tile wrapper without border */}
              <div 
                className="subscription-tile-wrapper transition-all duration-200"
                style={{
                  width: size,
                  height: size,
                  filter: isHovered 
                    ? 'drop-shadow(0 4px 8px rgba(0, 0, 0, 0.3))' 
                    : 'drop-shadow(0 2px 4px rgba(0, 0, 0, 0.2))',
                }}
              >
                <ServiceIcon 
                  service={subscription.service} 
                  size={size} 
                  isPaused={isPaused}
                />
                
                {/* Status indicators */}
                {isPaused && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div style={{ width: size * 0.5, height: size * 0.5 }} className="bg-yellow-500 rounded-full flex items-center justify-center">
                      <svg width={size * 0.3} height={size * 0.3} viewBox="0 0 24 24" fill="white">
                        <rect x="6" y="4" width="4" height="16" />
                        <rect x="14" y="4" width="4" height="16" />
                      </svg>
                    </div>
                  </div>
                )}
                
                {isCanceled && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <svg width={size * 0.6} height={size * 0.6} viewBox="0 0 24 24" fill="none" stroke="#EF4444" strokeWidth="3">
                      <line x1="18" y1="6" x2="6" y2="18" />
                      <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                  </div>
                )}
              </div>
            </motion.div>
          )
        })}
      </AnimatePresence>
      
      {/* Overflow counter */}
      {remainingCount > 0 && (
        <motion.div
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          className="absolute rounded-full bg-primary text-primary-foreground font-bold flex items-center justify-center border-2 border-white shadow-lg"
          style={{
            width: size * 0.7,
            height: size * 0.7,
            fontSize: size * 0.3,
            left: visibleSubscriptions.length * stackOffset,
            zIndex: 0
          }}
        >
          +{remainingCount}
        </motion.div>
      )}
    </div>
  )
}

/**
 * SubscriptionDetailCard component
 * Shows detailed information about subscriptions on hover/tap
 */
export function SubscriptionDetailCard({ 
  subscriptions = [], 
  date,
  position = 'top',
  onEditSubscription 
}) {
  const formatCurrency = (cost) => {
    if (typeof cost === 'object') {
      return cost?.amount?.toFixed(2) || '0.00'
    }
    return typeof cost === 'number' ? cost.toFixed(2) : '0.00'
  }

  const formatDate = (dateStr) => {
    if (!dateStr) return ''
    const date = new Date(dateStr)
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  }

  const positionClasses = {
    top: 'bottom-full mb-2',
    bottom: 'top-full mt-2',
    left: 'right-full mr-2',
    right: 'left-full ml-2'
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 10, scale: 0.95 }}
      transition={{ 
        type: "spring",
        stiffness: 400,
        damping: 30
      }}
      className="absolute z-[200] bg-card border border-border rounded-xl shadow-2xl p-3 backdrop-blur-sm"
      style={{
        boxShadow: '0 20px 60px rgba(0, 0, 0, 0.4), 0 4px 12px rgba(0, 0, 0, 0.3)',
        bottom: 'calc(100% + 8px)',
        left: '0',
        minWidth: '180px',
        maxWidth: '220px'
      }}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Card header */}
      {date && (
        <div className="text-xs font-semibold text-muted-foreground mb-3 pb-2 border-b border-border">
          {formatDate(date)}
        </div>
      )}
      
      {/* Subscription list */}
      <div className="space-y-3">
        {subscriptions.map((subscription, index) => {
          const isPaused = subscription.status === 'paused'
          const isCanceled = subscription.status === 'canceled'
          
          return (
            <motion.div
              key={subscription._id || subscription.id || index}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
              className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-accent/50 transition-colors"
            >
              {/* Icon */}
              <ServiceIcon 
                service={subscription.service} 
                size={28} 
                isPaused={isPaused}
              />
              
              {/* Details */}
              <div className="flex-1">
                <p className={`font-medium text-sm whitespace-nowrap ${isPaused ? 'text-muted-foreground line-through' : ''}`}>
                  {subscription.service.name}
                  {isCanceled && (
                    <span className="ml-1.5 text-[10px] px-1 py-0.5 bg-red-500/10 text-red-500 rounded">
                      ✕
                    </span>
                  )}
                  {subscription.billingCycle === 'trial' && subscription.trial?.isTrialActive && (
                    <span className="ml-1.5 text-[10px] px-1.5 py-0.5 bg-purple-500/10 text-purple-500 rounded font-medium">
                      Trial
                    </span>
                  )}
                </p>
                <p className={`text-xs font-bold ${isPaused ? 'text-muted-foreground' : 'text-primary'}`}>
                  ${formatCurrency(subscription.cost)}
                  <span className="font-normal text-muted-foreground ml-1">
                    {subscription.billingCycle === 'trial' 
                      ? `${subscription.trial?.trialDuration || 7} days` 
                      : subscription.billingCycle}
                  </span>
                </p>
                {isCanceled && subscription.canceledAt && (
                  <p className="text-[10px] text-red-400 whitespace-nowrap">
                    Canceled: {formatDate(subscription.canceledAt)}
                  </p>
                )}
              </div>
            </motion.div>
          )
        })}
      </div>
      
      {/* Total */}
      {subscriptions.length > 1 && (
        <div className="mt-2 pt-2 border-t border-border flex items-center justify-between">
          <span className="text-[10px] text-muted-foreground">Total</span>
          <span className="text-xs font-bold">
            ${subscriptions.reduce((sum, sub) => {
              const cost = typeof sub.cost === 'object' ? sub.cost?.amount || 0 : sub.cost || 0
              return sum + cost
            }, 0).toFixed(2)}
          </span>
        </div>
      )}
    </motion.div>
  )
}
