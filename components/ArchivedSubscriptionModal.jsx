'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Calendar, DollarSign, Tag, Clock, TrendingUp, CreditCard } from 'lucide-react'
import { ServiceIcon } from './StackedSubscriptionTiles'
import { calculateSubscriptionDuration, formatBillingDate } from '@/lib/dateUtils'

/**
 * ArchivedSubscriptionModal
 * Modal to display detailed information about an archived/cancelled subscription
 * Shows: total amount spent, duration active, category, cost, start and cancel dates
 */
export default function ArchivedSubscriptionModal({ 
  isOpen, 
  onClose, 
  subscription 
}) {
  const [paymentHistory, setPaymentHistory] = useState([])
  const [totalSpent, setTotalSpent] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (isOpen && subscription?._id) {
      fetchPaymentHistory()
    }
  }, [isOpen, subscription])

  const fetchPaymentHistory = async () => {
    try {
      setLoading(true)
      setError(null)
      
      const response = await fetch(`/api/payments?subscriptionId=${subscription._id}`)
      const data = await response.json()
      
      if (data.success) {
        setPaymentHistory(data.payments || [])
        
        // Calculate total spent from completed payments
        const completedPayments = (data.payments || []).filter(payment => payment.status === 'completed')
        const totalFromPayments = completedPayments.reduce((sum, payment) => sum + payment.amount, 0)
        
        // If no payment records exist, the user still paid for the initial subscription
        // Use the subscription cost as the minimum amount spent
        const subscriptionCost = typeof subscription.cost === 'object' 
          ? subscription.cost?.amount || 0 
          : subscription.cost || 0
        
        const total = totalFromPayments > 0 ? totalFromPayments : subscriptionCost
        setTotalSpent(total)
      } else {
        setError(data.message || 'Failed to fetch payment history')
      }
    } catch (err) {
      console.error('Error fetching payment history:', err)
      setError('Failed to load payment history')
    } finally {
      setLoading(false)
    }
  }

  if (!subscription) return null

  // Calculate duration
  const duration = calculateSubscriptionDuration(
    subscription.startDate, 
    subscription.cancelEffectiveDate || subscription.canceledAt || new Date()
  )

  // Calculate cost
  const cost = typeof subscription.cost === 'object' 
    ? subscription.cost?.amount || 0 
    : subscription.cost || 0

  // Calculate number of billing cycles
  // If subscription was cancelled before renewal, it's still 1 cycle (initial subscription)
  const completedPaymentsCount = paymentHistory.filter(p => p.status === 'completed').length
  const cyclesCount = Math.max(1, completedPaymentsCount)

  return (
    <AnimatePresence>
      {isOpen && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div 
            className="bg-card border border-border rounded-2xl shadow-2xl w-full max-w-xl max-h-[85vh] overflow-hidden"
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 20 }}
            onClick={e => e.stopPropagation()}
          >
            {/* Header */}
            <div className="relative bg-gradient-to-r from-red-500/10 to-orange-500/10 border-b border-border p-5">
              <button
                onClick={onClose}
                className="absolute top-3 right-3 p-1.5 rounded-full hover:bg-muted transition-colors"
              >
                <X size={18} />
              </button>
              
              <div className="flex items-center gap-3">
                <ServiceIcon service={subscription.service} size={40} />
                <div className="flex-1">
                  <h2 className="text-xl font-bold text-foreground">
                    {subscription.service?.name || subscription.serviceName}
                  </h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Archived Subscription Details
                  </p>
                </div>
              </div>
            </div>

            {/* Content */}
            <div className="overflow-y-auto max-h-[calc(85vh-130px)]">
              <div className="p-5 space-y-4">
                {/* Total Spent Card */}
                <motion.div 
                  className="bg-gradient-to-br from-green-500/10 to-emerald-500/10 border border-green-500/20 rounded-xl p-4"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                >
                  <div className="flex items-center gap-2 mb-2">
                    <div className="p-1.5 bg-green-500/20 rounded-lg">
                      <TrendingUp size={20} className="text-green-600 dark:text-green-400" />
                    </div>
                    <h3 className="text-base font-semibold text-foreground">Total Amount Spent</h3>
                  </div>
                  {loading ? (
                    <div className="animate-pulse">
                      <div className="h-8 bg-muted rounded w-28"></div>
                    </div>
                  ) : error ? (
                    <p className="text-sm text-red-500">{error}</p>
                  ) : (
                    <>
                      <p className="text-3xl font-bold text-green-600 dark:text-green-400">
                        ${totalSpent.toFixed(2)}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        Over {cyclesCount} billing cycle{cyclesCount !== 1 ? 's' : ''}
                      </p>
                    </>
                  )}
                </motion.div>

                {/* Info Grid */}
                <div className="grid grid-cols-2 gap-3">
                  {/* Duration */}
                  <motion.div 
                    className="bg-muted/50 rounded-lg p-3"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                  >
                    <div className="flex items-center gap-2 mb-1.5">
                      <Clock size={16} className="text-blue-500" />
                      <h4 className="text-sm font-semibold text-foreground">Duration</h4>
                    </div>
                    <p className="text-lg font-bold text-foreground">{duration.duration}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {duration.days} days
                    </p>
                  </motion.div>

                  {/* Cost per Cycle */}
                  <motion.div 
                    className="bg-muted/50 rounded-lg p-3"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.25 }}
                  >
                    <div className="flex items-center gap-2 mb-1.5">
                      <DollarSign size={16} className="text-purple-500" />
                      <h4 className="text-sm font-semibold text-foreground">Cost/Cycle</h4>
                    </div>
                    <p className="text-lg font-bold text-foreground">${cost.toFixed(2)}</p>
                    <p className="text-xs text-muted-foreground mt-0.5 capitalize">
                      {subscription.billingCycle}
                    </p>
                  </motion.div>

                  {/* Category */}
                  <motion.div 
                    className="bg-muted/50 rounded-lg p-3"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                  >
                    <div className="flex items-center gap-2 mb-1.5">
                      <Tag size={16} className="text-orange-500" />
                      <h4 className="text-sm font-semibold text-foreground">Category</h4>
                    </div>
                    <p className="text-base font-medium text-foreground capitalize">
                      {subscription.service?.category || subscription.category || 'Uncategorized'}
                    </p>
                  </motion.div>

                  {/* Billing Cycles */}
                  <motion.div 
                    className="bg-muted/50 rounded-lg p-3"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.35 }}
                  >
                    <div className="flex items-center gap-2 mb-1.5">
                      <CreditCard size={16} className="text-cyan-500" />
                      <h4 className="text-sm font-semibold text-foreground">Cycles</h4>
                    </div>
                    <p className="text-lg font-bold text-foreground">{cyclesCount}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Payments
                    </p>
                  </motion.div>
                </div>

                {/* Dates Section */}
                <motion.div 
                  className="border border-border rounded-lg p-4 space-y-3"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 }}
                >
                  <h3 className="text-base font-semibold text-foreground flex items-center gap-2">
                    <Calendar size={16} />
                    Important Dates
                  </h3>
                  
                  <div className="space-y-2">
                    <div className="flex justify-between items-center py-1.5 border-b border-border">
                      <span className="text-xs text-muted-foreground">Started On</span>
                      <span className="text-xs font-medium text-foreground">
                        {subscription.startDate 
                          ? formatBillingDate(subscription.startDate, 'MMM d, yyyy')
                          : 'N/A'}
                      </span>
                    </div>
                    
                    <div className="flex justify-between items-center py-1.5">
                      <span className="text-xs text-muted-foreground">Cancelled On</span>
                      <span className="text-xs font-medium text-red-600 dark:text-red-400">
                        {subscription.cancelEffectiveDate 
                          ? formatBillingDate(subscription.cancelEffectiveDate, 'MMM d, yyyy')
                          : subscription.canceledAt
                            ? formatBillingDate(subscription.canceledAt, 'MMM d, yyyy')
                            : 'N/A'}
                      </span>
                    </div>
                  </div>
                </motion.div>

                {/* Payment History */}
                {!loading && paymentHistory.length > 0 && (
                  <motion.div 
                    className="border border-border rounded-lg p-4"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.5 }}
                  >
                    <h3 className="text-base font-semibold text-foreground mb-3 flex items-center gap-2">
                      <CreditCard size={16} />
                      Payment History
                    </h3>
                    
                    <div className="max-h-48 overflow-y-auto space-y-1.5">
                      {paymentHistory.map((payment, index) => (
                        <div 
                          key={payment._id || index}
                          className="flex justify-between items-center py-1.5 px-2.5 bg-muted/30 rounded hover:bg-muted/50 transition-colors"
                        >
                          <div>
                            <p className="text-xs font-medium">
                              {formatBillingDate(payment.paymentDate, 'MMM d, yyyy')}
                            </p>
                            <p className="text-[10px] text-muted-foreground capitalize">
                              {payment.status}
                            </p>
                          </div>
                          <p className={`text-xs font-semibold ${
                            payment.status === 'completed' 
                              ? 'text-green-600 dark:text-green-400' 
                              : 'text-muted-foreground'
                          }`}>
                            ${payment.amount.toFixed(2)}
                          </p>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
