'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, X, DollarSign, TrendingUp, Clock, Users, Filter, Sun, Moon, Search, ArrowUp, ArrowDown, Calendar, List, BarChart3, Settings, CreditCard, Bell, Menu, ChevronLeft, Home, Archive, User, LogOut, CheckCircle, AlertCircle, Pause, Play, LayoutGrid, Trash2 } from 'lucide-react'
import Link from 'next/link'
import { useAuth } from '@/lib/context/AuthContext'
import { ProtectedRoute } from '@/lib/components/ProtectedRoute'
import AppLayout from '@/components/AppLayout'
import StackedSubscriptionTiles, { ServiceIcon, SubscriptionDetailCard } from '@/components/StackedSubscriptionTiles'
import SubscriptionTreemap from '@/components/SubscriptionTreemap'
import ArchivedSubscriptionModal from '@/components/ArchivedSubscriptionModal'
import SmartServiceInput from '@/components/SmartServiceInput'
import { 
  doesSubscriptionMatchCalendarDate,
  getSubscriptionDateType,
  calculateMonthlyCost,
  calculateAnnualCost,
  formatBillingDate,
  getBillingStatus,
  getDaysUntilBilling,
  isSameBillingDate,
  parseDate,
  sortSubscriptionsByBillingDate,
  getMonthNavigationBounds,
  isMonthInNavigationRange,
  getRelativeMonthPosition,
  getMonthAbbreviation
} from '@/lib/dateUtils'

// Mock subscription data for dashboard display
const MOCK_SUBSCRIPTIONS = [
  {
    id: '1',
    service: { id: 'netflix', name: 'Netflix', icon: 'netflix', color: '#E50914', category: 'Entertainment' },
    cost: 15.99,
    date: '2025-09-15',
    billingCycle: 'monthly',
    tags: ['entertainment']
  },
  {
    id: '2', 
    service: { id: 'spotify', name: 'Spotify', icon: 'spotify', color: '#1DB954', category: 'Entertainment' },
    cost: 9.99,
    date: '2025-09-10',
    billingCycle: 'monthly',
    tags: ['music']
  },
  {
    id: '3',
    service: { id: 'adobe', name: 'Adobe Creative', icon: 'adobe', color: '#FF0000', category: 'Productivity' },
    cost: 52.99,
    date: '2025-09-15',
    billingCycle: 'monthly',
    tags: ['design', 'work']
  },
  {
    id: '4',
    service: { id: 'github', name: 'GitHub Pro', icon: 'github', color: '#181717', category: 'Development' },
    cost: 4.00,
    date: '2025-09-25',
    billingCycle: 'monthly',
    tags: ['development']
  },
  {
    id: '5',
    service: { id: 'notion', name: 'Notion', icon: 'notion', color: '#000000', category: 'Productivity' },
    cost: 8.00,
    date: '2025-09-08',
    billingCycle: 'monthly',
    tags: ['productivity']
  },
  {
    id: '6',
    service: { id: 'figma', name: 'Figma', icon: 'figma', color: '#F24E1E', category: 'Design' },
    cost: 12.00,
    date: '2025-09-12',
    billingCycle: 'monthly',
    tags: ['design']
  },
  {
    id: '7',
    service: { id: 'dropbox', name: 'Dropbox', icon: 'dropbox', color: '#0061FF', category: 'Storage' },
    cost: 11.99,
    date: '2025-09-12',
    billingCycle: 'monthly',
    tags: ['storage']
  },
  {
    id: '8',
    service: { id: 'slack', name: 'Slack Pro', icon: 'slack', color: '#4A154B', category: 'Communication' },
    cost: 7.25,
    date: '2025-09-22',
    billingCycle: 'monthly',
    tags: ['work', 'communication']
  },
  {
    id: '9',
    service: { id: 'zoom', name: 'Zoom Pro', icon: 'zoom', color: '#2D8CFF', category: 'Communication' },
    cost: 14.99,
    date: '2025-09-10',
    billingCycle: 'monthly',
    tags: ['meetings']
  },
  {
    id: '10',
    service: { id: 'canva', name: 'Canva Pro', icon: 'canva', color: '#00C4CC', category: 'Design' },
    cost: 12.99,
    date: '2025-09-16',
    billingCycle: 'monthly',
    tags: ['design']
  },
  {
    id: '11',
    service: { id: 'trello', name: 'Trello Gold', icon: 'trello', color: '#0079BF', category: 'Productivity' },
    cost: 5.00,
    date: '2025-09-22',
    billingCycle: 'monthly',
    tags: ['productivity', 'project-management']
  },
  {
    id: '12',
    service: { id: 'discord', name: 'Discord Nitro', icon: 'discord', color: '#5865F2', category: 'Communication' },
    cost: 9.99,
    date: '2025-09-15',
    billingCycle: 'monthly',
    tags: ['gaming', 'communication']
  },
  {
    id: '13',
    service: { id: 'youtube', name: 'YouTube Premium', icon: 'youtube', color: '#FF0000', category: 'Entertainment' },
    cost: 11.99,
    date: '2025-09-08',
    billingCycle: 'monthly',
    tags: ['entertainment', 'music']
  },
  {
    id: '14',
    service: { id: 'icloud', name: 'iCloud+', icon: 'icloud', color: '#007AFF', category: 'Storage' },
    cost: 2.99,
    date: '2025-09-25',
    billingCycle: 'monthly',
    tags: ['storage', 'backup']
  }
]

// Simplified utility functions for mock data
const getSubscriptionStatus = (date) => {
  return getBillingStatus(date, new Date())
}

// Using the imported function from dateUtils
const doesSubscriptionMatchDate = doesSubscriptionMatchCalendarDate;

const getStatusColor = (status) => {
  switch (status) {
    case 'overdue': return 'border-red-500 bg-red-500/10'
    case 'due-soon': return 'border-yellow-500 bg-yellow-500/10'
    case 'upcoming': return 'border-blue-500 bg-blue-500/10'
    default: return 'border-border'
  }
}

// Using the imported function from dateUtils
const getMonthlyCost = calculateMonthlyCost;

// Using the imported function from dateUtils
const getAnnualCost = calculateAnnualCost;

// Essential UI components
// ServiceIcon is now imported from StackedSubscriptionTiles component

const Toast = ({ message, type, onClose }) => {
  useEffect(() => {
    const timer = setTimeout(onClose, 4000)
    return () => clearTimeout(timer)
  }, [onClose])

  const colors = {
    success: 'bg-green-600',
    error: 'bg-red-600',
    info: 'bg-blue-600',
    warning: 'bg-yellow-600'
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 50, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 50, scale: 0.9 }}
      className={`fixed bottom-4 right-4 ${colors[type] || colors.info} text-white px-6 py-4 rounded-xl shadow-xl z-50 max-w-sm`}
    >
      <div className="flex items-center gap-3">
        <span className="flex-1">{message}</span>
        <button onClick={onClose} className="hover:text-gray-200 transition-colors">
          <X size={16} />
        </button>
      </div>
    </motion.div>
  )
}

// Simplified calendar components

const CalendarCell = ({ dateObj, subscriptions, onClick, globalSearchTerm = '', selectedCategory = 'all', onEditSubscription }) => {
  const { date, day, isCurrentMonth, isEmpty, isToday } = dateObj
  const [showHover, setShowHover] = useState(false)
  const [tileSize, setTileSize] = useState(28) // Default desktop size
  
  // Update tile size based on window width
  useEffect(() => {
    const updateSize = () => {
      if (window.innerWidth < 640) {
        setTileSize(20)
      } else if (window.innerWidth < 768) {
        setTileSize(24)
      } else {
        setTileSize(28)
      }
    }
    
    updateSize()
    window.addEventListener('resize', updateSize)
    return () => window.removeEventListener('resize', updateSize)
  }, [])
  
  if (isEmpty || !isCurrentMonth) {
    return <div className="calendar-cell-empty" />
  }
  
  // Filter subscriptions for this date and apply global filters
  let daySubscriptions = subscriptions.filter(sub => doesSubscriptionMatchDate(sub, date))
  
  // Debug logging for today's date
  if (isToday && subscriptions.length > 0) {
    console.log('🔍 Today\'s Date Debug:', {
      targetDate: date,
      isToday,
      totalSubscriptions: subscriptions.length,
      matchedSubscriptions: daySubscriptions.length,
      subscriptionDetails: subscriptions.map(sub => ({
        name: sub.service?.name,
        nextBillingDate: sub.nextBillingDate,
        startDate: sub.startDate,
        date: sub.date,
        billingCycle: sub.billingCycle,
        status: sub.status
      })),
      matchedDetails: daySubscriptions.map(sub => ({
        name: sub.service?.name,
        nextBillingDate: sub.nextBillingDate
      }))
    })
  }
  
  // Apply global search filter
  if (globalSearchTerm) {
    daySubscriptions = daySubscriptions.filter(sub =>
      sub.service.name.toLowerCase().includes(globalSearchTerm.toLowerCase()) ||
      sub.service.category.toLowerCase().includes(globalSearchTerm.toLowerCase())
    )
  }
  
  // Apply global category filter
  if (selectedCategory !== 'all') {
    daySubscriptions = daySubscriptions.filter(sub =>
      sub.service.category.toLowerCase() === selectedCategory.toLowerCase()
    )
  }

  // Hide canceled and paused subscriptions from the calendar view
  daySubscriptions = daySubscriptions.filter(sub => sub.status !== 'canceled' && sub.status !== 'paused')

  const hasSubscriptions = daySubscriptions.length > 0
  const hasCanceledSubscriptions = daySubscriptions.some(sub => sub.status === 'canceled')

  const statuses = daySubscriptions.map(sub => getSubscriptionStatus(sub.date))
  const primaryStatus = statuses.includes('overdue') ? 'overdue' : 
                       statuses.includes('due-soon') ? 'due-soon' :
                       statuses.includes('upcoming') ? 'upcoming' : 'normal'
  const statusClasses = getStatusColor(primaryStatus)

  const cellContent = (
    <motion.div
      whileHover={{ scale: 1.02, y: -2, zIndex: 100 }}
      whileTap={{ scale: 0.98 }}
      layout
      className={`calendar-cell ${hasSubscriptions ? `has-subscriptions ${statusClasses}` : ''} ${isToday ? 'today-highlight' : ''} ${hasCanceledSubscriptions ? 'has-canceled' : ''} relative`}
      style={{ zIndex: showHover ? 100 : 1 }}
      onClick={() => onClick(date)}
      onMouseEnter={() => setShowHover(true)}
      onMouseLeave={() => setShowHover(false)}
    >
      {/* Day number */}
      <div className={`text-xs sm:text-sm font-medium mb-2 ${isToday ? 'text-primary font-bold' : 'text-foreground'}`}>
        {day}
        {isToday && <span className="text-xs ml-1">•</span>}
      </div>
      
      {/* Stacked subscription tiles */}
      {hasSubscriptions && (
        <div className="flex-1 flex items-center justify-center">
          <StackedSubscriptionTiles
            subscriptions={daySubscriptions}
            maxVisible={3}
            size={tileSize}
            compact={false}
            onTileClick={(subscription) => {
              // Optionally handle individual tile clicks
              console.log('Clicked subscription:', subscription.service.name)
            }}
          />
        </div>
      )}
      
      {/* Status indicator dot */}
      {hasSubscriptions && primaryStatus !== 'normal' && (
        <motion.div 
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
          className={`status-dot status-${primaryStatus}`}
        />
      )}

      {/* Enhanced Hover Card with SubscriptionDetailCard */}
      <AnimatePresence>
        {showHover && hasSubscriptions && (
          <SubscriptionDetailCard
            subscriptions={daySubscriptions}
            date={date}
            position="top"
            onEditSubscription={(subscription) => {
              setShowHover(false)
              onEditSubscription(subscription, date)
            }}
          />
        )}
      </AnimatePresence>
    </motion.div>
  )

  if (!hasSubscriptions) {
    return cellContent
  }

  return cellContent
}

const StatsCard = ({ title, value, description, icon: Icon, color, onClick, service }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ scale: 1.02, y: -4 }}
      className={`bg-card p-3 sm:p-4 rounded-xl border border-border cursor-pointer hover:border-${color}-500 hover:shadow-lg hover:shadow-${color}-500/20 transition-all duration-300`}
      onClick={onClick}
    >
      <div className="flex items-center gap-2 mb-2">
        <motion.div 
          className={`p-1.5 bg-${color}-600 rounded-lg flex items-center justify-center`}
          whileHover={{ rotate: 360 }}
          transition={{ duration: 0.6 }}
        >
          {service ? (
            <ServiceIcon service={service} size={16} />
          ) : (
            <Icon className="text-white" size={16} />
          )}
        </motion.div>
        <h3 className="font-medium text-sm">{title}</h3>
      </div>
      <p className={`text-lg sm:text-xl font-bold text-${color}-400 mb-1`}>{value}</p>
      <p className="text-xs text-muted-foreground">{description}</p>
    </motion.div>
  )
}

// SearchFilter removed - using mock data only

// Add subscription modal with form functionality
const SubscriptionModal = ({ isOpen, onClose, selectedDate, editSubscriptionId = null, createSubscription, updateSubscription, subscriptions, handleCancelConfirmation }) => {
  const [formData, setFormData] = useState({
    serviceName: '',
    cost: '',
    currency: 'USD',
    billingCycle: 'monthly',
    category: 'Other',
    paymentUrl: '',
    trialDays: '7'
  })
  const [editingSubscription, setEditingSubscription] = useState(null)
  const [isEditing, setIsEditing] = useState(false)
  const [customIcon, setCustomIcon] = useState(null)
  const [isDragOver, setIsDragOver] = useState(false)
  const [smartServiceData, setSmartServiceData] = useState(null)

  // Handle drag and drop for custom icon
  const handleIconDragOver = (e) => {
    e.preventDefault()
    setIsDragOver(true)
  }

  const handleIconDragLeave = (e) => {
    e.preventDefault()
    setIsDragOver(false)
  }

  const handleIconDrop = (e) => {
    e.preventDefault()
    setIsDragOver(false)
    const file = e.dataTransfer.files[0]
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader()
      reader.onload = (event) => {
        setCustomIcon(event.target.result)
      }
      reader.readAsDataURL(file)
    }
  }

  // Auto-edit mode when editSubscriptionId is provided
  useEffect(() => {
    if (editSubscriptionId && isOpen) {
      const subscription = subscriptions.find(sub => sub._id === editSubscriptionId)
      if (subscription) {
        handleEditSubscription(subscription)
      }
    } else if (isOpen && !editSubscriptionId) {
      // Reset to add mode when opening without edit ID
      handleCancelEdit()
    }
  }, [editSubscriptionId, isOpen])

  // Auto-generate icon name from service name
  const getIconName = (serviceName) => {
    if (!serviceName) return ''
    return serviceName.toLowerCase().replace(/\s+/g, '').replace(/[^a-z0-9]/g, '')
  }

  // Currency options with symbols
  const currencies = [
    { code: 'USD', symbol: '$', name: 'US Dollar' },
    { code: 'EUR', symbol: '€', name: 'Euro' },
    { code: 'GBP', symbol: '£', name: 'British Pound' },
    { code: 'JPY', symbol: '¥', name: 'Japanese Yen' },
    { code: 'INR', symbol: '₹', name: 'Indian Rupee' },
    { code: 'CNY', symbol: '¥', name: 'Chinese Yuan' },
    { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar' },
    { code: 'AUD', symbol: 'A$', name: 'Australian Dollar' },
    { code: 'CHF', symbol: '₣', name: 'Swiss Franc' },
    { code: 'SEK', symbol: 'kr', name: 'Swedish Krona' },
    { code: 'NOK', symbol: 'kr', name: 'Norwegian Krone' },
    { code: 'DKK', symbol: 'kr', name: 'Danish Krone' },
    { code: 'PLN', symbol: 'zł', name: 'Polish Złoty' },
    { code: 'BRL', symbol: 'R$', name: 'Brazilian Real' },
    { code: 'RUB', symbol: '₽', name: 'Russian Ruble' },
    { code: 'KRW', symbol: '₩', name: 'South Korean Won' },
    { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar' },
    { code: 'HKD', symbol: 'HK$', name: 'Hong Kong Dollar' },
    { code: 'MXN', symbol: '$', name: 'Mexican Peso' },
    { code: 'ZAR', symbol: 'R', name: 'South African Rand' }
  ]

  // Get currency symbol from selected currency
  const getCurrencySymbol = () => {
    const currency = currencies.find(c => c.code === formData.currency)
    return currency ? currency.symbol : '$'
  }

  // Get existing subscriptions for the selected date
  const getExistingSubscriptions = () => {
    if (!selectedDate) return []
    return subscriptions.filter(sub => doesSubscriptionMatchCalendarDate(sub, selectedDate))
  }

  const existingSubscriptions = getExistingSubscriptions()

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleEditSubscription = (subscription) => {
    setFormData({
      serviceName: subscription.serviceName || subscription.service?.name || '',
      cost: (subscription.cost?.amount || subscription.cost || 0).toString(),
      currency: subscription.cost?.currency || subscription.currency || 'USD',
      billingCycle: subscription.billingCycle || 'monthly',
      category: subscription.category?.name || subscription.service?.category || 'Other',
      paymentUrl: subscription.paymentUrl || '',
      trialDays: subscription.trial?.trialDuration?.toString() || '7'
    })
    setEditingSubscription(subscription)
    setIsEditing(true)
  }

  const handleCancelEdit = () => {
    setFormData({
      serviceName: '',
      cost: '',
      currency: 'USD',
      billingCycle: 'monthly',
      category: 'Other',
      paymentUrl: '',
      trialDays: '7'
    })
    setEditingSubscription(null)
    setIsEditing(false)
    setCustomIcon(null)
    setSmartServiceData(null)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    // Use smart service data icon, custom icon, or generate from service name
    const iconName = smartServiceData?.icon || getIconName(formData.serviceName)
    const iconUrl = customIcon || smartServiceData?.logoUrl || (iconName ? `https://cdn.simpleicons.org/${iconName}` : '')
    
    const subscriptionData = {
      serviceName: formData.serviceName,
      cost: formData.cost,
      currency: formData.currency,
      billingCycle: formData.billingCycle,
      category: formData.category,
      date: selectedDate,
      tags: [],
      serviceLogo: iconUrl, // Include the icon URL (smart, custom, or auto-generated)
      paymentUrl: formData.paymentUrl || null, // Include payment URL if provided
      // Include trial information if billing cycle is trial
      ...(formData.billingCycle === 'trial' && {
        trialDays: parseInt(formData.trialDays) || 7
      })
    }
    
    let result
    if (isEditing && editingSubscription) {
      result = await updateSubscription(editingSubscription._id, subscriptionData)
    } else {
      result = await createSubscription(subscriptionData)
    }
    
    if (result.success) {
      // Reset form and close modal
      setFormData({
        serviceName: '',
        cost: '',
        currency: 'USD',
        billingCycle: 'monthly',
        category: 'Other',
        paymentUrl: '',
        trialDays: '7'
      })
      setEditingSubscription(null)
      setIsEditing(false)
      setCustomIcon(null)
      setSmartServiceData(null)
      onClose()
    }
  }

  if (!isOpen) return null

  const formatDate = (dateStr) => {
    if (!dateStr) return 'Selected Date'
    return formatBillingDate(dateStr, 'EEEE, MMMM d, yyyy')
  }

  // Determine if we have an icon to show
  const hasIcon = customIcon || smartServiceData?.icon || smartServiceData?.logoUrl || (formData.serviceName && getIconName(formData.serviceName))
  
  return (
    <div className="modal-overlay" onClick={onClose}>
      {/* Wrapper to allow icon overflow */}
      <div className="relative" style={{ marginTop: '60px' }}>
        {/* Floating Icon at Top Border - Drag & Drop Zone */}
        <div 
          className={`absolute left-1/2 floating-service-icon z-10 cursor-pointer transition-all ${!hasIcon ? 'has-placeholder' : ''} ${isDragOver ? 'ring-4 ring-primary ring-opacity-50 scale-110' : ''}`}
          style={{ top: '-46px', transform: 'translateX(-50%)' }}
          onDragOver={handleIconDragOver}
          onDragLeave={handleIconDragLeave}
          onDrop={handleIconDrop}
          title="Drag & drop an image to set custom icon"
        >
          {customIcon ? (
            <img src={customIcon} alt="Custom icon" className="w-full h-full object-contain" />
          ) : smartServiceData?.logoUrl ? (
            <img src={smartServiceData.logoUrl} alt={formData.serviceName} className="w-full h-full object-contain" />
          ) : smartServiceData?.icon || (formData.serviceName && getIconName(formData.serviceName)) ? (
            <ServiceIcon 
              service={{ 
                icon: smartServiceData?.icon || getIconName(formData.serviceName), 
                name: formData.serviceName,
                color: smartServiceData?.color
              }} 
              size={72} 
            />
          ) : (
            <div className="flex flex-col items-center justify-center text-muted-foreground">
              <span className="text-2xl">📱</span>
              <span className="text-[8px] mt-1">Drop icon</span>
            </div>
          )}
        </div>
        
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.9 }}
          className="modal-content max-w-lg"
          onClick={e => e.stopPropagation()}
          style={{ maxHeight: '75vh', overflowY: 'auto', paddingTop: '60px' }}
        >

        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold">
            {isEditing ? 'Edit Subscription' : 
             existingSubscriptions.length > 0 ? 'Manage Subscriptions' : 'Add Subscription'}
          </h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground p-2">
            <X size={20} />
          </button>
        </div>

        <div className="mb-4 p-3 bg-muted rounded-lg">
          <p className="text-sm text-muted-foreground">Selected Date</p>
          <p className="font-semibold">{formatDate(selectedDate)}</p>
        </div>

        {/* Existing Subscriptions */}
        {existingSubscriptions.length > 0 && !isEditing && (
          <div className="mb-6">
            <h3 className="text-lg font-semibold mb-3">Existing Subscriptions</h3>
            <div className="space-y-2">
              {existingSubscriptions.map((subscription, index) => (
                <motion.div
                  key={subscription._id || subscription.id || `subscription-${index}`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="bg-card border border-border rounded-lg p-3 hover:border-primary/50 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <ServiceIcon service={subscription.service} size={24} />
                      <div>
                        <h4 className="font-medium">{subscription.service.name}</h4>
                        <p className="text-xs text-muted-foreground capitalize">
                          {subscription.billingCycle} • {subscription.service.category}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">
                        ${typeof subscription.cost === 'object' 
                            ? subscription.cost?.amount?.toFixed(2) || '0.00' 
                            : typeof subscription.cost === 'number' 
                              ? subscription.cost.toFixed(2) 
                              : '0.00'}
                      </span>
                      {subscription.status === 'canceled' ? (
                        <span className="text-xs px-2 py-1 bg-red-500/10 text-red-500 border border-red-500/20 rounded">
                          Canceled
                        </span>
                      ) : subscription.status === 'paused' ? (
                        <>
                          <span className="text-xs px-2 py-1 bg-yellow-500/10 text-yellow-500 border border-yellow-500/20 rounded">
                            Paused
                          </span>
                          <button 
                            onClick={async (e) => {
                              e.stopPropagation();
                              try {
                                const res = await fetch(`/api/subscriptions/${subscription._id}/unpause`, {
                                  method: 'POST',
                                  credentials: 'include'
                                });
                                const data = await res.json();
                                if (data.success) {
                                  onClose();
                                  window.location.reload();
                                }
                              } catch (err) {
                                console.error('Failed to unpause:', err);
                              }
                            }}
                            className="p-1 text-green-500 hover:bg-green-500 hover:text-white rounded transition-colors"
                            title="Resume subscription"
                          >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                              <polygon points="5,3 19,12 5,21" />
                            </svg>
                          </button>
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCancelConfirmation && handleCancelConfirmation(subscription);
                            }}
                            className="p-1 text-orange-500 hover:bg-orange-500 hover:text-white rounded transition-colors"
                            title="Cancel subscription"
                          >
                            <X size={16} />
                          </button>
                        </>
                      ) : (
                        <>
                          <button 
                            onClick={() => handleEditSubscription(subscription)}
                            className="p-1 text-blue-500 hover:bg-blue-500 hover:text-white rounded transition-colors"
                            title="Edit subscription"
                          >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                              <path d="m18.5 2.5 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                            </svg>
                          </button>
                          <button 
                            onClick={async (e) => {
                              e.stopPropagation();
                              try {
                                const res = await fetch(`/api/subscriptions/${subscription._id}/pause`, {
                                  method: 'POST',
                                  credentials: 'include'
                                });
                                const data = await res.json();
                                if (data.success) {
                                  onClose();
                                  window.location.reload();
                                }
                              } catch (err) {
                                console.error('Failed to pause:', err);
                              }
                            }}
                            className="p-1 text-yellow-500 hover:bg-yellow-500 hover:text-white rounded transition-colors"
                            title="Pause subscription"
                          >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                              <rect x="6" y="4" width="4" height="16" rx="1" />
                              <rect x="14" y="4" width="4" height="16" rx="1" />
                            </svg>
                          </button>
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCancelConfirmation && handleCancelConfirmation(subscription);
                            }}
                            className="p-1 text-orange-500 hover:bg-orange-500 hover:text-white rounded transition-colors"
                            title="Cancel subscription"
                          >
                            <X size={16} />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
            <hr className="my-6 border-border" />
          </div>
        )}

        {/* Add New Subscription Form */}
        <div>
          <h3 className="text-lg font-semibold mb-4">
            {isEditing ? 'Edit Subscription Details' : 'Add New Subscription'}
          </h3>

          {isEditing && (
            <div className="mb-4 p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
              <p className="text-sm text-blue-600">
                Editing: <span className="font-medium">{editingSubscription.service.name}</span>
              </p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Service</label>
            <SmartServiceInput
              value={formData.serviceName}
              onChange={(value) => setFormData(prev => ({ ...prev, serviceName: value }))}
              onSelect={(service) => {
                setSmartServiceData(service)
                setFormData(prev => ({
                  ...prev,
                  serviceName: service.name,
                  category: service.category || prev.category
                }))
                // Set custom icon if we have a logo URL
                if (service.logoUrl) {
                  setCustomIcon(service.logoUrl)
                }
              }}
              onEnrich={(enrichedData) => {
                setSmartServiceData(enrichedData)
                if (enrichedData.category) {
                  setFormData(prev => ({ ...prev, category: enrichedData.category }))
                }
                if (enrichedData.logoUrl) {
                  setCustomIcon(enrichedData.logoUrl)
                }
              }}
              placeholder="Search or enter service name..."
              disabled={isEditing}
            />
            {smartServiceData && smartServiceData.category && !isEditing && (
              <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <svg className="w-3 h-3 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                  </svg>
                  Auto-detected: {smartServiceData.category}
                </span>
                {smartServiceData.icon && (
                  <span className="text-primary">• Icon found</span>
                )}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Cost</label>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-muted border border-border rounded-lg flex items-center justify-center">
                <span className="text-muted-foreground font-bold text-sm">{getCurrencySymbol()}</span>
              </div>
              <input
                type="number"
                name="cost"
                value={formData.cost}
                onChange={handleInputChange}
                step="0.01"
                min="0"
                className="flex-1 px-3 py-2 bg-card border border-border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                placeholder="0.00"
                required
              />
              <select
                name="currency"
                value={formData.currency}
                onChange={handleInputChange}
                className="px-3 py-2 bg-card border border-border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent text-sm min-w-[100px]"
              >
                {currencies.map(currency => (
                  <option key={currency.code} value={currency.code}>
                    {currency.symbol} {currency.code}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex gap-3">
            <div className={formData.billingCycle === 'trial' ? 'flex-1' : 'flex-1'}>
              <label className="block text-sm font-medium mb-2">Billing Cycle</label>
              <select
                name="billingCycle"
                value={formData.billingCycle}
                onChange={handleInputChange}
                className="w-full px-3 py-2 bg-card border border-border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
              >
                <option value="trial">Trial</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="quarterly">Quarterly</option>
                <option value="yearly">Yearly</option>
              </select>
            </div>

            {formData.billingCycle === 'trial' && (
              <div className="w-24">
                <label className="block text-sm font-medium mb-2">Trial Days</label>
                <input
                  type="number"
                  name="trialDays"
                  value={formData.trialDays}
                  onChange={handleInputChange}
                  min="1"
                  max="365"
                  className="w-full px-3 py-2 bg-card border border-border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                  placeholder="7"
                />
              </div>
            )}

            <div className="flex-1">
              <label className="block text-sm font-medium mb-2">Category</label>
              <select
                name="category"
                value={formData.category}
                onChange={handleInputChange}
                className="w-full px-3 py-2 bg-card border border-border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
              >
                <option value="Entertainment">Entertainment</option>
                <option value="Productivity">Productivity</option>
                <option value="Development">Development</option>
                <option value="Design">Design</option>
                <option value="Storage">Storage</option>
                <option value="Communication">Communication</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Payment Link (Optional)</label>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-muted border border-border rounded-lg flex items-center justify-center">
                <CreditCard size={20} className="text-muted-foreground" />
              </div>
              <input
                type="url"
                name="paymentUrl"
                value={formData.paymentUrl}
                onChange={handleInputChange}
                className="flex-1 px-3 py-2 bg-card border border-border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                placeholder="https://example.com/billing (where you pay)"
              />
            </div>
            <p className="text-xs text-muted-foreground mt-1 ml-13">Add a link to the payment page for quick access when payment is due</p>
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={isEditing ? handleCancelEdit : onClose}
              className="flex-1 py-3 bg-background border border-border text-foreground rounded-xl hover:bg-muted transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 py-3 bg-primary text-primary-foreground rounded-xl hover:bg-primary/90 transition-colors"
            >
              {isEditing ? 'Update Subscription' : 'Add Subscription'}
            </button>
          </div>
        </form>
        </div>
        </motion.div>
      </div>
    </div>
  )
}

// Sidebar Navigation Component
const Sidebar = ({ isOpen, onClose, activeView, onViewChange, theme, onThemeToggle, subscriptions = [] }) => {
  const navigationItems = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: Home,
      description: 'Overview & stats'
    },
    {
      id: 'calendar',
      label: 'Calendar',
      icon: Calendar,
      description: 'Monthly view'
    },
    {
      id: 'analytics',
      label: 'Analytics',
      icon: BarChart3,
      description: 'Reports & insights'
    },
    {
      id: 'billing',
      label: 'Billing History',
      icon: CreditCard,
      description: 'Past payments'
    },
    {
      id: 'archived',
      label: 'Archived',
      icon: Archive,
      description: 'Cancelled subscriptions'
    }
  ]

  const bottomItems = [
    {
      id: 'settings',
      label: 'Settings',
      icon: Settings,
      description: 'App preferences'
    }
  ]

  return (
    <>
      {/* Sidebar */}
      <motion.div
        initial={{ x: 0 }}
        animate={{ x: 0 }}
        transition={{ type: "spring", damping: 25, stiffness: 200 }}
        className="hidden lg:block fixed left-0 top-0 h-full w-70 bg-card border-r border-border z-50"
        style={{ width: '280px' }}
      >
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="p-6 border-b border-border">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                <DollarSign size={20} className="text-primary-foreground" />
              </div>
              <div>
                <h2 className="font-semibold text-foreground">SubManager</h2>
                <p className="text-xs text-muted-foreground">Track & Manage</p>
              </div>
            </div>
          </div>

          {/* Navigation */}
          <div className="flex-1 px-4 py-6 overflow-y-auto">
            <nav className="space-y-2">
              {navigationItems.map((item) => {
                const Icon = item.icon
                const isActive = activeView === item.id
                
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      handleNavigation(item.id)
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-all duration-200 group ${
                      isActive
                        ? 'bg-primary text-primary-foreground shadow-sm'
                        : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                    }`}
                  >
                    <Icon size={20} className={`flex-shrink-0 ${isActive ? 'text-primary-foreground' : ''}`} />
                    <div className="flex-1 min-w-0">
                      <div className={`font-medium ${isActive ? 'text-primary-foreground' : 'text-foreground'}`}>
                        {item.label}
                      </div>
                      <div className={`text-xs ${isActive ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>
                        {item.description}
                      </div>
                    </div>
                  </button>
                )
              })}
            </nav>
            
            {/* Recently Added Section */}
            {subscriptions.length > 0 && (
              <div className="mt-6">
                <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3 px-3">
                  Recently Added
                </h3>
                <div className="space-y-1">
                  {subscriptions
                    .sort((a, b) => new Date(b.createdAt || Date.now()) - new Date(a.createdAt || Date.now()))
                    .slice(0, 5)
                    .map((sub, index) => (
                      <div
                        key={sub._id || sub.id || index}
                        className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-muted transition-colors cursor-pointer"
                      >
                        <ServiceIcon service={sub.service} size={16} />
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium text-foreground truncate">
                            {sub.service?.name || sub.serviceName}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {formatCurrencyWithUSD(sub.cost?.amount || sub.cost || 0, sub.cost?.currency || sub.currency)}
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}
          </div>

          {/* Bottom Section */}
          <div className="p-4 border-t border-border">
            {bottomItems.map((item) => {
              const Icon = item.icon
              const isActive = activeView === item.id
              
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    handleNavigation(item.id)
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-all duration-200 group ${
                    isActive
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                  }`}
                >
                  <Icon size={20} className={`flex-shrink-0 ${isActive ? 'text-primary-foreground' : ''}`} />
                  <div className="flex-1 min-w-0">
                    <div className={`font-medium ${isActive ? 'text-primary-foreground' : 'text-foreground'}`}>
                      {item.label}
                    </div>
                    <div className={`text-xs ${isActive ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>
                      {item.description}
                    </div>
                  </div>
                </button>
              )
            })}

            {/* Theme Toggle */}
            <button
              onClick={onThemeToggle}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-all duration-200 text-muted-foreground hover:text-foreground hover:bg-muted mt-2"
            >
              {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
              <div className="flex-1 min-w-0">
                <div className="font-medium text-foreground">
                  {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
                </div>
                <div className="text-xs text-muted-foreground">
                  Switch theme
                </div>
              </div>
            </button>

            {/* User Profile */}
            <div className="mt-4 p-3 bg-muted/50 rounded-lg">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                  <span className="text-sm font-medium text-primary-foreground">
                    {user?.firstName?.[0]?.toUpperCase() || 'U'}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-foreground">
                    {user?.firstName || 'User'} {user?.lastName || ''}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {user?.subscription?.plan === 'premium' ? 'Premium Plan' : 'Free Plan'}
                  </div>
                </div>
                <button
                  onClick={logout}
                  className="text-xs text-muted-foreground hover:text-destructive transition-colors"
                  title="Logout"
                >
                  <X size={14} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Mobile Sidebar */}
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40 lg:hidden"
            onClick={onClose}
          />
          <motion.div
            initial={{ x: -280 }}
            animate={{ x: 0 }}
            exit={{ x: -280 }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="fixed left-0 top-0 h-full w-70 bg-card border-r border-border z-50 lg:hidden"
            style={{ width: '280px' }}
          >
            <div className="flex flex-col h-full">
              {/* Header */}
              <div className="p-6 border-b border-border">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                      <DollarSign size={20} className="text-primary-foreground" />
                    </div>
                    <div>
                      <h2 className="font-semibold text-foreground">SubManager</h2>
                      <p className="text-xs text-muted-foreground">Track & Manage</p>
                    </div>
                  </div>
                  <button
                    onClick={onClose}
                    className="p-1 hover:bg-muted rounded-md transition-colors"
                  >
                    <ChevronLeft size={20} />
                  </button>
                </div>
              </div>

              {/* Navigation */}
              <div className="flex-1 px-4 py-6 overflow-y-auto">
                <nav className="space-y-2">
                  {navigationItems.map((item) => {
                    const Icon = item.icon
                    const isActive = activeView === item.id
                    
                    return (
                      <button
                        key={item.id}
                        onClick={() => {
                          onViewChange(item.id)
                          onClose()
                        }}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-all duration-200 group ${
                          isActive
                            ? 'bg-primary text-primary-foreground shadow-sm'
                            : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                        }`}
                      >
                        <Icon size={20} className={`flex-shrink-0 ${isActive ? 'text-primary-foreground' : ''}`} />
                        <div className="flex-1 min-w-0">
                          <div className={`font-medium ${isActive ? 'text-primary-foreground' : 'text-foreground'}`}>
                            {item.label}
                          </div>
                          <div className={`text-xs ${isActive ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>
                            {item.description}
                          </div>
                        </div>
                      </button>
                    )
                  })}
                </nav>
              </div>

              {/* Bottom Section */}
              <div className="p-4 border-t border-border">
                {bottomItems.map((item) => {
                  const Icon = item.icon
                  const isActive = activeView === item.id
                  
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        onViewChange(item.id)
                        onClose()
                      }}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-all duration-200 group ${
                        isActive
                          ? 'bg-primary text-primary-foreground shadow-sm'
                          : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                      }`}
                    >
                      <Icon size={20} className={`flex-shrink-0 ${isActive ? 'text-primary-foreground' : ''}`} />
                      <div className="flex-1 min-w-0">
                        <div className={`font-medium ${isActive ? 'text-primary-foreground' : 'text-foreground'}`}>
                          {item.label}
                        </div>
                        <div className={`text-xs ${isActive ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>
                          {item.description}
                        </div>
                      </div>
                    </button>
                  )
                })}

                {/* User Profile */}
                <div className="mt-4 p-3 bg-muted/50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                      <span className="text-sm font-medium text-primary-foreground">
                        {user?.firstName?.[0]?.toUpperCase() || 'U'}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-foreground">
                        {user?.firstName || 'User'} {user?.lastName || ''}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {user?.subscription?.plan === 'premium' ? 'Premium Plan' : 'Free Plan'}
                      </div>
                    </div>
                    <button
                      onClick={logout}
                      className="text-xs text-muted-foreground hover:text-destructive transition-colors"
                      title="Logout"
                    >
                      <X size={14} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </>
  )
}

// List view component for subscriptions table
const SubscriptionListView = ({ subscriptions, globalSearchTerm = '', selectedCategory = 'all', handleCancelConfirmation, markAsPaid, pauseSubscription, unpauseSubscription, fetchSubscriptions, showToast }) => {
  const [sortBy, setSortBy] = useState('name')
  const [sortOrder, setSortOrder] = useState('asc')
  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [filterCategory, setFilterCategory] = useState('all')
  const [filterBillingCycle, setFilterBillingCycle] = useState('all')
  const [selectedSubscriptions, setSelectedSubscriptions] = useState(new Set())
  const [showBulkActions, setShowBulkActions] = useState(false)

  // Combine global search with local search
  const combinedSearchTerm = globalSearchTerm || searchTerm

  // Sort options
  const sortOptions = [
    { value: 'name', label: 'Name' },
    { value: 'cost', label: 'Cost' },
    { value: 'monthlyCost', label: 'Monthly Cost' },
    { value: 'date', label: 'Next Payment' },
    { value: 'category', label: 'Category' },
    { value: 'billingCycle', label: 'Billing Cycle' },
    { value: 'status', label: 'Status' }
  ]

  // Get unique categories and billing cycles for filters
  const categories = [...new Set(subscriptions.map(sub => sub.service.category))]
  const billingCycles = [...new Set(subscriptions.map(sub => sub.billingCycle))]

  // Helper function to get subscription status
  const getSubscriptionStatus = (paymentDate) => {
    const today = new Date()
    const payment = new Date(paymentDate)
    const diffDays = Math.ceil((payment - today) / (1000 * 60 * 60 * 24))
    
    if (diffDays < 0) return 'overdue'
    if (diffDays <= 3) return 'due-soon'
    if (diffDays <= 7) return 'upcoming'
    return 'normal'
  }

  // Helper function to check if payment is due today
  const isPaymentDueToday = (paymentDate) => {
    const today = new Date()
    const payment = new Date(paymentDate)
    today.setHours(0, 0, 0, 0)
    payment.setHours(0, 0, 0, 0)
    return today.getTime() === payment.getTime()
  }

  // Sort and filter subscriptions
  const sortedSubscriptions = useMemo(() => {
    let filtered = subscriptions.filter(sub => {
      // Search filter (global + local combined)
      const matchesSearch = combinedSearchTerm === '' || 
        sub.service.name.toLowerCase().includes(combinedSearchTerm.toLowerCase()) ||
        sub.service.category.toLowerCase().includes(combinedSearchTerm.toLowerCase())
      
      // Category filter (use global category if set, otherwise local)
      const activeCategory = selectedCategory !== 'all' ? selectedCategory : filterCategory
      const matchesCategory = activeCategory === 'all' || sub.service.category.toLowerCase() === activeCategory.toLowerCase()
      
      // Status filter (check both subscription status and payment status)
      const paymentStatus = getSubscriptionStatus(sub.date)
      const subscriptionStatus = sub.status
      const matchesStatus = filterStatus === 'all' || 
        paymentStatus === filterStatus || 
        subscriptionStatus === filterStatus
      
      // Billing cycle filter
      const matchesBilling = filterBillingCycle === 'all' || sub.billingCycle === filterBillingCycle
      
      return matchesSearch && matchesCategory && matchesStatus && matchesBilling
    })

    return filtered.sort((a, b) => {
      let aValue, bValue

      switch (sortBy) {
        case 'name':
          aValue = a.service.name.toLowerCase()
          bValue = b.service.name.toLowerCase()
          break
        case 'cost':
          aValue = parseFloat(a.cost?.amount || 0)
          bValue = parseFloat(b.cost?.amount || 0)
          break
        case 'monthlyCost':
          aValue = a.cost?.amount || 0
          bValue = b.cost?.amount || 0
          break
        case 'date':
          aValue = new Date(a.date)
          bValue = new Date(b.date)
          break
        case 'category':
          aValue = a.service.category.toLowerCase()
          bValue = b.service.category.toLowerCase()
          break
        case 'billingCycle':
          aValue = a.billingCycle.toLowerCase()
          bValue = b.billingCycle.toLowerCase()
          break
        case 'status':
          const statusOrder = { overdue: 0, 'due-soon': 1, upcoming: 2, normal: 3 }
          aValue = statusOrder[getSubscriptionStatus(a.date)]
          bValue = statusOrder[getSubscriptionStatus(b.date)]
          break
        default:
          return 0
      }

      if (aValue < bValue) return sortOrder === 'asc' ? -1 : 1
      if (aValue > bValue) return sortOrder === 'asc' ? 1 : -1
      return 0
    })
  }, [subscriptions, sortBy, sortOrder, combinedSearchTerm, filterStatus, filterCategory, filterBillingCycle, selectedCategory])

  const handleSort = (newSortBy) => {
    if (sortBy === newSortBy) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')
    } else {
      setSortBy(newSortBy)
      setSortOrder('asc')
    }
  }

  // Bulk action handlers
  const handleSelectAll = (checked) => {
    if (checked) {
      setSelectedSubscriptions(new Set(sortedSubscriptions.map(sub => sub._id || sub.id)))
    } else {
      setSelectedSubscriptions(new Set())
    }
  }

  const handleSelectSubscription = (subscriptionId, checked) => {
    const newSelected = new Set(selectedSubscriptions)
    if (checked) {
      newSelected.add(subscriptionId)
    } else {
      newSelected.delete(subscriptionId)
    }
    setSelectedSubscriptions(newSelected)
  }

  const handleBulkDelete = () => {
    if (selectedSubscriptions.size > 0) {
      // Mock implementation - show toast
      showToast(`${selectedSubscriptions.size} subscriptions deleted`, 'success')
      setSelectedSubscriptions(new Set())
    }
  }

  const handleBulkPause = () => {
    if (selectedSubscriptions.size > 0) {
      // Mock implementation - show toast
      showToast(`${selectedSubscriptions.size} subscriptions paused`, 'info')
      setSelectedSubscriptions(new Set())
    }
  }

  const handleBulkMarkPaid = async () => {
    if (selectedSubscriptions.size > 0) {
      const subscriptionIds = Array.from(selectedSubscriptions)
      let successCount = 0
      let errorCount = 0

      // Mark each subscription as paid
      for (const id of subscriptionIds) {
        try {
          const response = await fetch(`/api/subscriptions/${id}/mark-paid`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            credentials: 'include',
            body: JSON.stringify({
              paymentDate: new Date().toISOString(),
              paymentMethod: 'other',
              notes: 'Bulk payment'
            })
          })
          
          const data = await response.json()
          if (data.success) {
            successCount++
          } else {
            errorCount++
          }
        } catch (error) {
          console.error(`Error marking subscription ${id} as paid:`, error)
          errorCount++
        }
      }

      await fetchSubscriptions() // Refresh the list
      
      if (successCount > 0) {
        showToast(`${successCount} subscription${successCount > 1 ? 's' : ''} marked as paid`, 'success')
      }
      if (errorCount > 0) {
        showToast(`Failed to mark ${errorCount} subscription${errorCount > 1 ? 's' : ''} as paid`, 'error')
      }
      
      setSelectedSubscriptions(new Set())
    }
  }

  // Show bulk actions when subscriptions are selected
  useEffect(() => {
    setShowBulkActions(selectedSubscriptions.size > 0)
  }, [selectedSubscriptions])

  // Reset filters
  const resetFilters = () => {
    setSearchTerm('')
    setFilterStatus('all')
    setFilterCategory('all')
    setFilterBillingCycle('all')
    setSortBy('name')
    setSortOrder('asc')
  }

  const hasActiveFilters = combinedSearchTerm || filterStatus !== 'all' || 
    (selectedCategory === 'all' && filterCategory !== 'all') || filterBillingCycle !== 'all'

  return (
    <div className="bg-card rounded-xl border border-border overflow-hidden">
      {/* Controls */}
      <div className="p-4 border-b border-border bg-muted/50">
        <div className="flex flex-col lg:flex-row gap-4">
          {/* Search */}
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" size={16} />
            <input
              type="text"
              placeholder={globalSearchTerm ? `Global: "${globalSearchTerm}"` : "Additional search..."}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              disabled={!!globalSearchTerm}
              className={`w-full pl-10 pr-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent ${
                globalSearchTerm 
                  ? 'bg-muted text-muted-foreground cursor-not-allowed' 
                  : 'bg-background'
              }`}
            />
            {globalSearchTerm && (
              <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-xs text-blue-500 font-medium">
                Global Filter Active
              </div>
            )}
          </div>

          {/* Filters */}
          <div className="flex flex-wrap gap-2 items-center">
            {/* Status Filter */}
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-3 py-1.5 bg-background border border-border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="all">All Status</option>
              <option disabled>─── Payment Status ───</option>
              <option value="overdue">Overdue</option>
              <option value="due-soon">Due Soon</option>
              <option value="upcoming">Upcoming</option>
              <option disabled>─── Subscription Status ───</option>
              <option value="active">Active</option>
              <option value="paused">Paused</option>
              <option value="canceled">Canceled</option>
            </select>

            {/* Category Filter */}
            <select
              value={selectedCategory !== 'all' ? selectedCategory : filterCategory}
              onChange={(e) => selectedCategory === 'all' ? setFilterCategory(e.target.value) : null}
              disabled={selectedCategory !== 'all'}
              className={`px-3 py-1.5 border border-border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary ${
                selectedCategory !== 'all'
                  ? 'bg-muted text-muted-foreground cursor-not-allowed'
                  : 'bg-background'
              }`}
            >
              <option value="all">All Categories</option>
              {categories.map(category => (
                <option key={category} value={category}>
                  {category.charAt(0).toUpperCase() + category.slice(1)}
                </option>
              ))}
            </select>

            {/* Billing Cycle Filter */}
            <select
              value={filterBillingCycle}
              onChange={(e) => setFilterBillingCycle(e.target.value)}
              className="px-3 py-1.5 bg-background border border-border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="all">All Billing</option>
              {billingCycles.map(cycle => (
                <option key={cycle} value={cycle}>
                  {cycle.charAt(0).toUpperCase() + cycle.slice(1)}
                </option>
              ))}
            </select>

            {/* Reset Filters */}
            {hasActiveFilters && (
              <button
                onClick={resetFilters}
                className="px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground border border-border rounded-md hover:bg-muted transition-colors"
              >
                Reset
              </button>
            )}
          </div>

          {/* Sort Controls */}
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">Sort by:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-3 py-1.5 bg-background border border-border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            >
              {sortOptions.map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <button
              onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
              className="p-1.5 hover:bg-muted rounded-md transition-colors"
              title={`Sort ${sortOrder === 'asc' ? 'descending' : 'ascending'}`}
            >
              {sortOrder === 'asc' ? <ArrowUp size={16} /> : <ArrowDown size={16} />}
            </button>
          </div>
        </div>

        {/* Results count */}
        <div className="mt-3 flex items-center justify-between">
          <div className="text-sm text-muted-foreground">
            {sortedSubscriptions.length} of {subscriptions.length} subscription{subscriptions.length !== 1 ? 's' : ''}
            {hasActiveFilters && ' (filtered)'}
          </div>
          
          {/* Quick stats for filtered results */}
          {sortedSubscriptions.length > 0 && (
            <div className="text-sm text-muted-foreground">
              Total: ${sortedSubscriptions.reduce((sum, sub) => sum + (sub.cost?.amount || 0), 0).toFixed(2)}/month
            </div>
          )}
        </div>
      </div>

      {/* Bulk Actions Toolbar */}
      {showBulkActions && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-primary/10 border border-primary/20 rounded-lg p-4 mb-4"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">
              {selectedSubscriptions.size} subscription{selectedSubscriptions.size !== 1 ? 's' : ''} selected
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={handleBulkMarkPaid}
                className="px-3 py-1.5 bg-green-500 text-white rounded-md hover:bg-green-600 transition-colors text-sm"
              >
                Mark Paid
              </button>
              <button
                onClick={handleBulkPause}
                className="px-3 py-1.5 bg-yellow-500 text-white rounded-md hover:bg-yellow-600 transition-colors text-sm"
              >
                Pause
              </button>
              <button
                onClick={handleBulkDelete}
                className="px-3 py-1.5 bg-red-500 text-white rounded-md hover:bg-red-600 transition-colors text-sm"
              >
                Delete
              </button>
              <button
                onClick={() => setSelectedSubscriptions(new Set())}
                className="px-3 py-1.5 bg-muted text-foreground rounded-md hover:bg-muted/80 transition-colors text-sm"
              >
                Cancel
              </button>
            </div>
          </div>
        </motion.div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-muted">
            <tr>
              <th className="px-4 py-4 text-center">
                <input
                  type="checkbox"
                  checked={selectedSubscriptions.size === sortedSubscriptions.length && sortedSubscriptions.length > 0}
                  onChange={(e) => handleSelectAll(e.target.checked)}
                  className="rounded border-border"
                />
              </th>
              <th 
                className="px-6 py-4 text-left text-sm font-semibold text-foreground cursor-pointer hover:bg-muted/80 transition-colors"
                onClick={() => handleSort('name')}
              >
                <div className="flex items-center gap-2">
                  Service
                  {sortBy === 'name' && (
                    sortOrder === 'asc' ? <ArrowUp size={14} /> : <ArrowDown size={14} />
                  )}
                </div>
              </th>
              <th 
                className="px-6 py-4 text-left text-sm font-semibold text-foreground cursor-pointer hover:bg-muted/80 transition-colors"
                onClick={() => handleSort('cost')}
              >
                <div className="flex items-center gap-2">
                  Cost
                  {sortBy === 'cost' && (
                    sortOrder === 'asc' ? <ArrowUp size={14} /> : <ArrowDown size={14} />
                  )}
                </div>
              </th>
              <th 
                className="px-6 py-4 text-left text-sm font-semibold text-foreground cursor-pointer hover:bg-muted/80 transition-colors"
                onClick={() => handleSort('billingCycle')}
              >
                <div className="flex items-center gap-2">
                  Billing
                  {sortBy === 'billingCycle' && (
                    sortOrder === 'asc' ? <ArrowUp size={14} /> : <ArrowDown size={14} />
                  )}
                </div>
              </th>
              <th 
                className="px-6 py-4 text-left text-sm font-semibold text-foreground cursor-pointer hover:bg-muted/80 transition-colors"
                onClick={() => handleSort('category')}
              >
                <div className="flex items-center gap-2">
                  Category
                  {sortBy === 'category' && (
                    sortOrder === 'asc' ? <ArrowUp size={14} /> : <ArrowDown size={14} />
                  )}
                </div>
              </th>
              <th 
                className="px-6 py-4 text-left text-sm font-semibold text-foreground cursor-pointer hover:bg-muted/80 transition-colors"
                onClick={() => handleSort('date')}
              >
                <div className="flex items-center gap-2">
                  Next Payment
                  {sortBy === 'date' && (
                    sortOrder === 'asc' ? <ArrowUp size={14} /> : <ArrowDown size={14} />
                  )}
                </div>
              </th>
              <th 
                className="px-6 py-4 text-left text-sm font-semibold text-foreground cursor-pointer hover:bg-muted/80 transition-colors"
                onClick={() => handleSort('status')}
              >
                <div className="flex items-center gap-2">
                  Status
                  {sortBy === 'status' && (
                    sortOrder === 'asc' ? <ArrowUp size={14} /> : <ArrowDown size={14} />
                  )}
                </div>
              </th>
              <th className="px-6 py-4 text-center text-sm font-semibold text-foreground">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {sortedSubscriptions.map((subscription, index) => {
              const isCanceled = subscription.status === 'canceled'
              const status = isCanceled ? 'canceled' : getSubscriptionStatus(subscription.date)
              const statusColor = {
                'overdue': 'text-red-500',
                'due-soon': 'text-yellow-500', 
                'upcoming': 'text-blue-500',
                'normal': 'text-green-500',
                'canceled': 'text-gray-500'
              }[status]
              
              const statusText = {
                'overdue': 'Overdue',
                'due-soon': 'Due Soon',
                'upcoming': 'Upcoming',
                'normal': 'Active',
                'canceled': 'Cancelled'
              }[status]

              return (
                <motion.tr
                  key={subscription._id || subscription.id || `subscription-${index}`}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="hover:bg-muted/50 transition-colors"
                >
                  <td className="px-4 py-4 text-center">
                    <input
                      type="checkbox"
                      checked={selectedSubscriptions.has(subscription._id || subscription.id)}
                      onChange={(e) => handleSelectSubscription(subscription._id || subscription.id, e.target.checked)}
                      className="rounded border-border"
                    />
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <ServiceIcon service={subscription.service} size={32} isPaused={subscription.status === 'paused'} />
                      <div>
                        <div className={`font-medium ${subscription.status === 'paused' ? 'text-muted-foreground' : ''}`}>
                          {subscription.service.name}
                          {subscription.status === 'paused' && (
                            <span className="ml-2 text-xs px-1.5 py-0.5 bg-yellow-500/10 text-yellow-500 border border-yellow-500/20 rounded">
                              Paused
                            </span>
                          )}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {subscription.tags && subscription.tags.slice(0, 2).map(tag => (
                            <span key={tag} className="inline-block bg-muted px-2 py-1 rounded-full text-xs mr-1">
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="font-semibold">
                      ${typeof subscription.cost === 'object' 
                          ? subscription.cost?.amount?.toFixed(2) || '0.00' 
                          : typeof subscription.cost === 'number' 
                            ? subscription.cost.toFixed(2) 
                            : '0.00'}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      ${typeof subscription.cost === 'object' 
                          ? subscription.cost?.amount?.toFixed(2) || '0.00' 
                          : typeof subscription.cost === 'number' 
                            ? subscription.cost.toFixed(2) 
                            : '0.00'}/month
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="capitalize font-medium">{subscription.billingCycle}</span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm capitalize">{subscription.service.category}</span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-sm">
                      {formatBillingDate(subscription.date, 'MMM d, yyyy')}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${statusColor} bg-current/10`}>
                      {statusText}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <div className="flex items-center justify-center gap-2">
                      {isPaymentDueToday(subscription.date) && !isCanceled && subscription.status !== 'paused' && subscription.paymentUrl && (
                        <button 
                          onClick={() => window.open(subscription.paymentUrl, '_blank')}
                          className="p-1 text-blue-500 hover:bg-blue-500 hover:text-white rounded transition-colors"
                          title="Pay now"
                        >
                          <CreditCard size={16} />
                        </button>
                      )}
                      {isPaymentDueToday(subscription.date) && !isCanceled && subscription.status !== 'paused' && (
                        <button 
                          onClick={() => markAsPaid(subscription._id || subscription.id)}
                          className="p-1 text-green-500 hover:bg-green-500 hover:text-white rounded transition-colors"
                          title="Mark as paid"
                        >
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="20,6 9,17 4,12"/>
                          </svg>
                        </button>
                      )}
                      {subscription.status === 'paused' ? (
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            unpauseSubscription && unpauseSubscription(subscription._id || subscription.id);
                          }}
                          className="p-1 text-blue-500 hover:bg-blue-500 hover:text-white rounded transition-colors"
                          title="Resume subscription"
                        >
                          <Play size={16} />
                        </button>
                      ) : !isCanceled && (
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            pauseSubscription && pauseSubscription(subscription._id || subscription.id);
                          }}
                          className="p-1 text-yellow-500 hover:bg-yellow-500 hover:text-white rounded transition-colors"
                          title="Pause subscription"
                        >
                          <Pause size={16} />
                        </button>
                      )}
                      {!isCanceled && (
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            handleCancelConfirmation && handleCancelConfirmation(subscription);
                          }}
                          className="p-1 text-orange-500 hover:bg-orange-500 hover:text-white rounded transition-colors"
                          title="Cancel subscription"
                        >
                          <X size={16} />
                        </button>
                      )}
                    </div>
                  </td>
                </motion.tr>
              )
            })}
          </tbody>
        </table>
      </div>
      
      {sortedSubscriptions.length === 0 && (
        <div className="text-center py-12">
          <div className="text-muted-foreground mb-2">
            {searchTerm ? 'No subscriptions match your search' : 'No subscriptions found'}
          </div>
          <div className="text-sm text-muted-foreground">
            {searchTerm ? 'Try adjusting your search terms' : 'Add your first subscription to get started'}
          </div>
        </div>
      )}
    </div>
  )
}

// Billing History View Component
const BillingHistoryView = () => {
  const [paymentHistory, setPaymentHistory] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [timeRange, setTimeRange] = useState('all') // all, 30, 90, 365
  const [searchTerm, setSearchTerm] = useState('')
  const [sortBy, setSortBy] = useState('date') // date, amount, service
  const [sortOrder, setSortOrder] = useState('desc')

  useEffect(() => {
    const fetchPaymentHistory = async () => {
      try {
        setIsLoading(true)
        
        let url = '/api/payments?limit=200'
        
        // Apply time range filter
        if (timeRange !== 'all') {
          const endDate = new Date()
          const startDate = new Date()
          startDate.setDate(startDate.getDate() - parseInt(timeRange))
          url += `&startDate=${startDate.toISOString()}&endDate=${endDate.toISOString()}`
        }

        const response = await fetch(url, { credentials: 'include' })
        const data = await response.json()

        if (data.success) {
          setPaymentHistory(data.payments || [])
        }
        
        setIsLoading(false)
      } catch (error) {
        console.error('Error fetching payment history:', error)
        setIsLoading(false)
      }
    }

    fetchPaymentHistory()
  }, [timeRange])

  // Filter and sort payments
  const filteredAndSortedPayments = useMemo(() => {
    let filtered = [...paymentHistory]

    // Apply search filter
    if (searchTerm) {
      filtered = filtered.filter(payment =>
        payment.serviceName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        payment.category?.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }

    // Sort payments
    filtered.sort((a, b) => {
      let comparison = 0
      
      switch (sortBy) {
        case 'date':
          comparison = new Date(b.paymentDate) - new Date(a.paymentDate)
          break
        case 'amount':
          comparison = b.amount - a.amount
          break
        case 'service':
          comparison = a.serviceName.localeCompare(b.serviceName)
          break
        default:
          comparison = 0
      }

      return sortOrder === 'asc' ? -comparison : comparison
    })

    return filtered
  }, [paymentHistory, searchTerm, sortBy, sortOrder])

  // Group payments by month for summary
  const paymentsByMonth = useMemo(() => {
    const grouped = {}
    
    filteredAndSortedPayments.forEach(payment => {
      const date = new Date(payment.paymentDate)
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
      
      if (!grouped[monthKey]) {
        grouped[monthKey] = {
          payments: [],
          total: 0,
          count: 0
        }
      }
      
      grouped[monthKey].payments.push(payment)
      grouped[monthKey].total += payment.amount
      grouped[monthKey].count++
    })

    return grouped
  }, [filteredAndSortedPayments])

  // Calculate totals
  const totalPaid = filteredAndSortedPayments.reduce((sum, p) => sum + p.amount, 0)
  const avgPayment = filteredAndSortedPayments.length > 0 
    ? totalPaid / filteredAndSortedPayments.length 
    : 0

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')
    } else {
      setSortBy(field)
      setSortOrder('desc')
    }
  }

  if (isLoading) {
    return (
      <div className="mb-8">
        <div className="text-center py-12">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p>Loading billing history...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="mb-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold mb-2">Billing History</h2>
          <p className="text-muted-foreground">View all your past subscription payments</p>
        </div>
        <select
          value={timeRange}
          onChange={(e) => setTimeRange(e.target.value)}
          className="px-4 py-2 bg-card border border-border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
        >
          <option value="all">All time</option>
          <option value="30">Last 30 days</option>
          <option value="90">Last 90 days</option>
          <option value="365">Last year</option>
        </select>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-br from-blue-500/10 to-blue-600/5 border border-blue-500/20 rounded-xl p-6"
        >
          <div className="flex items-center justify-between mb-2">
            <DollarSign className="text-blue-500" size={24} />
          </div>
          <h3 className="text-sm text-muted-foreground mb-1">Total Paid</h3>
          <p className="text-2xl font-bold text-blue-500">${totalPaid.toFixed(2)}</p>
          <p className="text-xs text-muted-foreground mt-2">
            {filteredAndSortedPayments.length} payment{filteredAndSortedPayments.length !== 1 ? 's' : ''}
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-gradient-to-br from-green-500/10 to-green-600/5 border border-green-500/20 rounded-xl p-6"
        >
          <div className="flex items-center justify-between mb-2">
            <BarChart3 className="text-green-500" size={24} />
          </div>
          <h3 className="text-sm text-muted-foreground mb-1">Average Payment</h3>
          <p className="text-2xl font-bold text-green-500">${avgPayment.toFixed(2)}</p>
          <p className="text-xs text-muted-foreground mt-2">per transaction</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-gradient-to-br from-purple-500/10 to-purple-600/5 border border-purple-500/20 rounded-xl p-6"
        >
          <div className="flex items-center justify-between mb-2">
            <CreditCard className="text-purple-500" size={24} />
          </div>
          <h3 className="text-sm text-muted-foreground mb-1">This Month</h3>
          <p className="text-2xl font-bold text-purple-500">
            ${(paymentsByMonth[`${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`]?.total || 0).toFixed(2)}
          </p>
          <p className="text-xs text-muted-foreground mt-2">
            {paymentsByMonth[`${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`]?.count || 0} payment{(paymentsByMonth[`${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`]?.count || 0) !== 1 ? 's' : ''}
          </p>
        </motion.div>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" size={18} />
          <input
            type="text"
            placeholder="Search by service or category..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-card border border-border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
          />
        </div>
      </div>

      {/* Payment History Table and Monthly Breakdown in Same Row */}
      <div className="grid grid-cols-1 lg:grid-cols-[70%_30%] gap-6">
        {/* Payment History Table - 70% */}
        {filteredAndSortedPayments.length > 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="bg-card border border-border rounded-xl overflow-hidden"
          >
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-muted/50 border-b border-border">
                  <tr>
                    <th 
                      className="px-6 py-4 text-left text-sm font-semibold text-foreground cursor-pointer hover:bg-muted transition-colors"
                      onClick={() => handleSort('service')}
                    >
                      <div className="flex items-center gap-2">
                        Service
                        {sortBy === 'service' && (
                          sortOrder === 'asc' ? <ArrowUp size={14} /> : <ArrowDown size={14} />
                        )}
                      </div>
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-foreground">
                      Category
                    </th>
                    <th 
                      className="px-6 py-4 text-left text-sm font-semibold text-foreground cursor-pointer hover:bg-muted transition-colors"
                      onClick={() => handleSort('amount')}
                    >
                      <div className="flex items-center gap-2">
                        Amount
                        {sortBy === 'amount' && (
                          sortOrder === 'asc' ? <ArrowUp size={14} /> : <ArrowDown size={14} />
                        )}
                      </div>
                    </th>
                    <th 
                      className="px-6 py-4 text-left text-sm font-semibold text-foreground cursor-pointer hover:bg-muted transition-colors"
                      onClick={() => handleSort('date')}
                    >
                      <div className="flex items-center gap-2">
                        Payment Date
                        {sortBy === 'date' && (
                          sortOrder === 'asc' ? <ArrowUp size={14} /> : <ArrowDown size={14} />
                        )}
                      </div>
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-foreground">
                      Billing Cycle
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredAndSortedPayments.map((payment, index) => {
                    const paymentDate = new Date(payment.paymentDate)
                    const dueDate = new Date(payment.dueDate)
                    const isOnTime = paymentDate <= dueDate
                    const daysLate = Math.ceil((paymentDate - dueDate) / (1000 * 60 * 60 * 24))

                    return (
                      <motion.tr
                        key={payment._id || index}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.02 }}
                        className="hover:bg-muted/50 transition-colors"
                      >
                        <td className="px-6 py-4">
                          <div className="font-medium">{payment.serviceName}</div>
                          {payment.notes && (
                            <div className="text-xs text-muted-foreground mt-1">{payment.notes}</div>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-sm capitalize">{payment.category || 'Other'}</span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="font-semibold">
                            ${payment.amount.toFixed(2)}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {payment.currency}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-sm">
                            {formatBillingDate(paymentDate, 'MMM d, yyyy')}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {formatBillingDate(paymentDate, 'h:mm a')}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-sm capitalize">{payment.billingCycle}</span>
                        </td>
                      </motion.tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </motion.div>
        ) : (
          <div className="bg-card border border-border rounded-xl p-12 text-center">
            <CreditCard className="mx-auto mb-4 text-muted-foreground" size={48} />
            <h3 className="text-lg font-semibold mb-2">No Payment History</h3>
            <p className="text-muted-foreground">
              {searchTerm 
                ? 'No payments match your search criteria.' 
                : 'Start marking subscriptions as paid to see your payment history here.'}
            </p>
          </div>
        )}

        {/* Monthly Breakdown - 30% */}
        {Object.keys(paymentsByMonth).length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-card border border-border rounded-xl p-6"
          >
            <h3 className="text-lg font-semibold mb-4">Monthly Breakdown</h3>
            <div className="space-y-4">
              {Object.entries(paymentsByMonth)
                .sort(([a], [b]) => b.localeCompare(a))
                .map(([monthKey, data]) => {
                  const [year, month] = monthKey.split('-')
                  const date = new Date(parseInt(year), parseInt(month) - 1)
                  const monthName = date.toLocaleString('default', { month: 'long', year: 'numeric' })

                  return (
                    <div key={monthKey} className="border-b border-border pb-4 last:border-0">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-medium">{monthName}</h4>
                        <div className="text-right">
                          <p className="font-bold text-lg">${data.total.toFixed(2)}</p>
                          <p className="text-xs text-muted-foreground">
                            {data.count} payment{data.count !== 1 ? 's' : ''}
                          </p>
                        </div>
                      </div>
                      <div className="w-full bg-muted rounded-full h-2">
                        <div
                          className="h-2 rounded-full bg-primary transition-all duration-500"
                          style={{
                            width: `${Math.min((data.total / totalPaid) * 100, 100)}%`
                          }}
                        />
                      </div>
                    </div>
                  )
                })}
            </div>
          </motion.div>
        )}
      </div>
    </div>
  )
}

// Analytics View Component
const AnalyticsView = ({ subscriptions, getMonthlyCostFromDb, getAnnualCostFromDb }) => {
  const [paymentAnalytics, setPaymentAnalytics] = useState(null)
  const [paymentHistory, setPaymentHistory] = useState([])
  const [timeRange, setTimeRange] = useState('30') // days
  const [isLoading, setIsLoading] = useState(true)
  const [hoveredMonth, setHoveredMonth] = useState(null)
  const [hoveredMonthData, setHoveredMonthData] = useState({ name: '', cost: 0 })
  const [hoveredCategory, setHoveredCategory] = useState(null)

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        setIsLoading(true)
        
        // Calculate date range
        const endDate = new Date()
        const startDate = new Date()
        startDate.setDate(startDate.getDate() - parseInt(timeRange))

        // Fetch payment analytics
        const analyticsRes = await fetch(
          `/api/payments/analytics?startDate=${startDate.toISOString()}&endDate=${endDate.toISOString()}`,
          { credentials: 'include' }
        )
        const analyticsData = await analyticsRes.json()
        
        // Fetch payment history
        const historyRes = await fetch(
          `/api/payments?startDate=${startDate.toISOString()}&endDate=${endDate.toISOString()}&limit=50`,
          { credentials: 'include' }
        )
        const historyData = await historyRes.json()

        if (analyticsData.success) {
          setPaymentAnalytics(analyticsData)
        }
        
        if (historyData.success) {
          setPaymentHistory(historyData.payments)
        }
        
        setIsLoading(false)
      } catch (error) {
        console.error('Error fetching analytics:', error)
        setIsLoading(false)
      }
    }

    fetchAnalytics()
  }, [timeRange])

  // Calculate subscription analytics (exclude paused)
  const activeSubscriptions = subscriptions.filter(sub => sub.status === 'active')
  const pausedSubscriptions = subscriptions.filter(sub => sub.status === 'paused')
  const canceledSubscriptions = subscriptions.filter(sub => sub.status === 'canceled')
  const totalMonthlySpend = activeSubscriptions.reduce((sum, sub) => sum + getMonthlyCostFromDb(sub), 0)
  const totalAnnualSpend = activeSubscriptions.reduce((sum, sub) => sum + getAnnualCostFromDb(sub), 0)
  
  // Category breakdown
  const categorySpending = activeSubscriptions.reduce((acc, sub) => {
    const category = sub.service?.category || sub.category?.name || 'Other'
    const cost = getMonthlyCostFromDb(sub)
    acc[category] = (acc[category] || 0) + cost
    return acc
  }, {})

  const categoryData = Object.entries(categorySpending)
    .map(([name, amount]) => ({ name, amount }))
    .sort((a, b) => b.amount - a.amount)

  // Billing cycle distribution
  const billingCycleDistribution = activeSubscriptions.reduce((acc, sub) => {
    acc[sub.billingCycle] = (acc[sub.billingCycle] || 0) + 1
    return acc
  }, {})

  // Most expensive subscriptions
  const topExpensive = [...activeSubscriptions]
    .sort((a, b) => getMonthlyCostFromDb(b) - getMonthlyCostFromDb(a))
    .slice(0, 5)

  // Upcoming payments (next 30 days)
  const today = new Date()
  const next30Days = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000)
  const upcomingPayments = activeSubscriptions.filter(sub => {
    // Check nextBillingDate for existing subscriptions
    const nextBilling = new Date(sub.nextBillingDate || sub.date)
    const isNextBillingUpcoming = nextBilling >= today && nextBilling <= next30Days
    
    // Also check startDate for subscriptions that haven't started yet
    const startDate = sub.startDate ? new Date(sub.startDate) : null
    const isNewSubscriptionStarting = startDate && startDate > today && startDate <= next30Days
    
    return isNextBillingUpcoming || isNewSubscriptionStarting
  }).sort((a, b) => {
    // Sort by the relevant date (startDate if in future, otherwise nextBillingDate)
    const getRelevantDate = (sub) => {
      const startDate = sub.startDate ? new Date(sub.startDate) : null
      if (startDate && startDate > today) return startDate
      return new Date(sub.nextBillingDate || sub.date)
    }
    return getRelevantDate(a) - getRelevantDate(b)
  })

  const upcomingTotal = upcomingPayments.reduce((sum, sub) => {
    return sum + (sub.cost?.amount || sub.cost || 0)
  }, 0)

  // Average subscription cost
  const avgSubscriptionCost = activeSubscriptions.length > 0 
    ? totalMonthlySpend / activeSubscriptions.length 
    : 0

  // Color palette for charts
  const colors = [
    '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6',
    '#EC4899', '#14B8A6', '#F97316', '#6366F1', '#84CC16'
  ]

  if (isLoading) {
    return (
      <div className="mb-8">
        <div className="text-center py-12">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p>Loading analytics...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="mb-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold mb-2">Analytics & Insights</h2>
          <p className="text-muted-foreground">Comprehensive overview of your subscription spending</p>
        </div>
        <select
          value={timeRange}
          onChange={(e) => setTimeRange(e.target.value)}
          className="px-4 py-2 bg-card border border-border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
        >
          <option value="7">Last 7 days</option>
          <option value="30">Last 30 days</option>
          <option value="90">Last 90 days</option>
          <option value="365">Last year</option>
        </select>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-br from-blue-500/10 to-blue-600/5 border border-blue-500/20 rounded-xl p-6"
        >
          <div className="flex items-center justify-between mb-2">
            <DollarSign className="text-blue-500" size={24} />
            <TrendingUp className="text-blue-500" size={16} />
          </div>
          <h3 className="text-sm text-muted-foreground mb-1">Monthly Spending</h3>
          <p className="text-2xl font-bold text-blue-500">${totalMonthlySpend.toFixed(2)}</p>
          <p className="text-xs text-muted-foreground mt-2">
            ${totalAnnualSpend.toFixed(2)}/year
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-gradient-to-br from-green-500/10 to-green-600/5 border border-green-500/20 rounded-xl p-6"
        >
          <div className="flex items-center justify-between mb-2">
            <List className="text-green-500" size={24} />
            <CheckCircle className="text-green-500" size={16} />
          </div>
          <h3 className="text-sm text-muted-foreground mb-1">Active Subscriptions</h3>
          <p className="text-2xl font-bold text-green-500">{activeSubscriptions.length}</p>
          <p className="text-xs text-muted-foreground mt-2">
            {canceledSubscriptions.length} canceled
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-gradient-to-br from-yellow-500/10 to-yellow-600/5 border border-yellow-500/20 rounded-xl p-6"
        >
          <div className="flex items-center justify-between mb-2">
            <Clock className="text-yellow-500" size={24} />
            <AlertCircle className="text-yellow-500" size={16} />
          </div>
          <h3 className="text-sm text-muted-foreground mb-1">Upcoming Payments</h3>
          <p className="text-2xl font-bold text-yellow-500">{upcomingPayments.length}</p>
          <p className="text-xs text-muted-foreground mt-2">
            ${upcomingTotal.toFixed(2)} due
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-gradient-to-br from-purple-500/10 to-purple-600/5 border border-purple-500/20 rounded-xl p-6"
        >
          <div className="flex items-center justify-between mb-2">
            <BarChart3 className="text-purple-500" size={24} />
            <TrendingUp className="text-purple-500" size={16} />
          </div>
          <h3 className="text-sm text-muted-foreground mb-1">Avg per Subscription</h3>
          <p className="text-2xl font-bold text-purple-500">${avgSubscriptionCost.toFixed(2)}</p>
          <p className="text-xs text-muted-foreground mt-2">
            per month
          </p>
        </motion.div>
      </div>

      {/* Statistics Cards - Two Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Cost Radar Chart - Last 12 Months */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
          className="bg-card border border-border rounded-xl p-6"
        >
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-semibold">Statistics</h3>
              <p className="text-sm text-muted-foreground">
                You have {activeSubscriptions.length} active subscriptions in {new Date().getFullYear()}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 bg-muted rounded-lg text-sm font-medium">{new Date().getFullYear()}</span>
            </div>
          </div>
          
          {/* Radar Chart */}
          <div className="relative mx-auto" style={{ width: '280px', height: '280px' }}>
            <svg viewBox="0 0 280 280" className="w-full h-full">
              {/* Background grid circles */}
              {[0.25, 0.5, 0.75, 1].map((scale, i) => (
                <polygon
                  key={i}
                  points={Array.from({ length: 12 }, (_, month) => {
                    const angle = (month * 30 - 90) * (Math.PI / 180)
                    const radius = 100 * scale
                    const x = 140 + radius * Math.cos(angle)
                    const y = 140 + radius * Math.sin(angle)
                    return `${x},${y}`
                  }).join(' ')}
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity="0.1"
                  strokeWidth="1"
                />
              ))}
              
              {/* Axis lines */}
              {Array.from({ length: 12 }, (_, month) => {
                const angle = (month * 30 - 90) * (Math.PI / 180)
                const x = 140 + 100 * Math.cos(angle)
                const y = 140 + 100 * Math.sin(angle)
                return (
                  <line
                    key={month}
                    x1="140"
                    y1="140"
                    x2={x}
                    y2={y}
                    stroke="currentColor"
                    strokeOpacity="0.1"
                    strokeWidth="1"
                  />
                )
              })}
              
              {/* Data polygon */}
              {(() => {
                const currentYear = new Date().getFullYear()
                const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
                
                // Calculate monthly costs for each calendar month
                const monthlyData = Array.from({ length: 12 }, (_, monthIndex) => {
                  return activeSubscriptions.reduce((sum, sub) => {
                    const startDate = new Date(sub.startDate || sub.date)
                    const subStartMonth = startDate.getMonth()
                    const subStartYear = startDate.getFullYear()
                    
                    // Check if subscription was active in this month of the current year
                    // Subscription is active if it started before or during this month
                    if (subStartYear < currentYear || (subStartYear === currentYear && subStartMonth <= monthIndex)) {
                      return sum + getMonthlyCostFromDb(sub)
                    }
                    return sum
                  }, 0)
                })
                
                const maxValue = Math.max(...monthlyData, 1)
                
                const points = monthlyData.map((value, monthIndex) => {
                  const angle = (monthIndex * 30 - 90) * (Math.PI / 180)
                  const normalizedValue = value / maxValue
                  const radius = 90 * Math.max(normalizedValue, 0.05) // Minimum radius to show a point
                  const x = 140 + radius * Math.cos(angle)
                  const y = 140 + radius * Math.sin(angle)
                  return `${x},${y}`
                }).join(' ')
                
                return (
                  <>
                    <polygon
                      points={points}
                      fill="rgba(59, 130, 246, 0.2)"
                      stroke="#3B82F6"
                      strokeWidth="2"
                    />
                    {/* Data points */}
                    {monthlyData.map((value, monthIndex) => {
                      const angle = (monthIndex * 30 - 90) * (Math.PI / 180)
                      const normalizedValue = value / maxValue
                      const radius = 90 * Math.max(normalizedValue, 0.05)
                      const x = 140 + radius * Math.cos(angle)
                      const y = 140 + radius * Math.sin(angle)
                      return (
                        <circle
                          key={monthIndex}
                          cx={x}
                          cy={y}
                          r={hoveredMonth === monthIndex ? 6 : 4}
                          fill={hoveredMonth === monthIndex ? '#60A5FA' : '#3B82F6'}
                          stroke={hoveredMonth === monthIndex ? '#fff' : 'none'}
                          strokeWidth="2"
                          className="cursor-pointer transition-all duration-150"
                          style={{ filter: hoveredMonth === monthIndex ? 'drop-shadow(0 0 8px rgba(59, 130, 246, 0.6))' : 'none' }}
                          onMouseEnter={() => {
                            setHoveredMonth(monthIndex)
                            setHoveredMonthData({ name: monthNames[monthIndex], cost: value })
                          }}
                          onMouseLeave={() => {
                            setHoveredMonth(null)
                            setHoveredMonthData({ name: '', cost: 0 })
                          }}
                        />
                      )
                    })}
                  </>
                )
              })()}
              
              {/* Month labels */}
              {['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map((month, i) => {
                const angle = (i * 30 - 90) * (Math.PI / 180)
                const x = 140 + 120 * Math.cos(angle)
                const y = 140 + 120 * Math.sin(angle)
                return (
                  <text
                    key={month}
                    x={x}
                    y={y}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    className="fill-muted-foreground text-xs"
                    style={{ fontSize: '10px' }}
                  >
                    {month}
                  </text>
                )
              })}
            </svg>
            
            {/* Center info on hover */}
            {hoveredMonth !== null && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <motion.div 
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="text-center bg-card/90 backdrop-blur-sm rounded-xl px-4 py-3 border border-border shadow-lg"
                >
                  <p className="text-lg font-bold text-primary">${hoveredMonthData.cost.toFixed(0)}</p>
                  <p className="text-xs text-muted-foreground">{hoveredMonthData.name}</p>
                </motion.div>
              </div>
            )}
          </div>
          
          {/* Bottom stats */}
          <div className="flex items-center justify-center gap-8 mt-6 pt-6 border-t border-border">
            <div className="flex items-center gap-2">
              <Calendar className="text-muted-foreground" size={18} />
              <div>
                <p className="text-lg font-bold">${totalAnnualSpend.toFixed(0)}</p>
                <p className="text-xs text-muted-foreground">Yearly Payment Forecast</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <DollarSign className="text-muted-foreground" size={18} />
              <div>
                <p className="text-lg font-bold">${avgSubscriptionCost.toFixed(0)}</p>
                <p className="text-xs text-muted-foreground">Average Monthly Cost</p>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Category-Based Pie Chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
          className="bg-card border border-border rounded-xl p-6"
        >
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-semibold">Statistics</h3>
              <p className="text-sm text-muted-foreground">
                You have {activeSubscriptions.length} active subscriptions in {new Date().getFullYear()}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button className="px-3 py-1 bg-muted rounded-lg text-sm font-medium">Year</button>
              <button className="px-3 py-1 bg-primary text-primary-foreground rounded-lg text-sm font-medium">Category</button>
            </div>
          </div>
          
          {/* Pie Chart */}
          <div className="relative mx-auto flex items-center justify-center" style={{ width: '220px', height: '220px' }}>
            <svg viewBox="0 0 200 200" className="w-full h-full">
              {(() => {
                let currentAngle = -90 // Start from top
                const totalAmount = categoryData.reduce((sum, cat) => sum + cat.amount, 0)
                const gapAngle = 5 // Gap between slices in degrees
                
                return categoryData.map((category, index) => {
                  const percentage = (category.amount / totalAmount) * 100
                  const angle = (percentage / 100) * 360 - gapAngle // Subtract gap from each slice
                  const endAngle = currentAngle + angle
                  
                  // Calculate path for pie slice
                  const startRad = (currentAngle * Math.PI) / 180
                  const endRad = (endAngle * Math.PI) / 180
                  const radius = 80
                  const innerRadius = 75 // Ring width = 80 - 75 = 5 pixels
                  
                  const x1 = 100 + radius * Math.cos(startRad)
                  const y1 = 100 + radius * Math.sin(startRad)
                  const x2 = 100 + radius * Math.cos(endRad)
                  const y2 = 100 + radius * Math.sin(endRad)
                  
                  const x3 = 100 + innerRadius * Math.cos(endRad)
                  const y3 = 100 + innerRadius * Math.sin(endRad)
                  const x4 = 100 + innerRadius * Math.cos(startRad)
                  const y4 = 100 + innerRadius * Math.sin(startRad)
                  
                  const largeArc = angle > 180 ? 1 : 0
                  
                  // Calculate the middle path for the stroke
                  const midRadius = (radius + innerRadius) / 2
                  const strokeWidth = radius - innerRadius
                  
                  const midX1 = 100 + midRadius * Math.cos(startRad)
                  const midY1 = 100 + midRadius * Math.sin(startRad)
                  const midX2 = 100 + midRadius * Math.cos(endRad)
                  const midY2 = 100 + midRadius * Math.sin(endRad)
                  
                  const strokePath = `
                    M ${midX1} ${midY1}
                    A ${midRadius} ${midRadius} 0 ${largeArc} 1 ${midX2} ${midY2}
                  `
                  
                  // Get color with grey default, only show color on hover
                  const baseColor = colors[index % colors.length]
                  const isHovered = hoveredCategory === index
                  const fillColor = isHovered ? baseColor : '#6B7280' // Grey when not hovered
                  
                  const slice = (
                    <path
                      key={category.name}
                      d={strokePath}
                      fill="none"
                      stroke={fillColor}
                      strokeWidth={strokeWidth}
                      strokeLinecap="round"
                      className="cursor-pointer transition-all duration-200"
                      style={{ 
                        transformOrigin: '100px 100px',
                        transform: isHovered ? 'scale(1.05)' : 'scale(1)'
                      }}
                      onMouseEnter={() => setHoveredCategory(index)}
                      onMouseLeave={() => setHoveredCategory(null)}
                    />
                  )
                  
                  currentAngle = endAngle + gapAngle // Add gap before next slice
                  return slice
                })
              })()}
              
              {/* Center circle for donut effect */}
              <circle cx="100" cy="100" r="45" fill="currentColor" className="fill-card" />
              
              {/* Center text - show hovered category or total */}
              {hoveredCategory !== null ? (
                <>
                  <text x="100" y="95" textAnchor="middle" className="fill-foreground text-base font-bold">
                    {categoryData[hoveredCategory].name}
                  </text>
                  <text x="100" y="110" textAnchor="middle" className="fill-muted-foreground text-xs">
                    {((categoryData[hoveredCategory].amount / totalMonthlySpend) * 100).toFixed(1)}%
                  </text>
                </>
              ) : (
                <>
                  <text x="100" y="95" textAnchor="middle" className="fill-foreground text-xl font-bold">
                    ${totalMonthlySpend.toFixed(0)}
                  </text>
                  <text x="100" y="110" textAnchor="middle" className="fill-muted-foreground text-xs">
                    Total
                  </text>
                </>
              )}
            </svg>
          </div>
          
          {/* Bottom stats */}
          <div className="flex items-center justify-center gap-8 mt-6 pt-6 border-t border-border">
            <div className="flex items-center gap-2">
              <Calendar className="text-muted-foreground" size={18} />
              <div>
                <p className="text-lg font-bold">${totalAnnualSpend.toFixed(0)}</p>
                <p className="text-xs text-muted-foreground">Yearly Payment Forecast</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <DollarSign className="text-muted-foreground" size={18} />
              <div>
                <p className="text-lg font-bold">${avgSubscriptionCost.toFixed(0)}</p>
                <p className="text-xs text-muted-foreground">Average Monthly Cost</p>
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Payment Analytics (if available) */}
      {paymentAnalytics && paymentAnalytics.analytics && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-card border border-border rounded-xl p-6"
        >
          <h3 className="text-lg font-semibold mb-4">Payment History</h3>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <p className="text-sm text-muted-foreground mb-1">Total Payments</p>
              <p className="text-xl font-bold">{paymentAnalytics.analytics.totalPayments}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground mb-1">Total Paid</p>
              <p className="text-xl font-bold">${paymentAnalytics.analytics.totalAmount?.toFixed(2) || '0.00'}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground mb-1">Average Payment</p>
              <p className="text-xl font-bold">${paymentAnalytics.analytics.avgAmount?.toFixed(2) || '0.00'}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground mb-1">On-Time Rate</p>
              <p className="text-xl font-bold text-green-500">
                {paymentAnalytics.analytics.onTimePercentage?.toFixed(0) || 0}%
              </p>
            </div>
          </div>
        </motion.div>
      )}

      {/* Category Breakdown & Billing Cycle */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Category Spending */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="bg-card border border-border rounded-xl p-6"
        >
          <h3 className="text-lg font-semibold mb-4">Spending by Category</h3>
          <div className="space-y-3">
            {categoryData.map((category, index) => {
              const percentage = (category.amount / totalMonthlySpend) * 100
              return (
                <div key={category.name}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium">{category.name}</span>
                    <span className="text-sm font-bold">${category.amount.toFixed(2)}</span>
                  </div>
                  <div className="w-full bg-muted rounded-full h-2">
                    <div
                      className="h-2 rounded-full transition-all duration-500"
                      style={{
                        width: `${percentage}%`,
                        backgroundColor: colors[index % colors.length]
                      }}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">{percentage.toFixed(1)}% of total</p>
                </div>
              )
            })}
          </div>
        </motion.div>

        {/* Billing Cycle Distribution */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="bg-card border border-border rounded-xl p-6"
        >
          <h3 className="text-lg font-semibold mb-4">Billing Cycle Distribution</h3>
          <div className="space-y-4">
            {Object.entries(billingCycleDistribution).map(([cycle, count], index) => {
              const percentage = (count / activeSubscriptions.length) * 100
              return (
                <div key={cycle}>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: colors[index % colors.length] }}
                      />
                      <span className="text-sm font-medium capitalize">{cycle}</span>
                    </div>
                    <span className="text-sm font-bold">{count} subscriptions</span>
                  </div>
                  <div className="w-full bg-muted rounded-full h-2">
                    <div
                      className="h-2 rounded-full transition-all duration-500"
                      style={{
                        width: `${percentage}%`,
                        backgroundColor: colors[index % colors.length]
                      }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </motion.div>
      </div>

      {/* Three Column Layout for Subscriptions, Payments, and History */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Top Expensive Subscriptions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="bg-card border border-border rounded-xl p-6"
        >
          <h3 className="text-lg font-semibold mb-4">Most Expensive Subscriptions</h3>
          <div className="space-y-3">
            {topExpensive.map((sub, index) => {
              const monthlyCost = getMonthlyCostFromDb(sub)
              const percentage = (monthlyCost / totalMonthlySpend) * 100
              return (
                <div key={sub._id || index} className="flex items-center gap-4">
                  <div className="flex-shrink-0">
                    <ServiceIcon service={sub.service} size={32} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium truncate">{sub.service?.name || sub.serviceName}</span>
                      <span className="text-sm font-bold ml-2">${monthlyCost.toFixed(2)}/mo</span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-2">
                      <div
                        className="h-2 rounded-full transition-all duration-500"
                        style={{
                          width: `${percentage}%`,
                          backgroundColor: colors[index % colors.length]
                        }}
                      />
                    </div>
                    <p className="text-xs text-muted-foreground mt-1 capitalize">
                      {sub.billingCycle} • {percentage.toFixed(1)}% of budget
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        </motion.div>

        {/* Upcoming Payments Timeline */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
          className="bg-card border border-border rounded-xl p-6"
        >
          <h3 className="text-lg font-semibold mb-4">Upcoming Payments (Next 30 Days)</h3>
          {upcomingPayments.length > 0 ? (
            <div className="space-y-3">
              {upcomingPayments.map((sub, index) => {
                // Use startDate if it's in the future (new subscription), otherwise use nextBillingDate
                const startDate = sub.startDate ? new Date(sub.startDate) : null
                const isNewSubscription = startDate && startDate > today
                const dueDate = isNewSubscription ? startDate : new Date(sub.nextBillingDate || sub.date)
                const daysUntil = Math.ceil((dueDate - today) / (1000 * 60 * 60 * 24))
                return (
                  <div key={sub._id || index} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <ServiceIcon service={sub.service} size={32} />
                      <div>
                        <p className="font-medium">
                          {sub.service?.name || sub.serviceName}
                          {isNewSubscription && (
                            <span className="ml-2 text-xs px-1.5 py-0.5 bg-green-500/10 text-green-500 rounded">New</span>
                          )}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {formatBillingDate(dueDate, 'MMM d, yyyy')} • {daysUntil} {daysUntil === 1 ? 'day' : 'days'}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold">${(sub.cost?.amount || sub.cost || 0).toFixed(2)}</p>
                      <p className="text-xs text-muted-foreground capitalize">{sub.billingCycle}</p>
                    </div>
                  </div>
                )
              })}
              <div className="pt-3 border-t border-border flex items-center justify-between">
                <span className="font-medium">Total Due (30 days)</span>
                <span className="text-xl font-bold text-primary">${upcomingTotal.toFixed(2)}</span>
              </div>
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <Clock className="mx-auto mb-2" size={32} />
              <p>No payments due in the next 30 days</p>
            </div>
          )}
        </motion.div>

        {/* Recent Payment History */}
        {paymentHistory.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.9 }}
            className="bg-card border border-border rounded-xl p-6"
          >
            <h3 className="text-lg font-semibold mb-4">Recent Payment History</h3>
            <div className="space-y-2">
              {paymentHistory.slice(0, 10).map((payment, index) => {
                const paymentDate = new Date(payment.paymentDate)
                const isOnTime = payment.isOnTime || new Date(payment.paymentDate) <= new Date(payment.dueDate)
                return (
                  <div key={payment._id || index} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className={`w-2 h-2 rounded-full ${isOnTime ? 'bg-green-500' : 'bg-red-500'}`} />
                      <div>
                        <p className="font-medium">{payment.serviceName}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatBillingDate(paymentDate, 'MMM d, yyyy')}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold">${payment.amount.toFixed(2)}</p>
                      <p className="text-xs text-muted-foreground">{payment.currency}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          </motion.div>
        )}
      </div>

      {/* Insights & Recommendations */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.0 }}
        className="bg-gradient-to-br from-indigo-500/10 to-purple-600/5 border border-indigo-500/20 rounded-xl p-6"
      >
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <TrendingUp className="text-indigo-500" size={20} />
          Insights & Recommendations
        </h3>
        <div className="space-y-3">
          {totalMonthlySpend > 100 && (
            <div className="flex items-start gap-3 p-3 bg-card rounded-lg">
              <AlertCircle className="text-yellow-500 flex-shrink-0 mt-0.5" size={18} />
              <div>
                <p className="font-medium text-sm">High Monthly Spending</p>
                <p className="text-xs text-muted-foreground">
                  You're spending ${totalMonthlySpend.toFixed(2)}/month. Consider reviewing subscriptions you rarely use.
                </p>
              </div>
            </div>
          )}
          {canceledSubscriptions.length > 0 && (
            <div className="flex items-start gap-3 p-3 bg-card rounded-lg">
              <CheckCircle className="text-green-500 flex-shrink-0 mt-0.5" size={18} />
              <div>
                <p className="font-medium text-sm">Active Savings</p>
                <p className="text-xs text-muted-foreground">
                  You've canceled {canceledSubscriptions.length} subscription{canceledSubscriptions.length !== 1 ? 's' : ''}, great job managing your expenses!
                </p>
              </div>
            </div>
          )}
          {activeSubscriptions.length > 10 && (
            <div className="flex items-start gap-3 p-3 bg-card rounded-lg">
              <AlertCircle className="text-blue-500 flex-shrink-0 mt-0.5" size={18} />
              <div>
                <p className="font-medium text-sm">Many Active Subscriptions</p>
                <p className="text-xs text-muted-foreground">
                  You have {activeSubscriptions.length} active subscriptions. Review if all are still needed.
                </p>
              </div>
            </div>
          )}
          {upcomingPayments.length > 5 && (
            <div className="flex items-start gap-3 p-3 bg-card rounded-lg">
              <Clock className="text-orange-500 flex-shrink-0 mt-0.5" size={18} />
              <div>
                <p className="font-medium text-sm">Busy Payment Schedule</p>
                <p className="text-xs text-muted-foreground">
                  You have {upcomingPayments.length} payments due in the next 30 days totaling ${upcomingTotal.toFixed(2)}.
                </p>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  )
}

const SubscriptionBreakdownModal = ({ isOpen, onClose, type, subscriptions, globalSearchTerm = '', selectedCategory = 'all', getMonthlyCostFromDb, getAnnualCostFromDb }) => {
  if (!isOpen) return null

  const getModalTitle = () => {
    switch(type) {
      case 'monthly': return 'Monthly Cost Breakdown'
      case 'annual': return 'Annual Cost Breakdown'
      case 'active': return 'Active Subscriptions'
      case 'upcoming': return 'Upcoming Payments (Next 7 Days)'
      default: return 'Subscription Details'
    }
  }

  const getFilteredSubscriptions = () => {
    let filtered = subscriptions

    // Filter by search term
    if (globalSearchTerm) {
      filtered = filtered.filter(sub =>
        sub.service.name.toLowerCase().includes(globalSearchTerm.toLowerCase()) ||
        sub.service.category.toLowerCase().includes(globalSearchTerm.toLowerCase())
      )
    }

    // Filter by category
    if (selectedCategory !== 'all') {
      filtered = filtered.filter(sub => 
        sub.service.category.toLowerCase() === selectedCategory.toLowerCase()
      )
    }

    // Additional filtering for specific modal types
    if (type === 'upcoming') {
      const today = new Date()
      const nextWeek = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000)
      const todayStr = today.toISOString().split('T')[0]
      const nextWeekStr = nextWeek.toISOString().split('T')[0]
      filtered = filtered.filter(sub => sub.date >= todayStr && sub.date <= nextWeekStr)
    }

    return filtered
  }

  const getCostDisplay = (subscription) => {
    if (type === 'annual') {
      return `$${getAnnualCostFromDb(subscription).toFixed(2)}`
    }
    return `$${getMonthlyCostFromDb(subscription).toFixed(2)}`
  }

  const getTotalCost = () => {
    const filteredSubs = getFilteredSubscriptions()
    if (type === 'annual') {
      return filteredSubs.reduce((sum, sub) => sum + getAnnualCostFromDb(sub), 0)
    }
    return filteredSubs.reduce((sum, sub) => sum + getMonthlyCostFromDb(sub), 0)
  }

  const filteredSubscriptions = getFilteredSubscriptions()
  const totalCost = getTotalCost()

  return (
    <div className="modal-overlay" onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.9 }}
        className="modal-content max-w-2xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold">{getModalTitle()}</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground p-2">
            <X size={20} />
          </button>
        </div>

        {/* Total Cost Summary */}
        <div className="bg-card border border-border rounded-xl p-4 mb-6">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">
              {type === 'upcoming' ? 'Total Due' : `Total ${type === 'annual' ? 'Annual' : 'Monthly'} Cost`}
            </span>
            <span className="text-2xl font-bold text-primary">${totalCost.toFixed(2)}</span>
          </div>
          <div className="text-sm text-muted-foreground mt-1">
            {filteredSubscriptions.length} subscription{filteredSubscriptions.length !== 1 ? 's' : ''}
          </div>
        </div>

        {/* Subscription List */}
        <div className="max-h-96 overflow-y-auto scrollbar-hide">
          <div className="space-y-3">
            {filteredSubscriptions.map((subscription, index) => (
              <motion.div
                key={subscription._id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className="bg-card border border-border rounded-lg p-4 hover:border-primary/50 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <ServiceIcon service={subscription.service} size={32} />
                    <h3 className="font-normal">{subscription.service.name}</h3>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-lg font-normal">{getCostDisplay(subscription)}</div>
                    <button className="px-3 py-1 text-xs bg-destructive text-destructive-foreground rounded-lg hover:bg-destructive/80 transition-colors">
                      Cancel
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* No subscriptions message */}
        {filteredSubscriptions.length === 0 && (
          <div className="text-center py-8">
            <div className="text-muted-foreground mb-2">
              {type === 'upcoming' ? 'No upcoming payments in the next 7 days' : 'No subscriptions found'}
            </div>
          </div>
        )}

        <div className="mt-6 flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-3 bg-muted text-muted-foreground rounded-xl hover:bg-muted/80 transition-colors"
          >
            Close
          </button>
          {type === 'monthly' && (
            <button
              onClick={() => {
                // Show annual breakdown
                onClose()
                // This would trigger opening the annual modal
              }}
              className="flex-1 py-3 bg-primary text-primary-foreground rounded-xl hover:bg-primary/90 transition-colors"
            >
              View Annual
            </button>
          )}
        </div>
      </motion.div>
    </div>
  )
}

const ThemeToggle = ({ theme, onToggle }) => (
  <motion.button
    whileHover={{ scale: 1.05 }}
    whileTap={{ scale: 0.95 }}
    onClick={onToggle}
    className="p-2 sm:p-3 bg-card border border-border rounded-full hover:bg-muted transition-colors"
    aria-label="Toggle theme"
  >
    {theme === 'dark' ? (
      <Sun className="w-4 h-4 sm:w-5 sm:h-5 text-yellow-500" />
    ) : (
      <Moon className="w-4 h-4 sm:w-5 sm:h-5 text-blue-500" />
    )}
  </motion.button>
)

// Main App Component
const SubscriptionManager = () => {
  const { user, logout } = useAuth()
  const [subscriptions, setSubscriptions] = useState([])
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false)
  const [detailsType, setDetailsType] = useState('')
  const [selectedDate, setSelectedDate] = useState('')
  const [editSubscriptionId, setEditSubscriptionId] = useState(null)
  const [cancelConfirmationOpen, setCancelConfirmationOpen] = useState(false)
  const [subscriptionToCancel, setSubscriptionToCancel] = useState(null)
  const [deleteConfirmationOpen, setDeleteConfirmationOpen] = useState(false)
  const [subscriptionToDelete, setSubscriptionToDelete] = useState(null)
  const [selectedSubscriptions, setSelectedSubscriptions] = useState(new Set())
  const [archivedModalOpen, setArchivedModalOpen] = useState(false)
  const [selectedArchivedSubscription, setSelectedArchivedSubscription] = useState(null)
  const [bulkDeleteConfirmationOpen, setBulkDeleteConfirmationOpen] = useState(false)
  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  })
  
  // Add keyboard navigation for months
  useEffect(() => {
    const handleKeyPress = (e) => {
      // Only handle if no input/textarea is focused and modal isn't open
      if (isModalOpen || isDetailsModalOpen || e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
        return;
      }
      
      const bounds = getMonthNavigationBounds();
      
      if (e.key === 'ArrowLeft' && e.ctrlKey) {
        // Ctrl + Left Arrow = Previous month
        e.preventDefault();
        const { addMonths, getTime } = require('date-fns');
        const prevMonth = addMonths(currentMonth, -1);
        if (getTime(prevMonth) >= getTime(bounds.minMonth)) {
          setCurrentMonth(prevMonth);
        }
      } else if (e.key === 'ArrowRight' && e.ctrlKey) {
        // Ctrl + Right Arrow = Next month
        e.preventDefault();
        const { addMonths, getTime } = require('date-fns');
        const nextMonth = addMonths(currentMonth, 1);
        if (getTime(nextMonth) <= getTime(bounds.maxMonth)) {
          setCurrentMonth(nextMonth);
        }
      } else if (e.key === 'Home' && e.ctrlKey) {
        // Ctrl + Home = Current month
        e.preventDefault();
        setCurrentMonth(bounds.currentMonth);
      }
    };
    
    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [currentMonth, isModalOpen, isDetailsModalOpen])
  const [isClient, setIsClient] = useState(false)
  const [toast, setToast] = useState(null)
  const [theme, setTheme] = useState('dark')
  const [isLoading, setIsLoading] = useState(true)
  const [viewMode, setViewMode] = useState('calendar') // 'calendar' or 'list'
  const [activeView, setActiveView] = useState('dashboard') // sidebar navigation
  const [sidebarOpen, setSidebarOpen] = useState(true) // Start with sidebar open
  const [globalSearchTerm, setGlobalSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [isSearchExpanded, setIsSearchExpanded] = useState(false)
  const [selectedTags, setSelectedTags] = useState(new Set())
  
  // Show toast notification - defined early so it can be used in other callbacks
  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type })
  }, [])

  // Hide toast notification
  const hideToast = useCallback(() => {
    setToast(null)
  }, [])
  
  const [stats, setStats] = useState({
    totalMonthlyCost: '0.00',
    totalAnnualCost: '0.00',
    activeSubscriptions: 0,
    upcomingPayments: 0,
    mostExpensive: { name: 'None', cost: '0.00', service: null }
  })

  // Fetch subscriptions from API
  const fetchSubscriptions = useCallback(async () => {
    try {
      const response = await fetch('/api/subscriptions', {
        credentials: 'include'
      })
      const data = await response.json()
      
      if (data.success) {
        // Transform the data to match the expected format
        const transformedSubscriptions = data.subscriptions.map(sub => ({
          ...sub,
          // Add the expected structure for calendar compatibility
          date: sub.nextBillingDate || sub.startDate, // Map nextBillingDate to date for calendar, fallback to startDate
          service: {
            name: sub.serviceName || 'Unknown Service',
            category: sub.category?.name || 'Other',
            icon: sub.serviceLogo || sub.serviceIcon || '' // Use saved logo first
          },
          // Keep the original cost structure intact for proper cost calculations
          // cost: sub.cost (keep original structure: { amount: Number, currency: String })
          currency: sub.cost?.currency || 'USD'
        }))
        
        console.log('Raw subscription data from API:', data.subscriptions)
        console.log('Transformed subscriptions for calendar:', transformedSubscriptions.map(sub => ({
          name: sub.service?.name,
          date: sub.date,
          nextBillingDate: sub.nextBillingDate,
          startDate: sub.startDate,
          cost: sub.cost,
          billingCycle: sub.billingCycle
        })))
        
        setSubscriptions(transformedSubscriptions)
        calculateStats(transformedSubscriptions)
      } else {
        showToast('Failed to load subscriptions', 'error')
      }
    } catch (error) {
      console.error('Error fetching subscriptions:', error)
      showToast('Error loading subscriptions', 'error')
    }
  }, [])

  // Create new subscription
  const createSubscription = useCallback(async (subscriptionData) => {
    try {
      const response = await fetch('/api/subscriptions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(subscriptionData)
      })
      
      const data = await response.json()
      
      if (data.success) {
        await fetchSubscriptions() // Refresh the list
        showToast('Subscription created successfully!', 'success')
        return { success: true }
      } else {
        showToast(data.message || 'Failed to create subscription', 'error')
        return { success: false, message: data.message }
      }
    } catch (error) {
      console.error('Error creating subscription:', error)
      showToast('Error creating subscription', 'error')
      return { success: false, message: 'Network error' }
    }
  }, [fetchSubscriptions])

  // Update subscription
  const updateSubscription = useCallback(async (id, subscriptionData) => {
    try {
      const response = await fetch(`/api/subscriptions/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(subscriptionData)
      })
      
      const data = await response.json()
      
      if (data.success) {
        await fetchSubscriptions() // Refresh the list
        showToast('Subscription updated successfully!', 'success')
        return { success: true }
      } else {
        showToast(data.message || 'Failed to update subscription', 'error')
        return { success: false, message: data.message }
      }
    } catch (error) {
      console.error('Error updating subscription:', error)
      showToast('Error updating subscription', 'error')
      return { success: false, message: 'Network error' }
    }
  }, [fetchSubscriptions])

  // Cancel subscription
  const cancelSubscription = useCallback(async (id) => {
    try {
      const response = await fetch(`/api/subscriptions/${id}/cancel`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          mode: 'IMMEDIATE',
          cancelReason: 'User initiated cancellation'
        })
      })
      
      const data = await response.json()
      
      if (data.success) {
        await fetchSubscriptions() // Refresh the list
        showToast('Subscription canceled successfully!', 'success')
        return { success: true }
      } else {
        showToast(data.message || 'Failed to cancel subscription', 'error')
        return { success: false, message: data.message }
      }
    } catch (error) {
      console.error('Error canceling subscription:', error)
      showToast('Error canceling subscription', 'error')
      return { success: false, message: 'Network error' }
    }
  }, [fetchSubscriptions])

  // Pause subscription
  const pauseSubscription = useCallback(async (id) => {
    try {
      const response = await fetch(`/api/subscriptions/${id}/pause`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        }
      })
      
      const data = await response.json()
      
      if (data.success) {
        await fetchSubscriptions() // Refresh the list
        showToast('Subscription paused successfully!', 'success')
        return { success: true }
      } else {
        showToast(data.message || 'Failed to pause subscription', 'error')
        return { success: false, message: data.message }
      }
    } catch (error) {
      console.error('Error pausing subscription:', error)
      showToast('Error pausing subscription', 'error')
      return { success: false, message: 'Network error' }
    }
  }, [fetchSubscriptions, showToast])

  // Unpause (resume) subscription
  const unpauseSubscription = useCallback(async (id) => {
    try {
      const response = await fetch(`/api/subscriptions/${id}/unpause`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        }
      })
      
      const data = await response.json()
      
      if (data.success) {
        await fetchSubscriptions() // Refresh the list
        showToast('Subscription resumed successfully!', 'success')
        return { success: true }
      } else {
        showToast(data.message || 'Failed to resume subscription', 'error')
        return { success: false, message: data.message }
      }
    } catch (error) {
      console.error('Error resuming subscription:', error)
      showToast('Error resuming subscription', 'error')
      return { success: false, message: 'Network error' }
    }
  }, [fetchSubscriptions, showToast])
  
  // Handle cancel confirmation
  const handleCancelConfirmation = useCallback((subscription) => {
    setSubscriptionToCancel(subscription)
    setCancelConfirmationOpen(true)
  }, [])
  
  // Confirm cancellation
  const confirmCancel = useCallback(async () => {
    if (subscriptionToCancel?._id) {
      await cancelSubscription(subscriptionToCancel._id)
    }
    setCancelConfirmationOpen(false)
    setSubscriptionToCancel(null)
  }, [subscriptionToCancel, cancelSubscription])
  
  // Handle delete confirmation
  const handleDeleteConfirmation = useCallback((subscription) => {
    setSubscriptionToDelete(subscription)
    setDeleteConfirmationOpen(true)
  }, [])
  
  // Handle opening archived subscription modal
  const handleArchivedSubscriptionClick = useCallback((subscription) => {
    setSelectedArchivedSubscription(subscription)
    setArchivedModalOpen(true)
  }, [])
  
  // Delete subscription (only cancelled ones)
  const deleteSubscription = useCallback(async (subscriptionId) => {
    try {
      const response = await fetch(`/api/subscriptions/${subscriptionId}`, {
        method: 'DELETE',
        credentials: 'include'
      })
      
      const data = await response.json()
      
      if (data.success) {
        showToast('Subscription permanently deleted', 'success')
        await fetchSubscriptions()
        return { success: true }
      } else {
        showToast(data.message || 'Failed to delete subscription', 'error')
        return { success: false, message: data.message }
      }
    } catch (error) {
      console.error('Error deleting subscription:', error)
      showToast('Error deleting subscription', 'error')
      return { success: false, message: 'Network error' }
    }
  }, [fetchSubscriptions, showToast])
  
  // Confirm delete
  const confirmDelete = useCallback(async () => {
    if (subscriptionToDelete?._id) {
      await deleteSubscription(subscriptionToDelete._id)
    }
    setDeleteConfirmationOpen(false)
    setSubscriptionToDelete(null)
  }, [subscriptionToDelete, deleteSubscription])
  
  // Handle bulk delete
  const handleBulkDelete = useCallback(() => {
    if (selectedSubscriptions.size > 0) {
      setBulkDeleteConfirmationOpen(true)
    }
  }, [selectedSubscriptions])
  
  // Confirm bulk delete
  const confirmBulkDelete = useCallback(async () => {
    const deletePromises = Array.from(selectedSubscriptions).map(id => deleteSubscription(id))
    await Promise.all(deletePromises)
    setSelectedSubscriptions(new Set())
    setBulkDeleteConfirmationOpen(false)
  }, [selectedSubscriptions, deleteSubscription])
  
  // Toggle subscription selection
  const toggleSubscriptionSelection = useCallback((subscriptionId) => {
    setSelectedSubscriptions(prev => {
      const newSet = new Set(prev)
      if (newSet.has(subscriptionId)) {
        newSet.delete(subscriptionId)
      } else {
        newSet.add(subscriptionId)
      }
      return newSet
    })
  }, [])
  
  // Toggle select all
  const toggleSelectAll = useCallback((canceledSubs) => {
    if (selectedSubscriptions.size === canceledSubs.length) {
      setSelectedSubscriptions(new Set())
    } else {
      setSelectedSubscriptions(new Set(canceledSubs.map(sub => sub._id)))
    }
  }, [selectedSubscriptions])

  // Calculate stats from real subscription data
  const calculateStats = useCallback((subscriptionData = subscriptions) => {
    if (!subscriptionData.length) {
      setStats({
        totalMonthlyCost: '0.00',
        totalAnnualCost: '0.00',
        activeSubscriptions: 0,
        upcomingPayments: 0,
        mostExpensive: { name: 'None', cost: '0.00', service: null }
      })
      return
    }

    // Filter out paused subscriptions from cost calculations
    const activeSubs = subscriptionData.filter(sub => sub.status === 'active')
    
    // Calculate cost for subscriptions billing in the CURRENT DISPLAYED MONTH
    // Get all dates in the displayed month
    const monthStart = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1)
    const monthEnd = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0)
    const daysInMonth = monthEnd.getDate()
    
    console.log('💰 Calculating stats for month:', {
      displayedMonth: currentMonth.toLocaleDateString(),
      monthStart: monthStart.toLocaleDateString(),
      monthEnd: monthEnd.toLocaleDateString(),
      daysInMonth,
      activeSubs: activeSubs.length
    })
    
    // Check which subscriptions appear in ANY day of the displayed month using calendar matching logic
    const subsInMonth = activeSubs.filter(sub => {
      // Check if this subscription appears on any day in the month
      for (let day = 1; day <= daysInMonth; day++) {
        const dateToCheck = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day)
        if (doesSubscriptionMatchDate(sub, dateToCheck)) {
          console.log('✅ Subscription matches a day in month:', {
            name: sub.serviceName || sub.service?.name,
            day: day,
            cost: getMonthlyCostFromDb(sub)
          })
          return true
        }
      }
      
      console.log('⚠️ Subscription does not match any day in month:', {
        name: sub.serviceName || sub.service?.name,
        nextBillingDate: sub.nextBillingDate,
        startDate: sub.startDate
      })
      
      return false
    })
    
    console.log('✅ Total subscriptions in month:', subsInMonth.length, 'Total cost:', subsInMonth.reduce((sum, sub) => sum + getMonthlyCostFromDb(sub), 0))
    
    const totalMonthly = subsInMonth.reduce((sum, sub) => sum + getMonthlyCostFromDb(sub), 0)
    const totalAnnual = activeSubs.reduce((sum, sub) => sum + getAnnualCostFromDb(sub), 0)
    const mostExpensive = activeSubs.length > 0 ? 
      activeSubs.reduce((prev, current) => 
        getMonthlyCostFromDb(current) > getMonthlyCostFromDb(prev) ? current : prev
      ) : null
    
    const today = new Date()
    const nextWeek = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000)
    
    const upcoming = subscriptionData.filter(sub => {
      if (sub.status !== 'active') return false
      
      // Check nextBillingDate
      const billingDate = new Date(sub.nextBillingDate)
      const isBillingUpcoming = billingDate >= today && billingDate <= nextWeek
      
      // Also check startDate for new subscriptions
      const startDate = sub.startDate ? new Date(sub.startDate) : null
      const isNewSubscriptionStarting = startDate && startDate > today && startDate <= nextWeek
      
      return isBillingUpcoming || isNewSubscriptionStarting
    }).length

    setStats({
      totalMonthlyCost: totalMonthly.toFixed(2),
      totalAnnualCost: totalAnnual.toFixed(2),
      activeSubscriptions: activeSubs.length,
      upcomingPayments: upcoming,
      mostExpensive: { 
        name: mostExpensive?.serviceName || 'None', 
        cost: (getMonthlyCostFromDb(mostExpensive) || 0).toFixed(2), 
        service: mostExpensive 
      }
    })
  }, [subscriptions, currentMonth])

  // Limit list data to the displayed month while keeping canceled/paused entries that touch this month
  const subscriptionsForCurrentMonth = useMemo(() => {
    if (!currentMonth || !subscriptions.length) return subscriptions

    const daysInMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0).getDate()
    const isInDisplayedMonth = (rawDate) => {
      if (!rawDate) return false
      const date = new Date(rawDate)
      return date.getFullYear() === currentMonth.getFullYear() && date.getMonth() === currentMonth.getMonth()
    }

    return subscriptions.filter((sub) => {
      // Any occurrence in the displayed month (start, billing, etc.)
      for (let day = 1; day <= daysInMonth; day++) {
        const dateToCheck = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day)
        if (doesSubscriptionMatchDate(sub, dateToCheck)) {
          return true
        }
      }

      // Explicit cancellation in the displayed month
      if (isInDisplayedMonth(sub.cancelEffectiveDate)) {
        return true
      }

      // Paused/canceled events logged in the displayed month
      if (sub.events?.some((evt) => (evt.type === 'PAUSED' || evt.type === 'CANCELED') && isInDisplayedMonth(evt.at))) {
        return true
      }

      return false
    })
  }, [subscriptions, currentMonth])

  // Recalculate stats when currentMonth changes
  useEffect(() => {
    if (subscriptions.length > 0) {
      calculateStats(subscriptions)
    }
  }, [currentMonth, calculateStats, subscriptions])

  // Helper functions to calculate costs from database subscription format
  const getMonthlyCostFromDb = (sub) => {
    if (!sub) return 0
    
    // Handle both database format (cost.amount) and transformed format (cost as number)
    let costAmount = 0
    if (typeof sub.cost === 'object' && sub.cost !== null) {
      costAmount = sub.cost.amount || 0
    } else {
      costAmount = sub.cost || 0
    }
    
    if (!costAmount || isNaN(costAmount)) return 0
    
    // Debug logging
    console.log('getMonthlyCostFromDb:', {
      service: sub.serviceName || sub.service?.name,
      costAmount,
      billingCycle: sub.billingCycle,
      rawCost: sub.cost
    })
    
    switch(sub.billingCycle) {
      case 'weekly':
        return costAmount * 4.33 // Average weeks in a month
      case 'monthly':
        return costAmount
      case 'quarterly':
        return costAmount / 3
      case 'yearly':
        return costAmount / 12
      case 'lifetime':
        return 0 // No recurring cost
      default:
        return costAmount
    }
  }

  const getAnnualCostFromDb = (sub) => {
    if (!sub) return 0
    
    // Handle both database format (cost.amount) and transformed format (cost as number)
    let costAmount = 0
    if (typeof sub.cost === 'object' && sub.cost !== null) {
      costAmount = sub.cost.amount || 0
    } else {
      costAmount = sub.cost || 0
    }
    
    if (!costAmount || isNaN(costAmount)) return 0
    
    // Debug logging
    console.log('getAnnualCostFromDb:', {
      service: sub.serviceName || sub.service?.name,
      costAmount,
      billingCycle: sub.billingCycle,
      rawCost: sub.cost
    })
    
    switch(sub.billingCycle) {
      case 'weekly':
        return costAmount * 52
      case 'monthly':
        return costAmount * 12
      case 'quarterly':
        return costAmount * 4
      case 'yearly':
        return costAmount
      case 'lifetime':
        return costAmount // One-time payment
      default:
        return costAmount * 12
    }
  }

  // Helper function to get subscription status based on payment date
  const getSubscriptionStatus = (paymentDate) => {
    const today = new Date()
    const payment = new Date(paymentDate)
    const diffDays = Math.ceil((payment - today) / (1000 * 60 * 60 * 24))
    
    if (diffDays < 0) return 'overdue'
    if (diffDays <= 3) return 'due-soon'
    if (diffDays <= 7) return 'upcoming'
    return 'normal'
  }

  // Helper function to count upcoming subscriptions by category
  const getUpcomingCount = useCallback((category = 'all') => {
    if (!subscriptions.length) return 0
    
    const today = new Date()
    const nextWeek = new Date()
    nextWeek.setDate(today.getDate() + 7)
    
    return subscriptions.filter(sub => {
      // Check if subscription is due within next 7 days
      const dueDate = new Date(sub.nextBillingDate || sub.date)
      const isDueSoon = dueDate >= today && dueDate <= nextWeek
      
      if (!isDueSoon) return false
      
      // Filter by category
      if (category === 'all') return true
      return sub.service?.category?.toLowerCase() === category.toLowerCase()
    }).length
  }, [subscriptions])

  // Currency conversion helper (static rates for demo)
  const currencyRates = {
    USD: 1,
    EUR: 0.85,
    GBP: 0.73,
    CAD: 1.25,
    AUD: 1.35,
    JPY: 110,
    INR: 75,
    CNY: 6.5
  }

  const convertToUSD = useCallback((amount, currency = 'USD') => {
    return amount / (currencyRates[currency] || 1)
  }, [])

  const formatCurrencyWithUSD = useCallback((amount, currency = 'USD') => {
    if (currency === 'USD') return `$${amount.toFixed(2)}`
    const usdAmount = convertToUSD(amount, currency)
    return `$${usdAmount.toFixed(2)} (${amount.toFixed(2)} ${currency})`
  }, [convertToUSD])

  // Reset calendar to current month when component initializes
  useEffect(() => {
    if (isClient) {
      const now = new Date();
      if (
        currentMonth.getFullYear() < now.getFullYear() || 
        (currentMonth.getFullYear() === now.getFullYear() && 
         currentMonth.getMonth() < now.getMonth())
      ) {
        setCurrentMonth(new Date(now.getFullYear(), now.getMonth(), 1));
      }
    }
  }, [isClient]);

  // Export functions
  const exportToCSV = useCallback(() => {
    const headers = ['Service Name', 'Cost', 'Currency', 'Billing Cycle', 'Category', 'Next Payment', 'Status']
    const csvData = subscriptions.map(sub => [
      sub.service?.name || sub.serviceName || '',
      sub.cost?.amount || sub.cost || '',
      sub.cost?.currency || sub.currency || 'USD',
      sub.billingCycle || '',
      sub.service?.category || sub.category || '',
      sub.date || '',
      getSubscriptionStatus(sub.date)
    ])
    
    const csvContent = [headers, ...csvData]
      .map(row => row.map(field => `"${field}"`).join(','))
      .join('\n')
    
    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `subscriptions-${new Date().toISOString().split('T')[0]}.csv`
    link.click()
    URL.revokeObjectURL(url)
    showToast('Subscriptions exported to CSV', 'success')
  }, [subscriptions, showToast])

  const exportToJSON = useCallback(() => {
    const exportData = {
      exportDate: new Date().toISOString(),
      totalSubscriptions: subscriptions.length,
      totalMonthlyCost: subscriptions.reduce((sum, sub) => sum + getMonthlyCost(sub), 0),
      subscriptions: subscriptions.map(sub => ({
        serviceName: sub.service?.name || sub.serviceName || '',
        cost: sub.cost?.amount || sub.cost || '',
        currency: sub.cost?.currency || sub.currency || 'USD',
        billingCycle: sub.billingCycle || '',
        category: sub.service?.category || sub.category || '',
        nextPayment: sub.date || '',
        status: getSubscriptionStatus(sub.date),
        tags: sub.tags || []
      }))
    }
    
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `subscriptions-${new Date().toISOString().split('T')[0]}.json`
    link.click()
    URL.revokeObjectURL(url)
    showToast('Subscriptions exported to JSON', 'success')
  }, [subscriptions, showToast])

  // Email export function
  const exportToEmail = useCallback(async () => {
    try {
      // Prepare subscription data for email
      const subscriptionData = subscriptions.map(sub => ({
        serviceName: sub.service?.name || sub.serviceName || 'Unknown Service',
        cost: sub.cost?.amount || sub.cost || 0,
        currency: sub.cost?.currency || sub.currency || 'USD',
        billingCycle: sub.billingCycle || 'monthly',
        category: sub.service?.category || sub.category || 'Other',
        nextPayment: sub.date || sub.nextBillingDate || '',
        status: getSubscriptionStatus(sub.date || sub.nextBillingDate),
        monthlyAmount: getMonthlyCostFromDb(sub)
      }))

      // Calculate totals
      const totalMonthlyCost = subscriptionData.reduce((sum, sub) => sum + sub.monthlyAmount, 0)
      const totalAnnualCost = totalMonthlyCost * 12
      const activeCount = subscriptionData.filter(sub => sub.status !== 'overdue').length

      // Send email via API
      const response = await fetch('/api/emails', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          type: 'subscriptions_export',
          data: {
            subscriptions: subscriptionData,
            summary: {
              totalSubscriptions: subscriptions.length,
              activeSubscriptions: activeCount,
              totalMonthlyCost: totalMonthlyCost,
              totalAnnualCost: totalAnnualCost,
              exportDate: new Date().toISOString()
            }
          }
        })
      })

      const result = await response.json()

      if (result.success) {
        showToast('Subscription report sent to your email!', 'success')
      } else {
        showToast(result.message || 'Failed to send email', 'error')
      }
    } catch (error) {
      console.error('Error sending email export:', error)
      showToast('Failed to send email. Please try again.', 'error')
    }
  }, [subscriptions, showToast])

  // Get all used tags from subscriptions
  const getAllUsedTags = useCallback(() => {
    const allTags = subscriptions.flatMap(sub => sub.tags || [])
    return [...new Set(allTags)].filter(tag => tag && tag.trim())
  }, [subscriptions])

  // Payment history helper
  const markAsPaid = useCallback(async (subscriptionId) => {
    const subscription = subscriptions.find(sub => (sub._id || sub.id) === subscriptionId)
    if (!subscription) {
      showToast('Subscription not found', 'error')
      return
    }

    try {
      const response = await fetch(`/api/subscriptions/${subscriptionId}/mark-paid`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          paymentDate: new Date().toISOString(),
          paymentMethod: 'other',
          notes: ''
        })
      })
      
      const data = await response.json()
      
      if (data.success) {
        await fetchSubscriptions() // Refresh the subscription list
        showToast(`Payment recorded: ${formatCurrencyWithUSD(subscription.cost?.amount || subscription.cost || 0, subscription.cost?.currency || subscription.currency || 'USD')}`, 'success')
      } else {
        showToast(data.message || 'Failed to record payment', 'error')
      }
    } catch (error) {
      console.error('Error recording payment:', error)
      showToast('Error recording payment', 'error')
    }
  }, [subscriptions, showToast, formatCurrencyWithUSD, fetchSubscriptions])

  // Theme toggle
  const toggleTheme = useCallback(() => {
    const newTheme = theme === 'dark' ? 'light' : 'dark'
    setTheme(newTheme)
    document.documentElement.className = newTheme
    localStorage.setItem('theme', newTheme)
    
    // Trigger storage event manually for same-window communication
    window.dispatchEvent(new StorageEvent('storage', {
      key: 'theme',
      newValue: newTheme,
      oldValue: theme
    }))
    
    showToast(`Switched to ${newTheme} mode`, 'info')
  }, [theme, showToast])

  // Navigation handler
  const handleNavigation = useCallback((view) => {
    setActiveView(view)
    if (view === 'calendar') {
      setViewMode('calendar')
    } else if (view === 'list') {
      setViewMode('list')
    }
    // Add other view logic here as needed
  }, [])

  // Initialize with mock data
  useEffect(() => {
    setIsClient(true)
    
    // Load theme
    const savedTheme = localStorage.getItem('theme') || 'dark'
    setTheme(savedTheme)
    document.documentElement.className = savedTheme

    // Listen for theme changes from other pages
    const handleStorageChange = (e) => {
      if (e.key === 'theme' && e.newValue) {
        setTheme(e.newValue)
        document.documentElement.className = e.newValue
      }
    }
    
    window.addEventListener('storage', handleStorageChange)

    // Fetch real subscription data
    fetchSubscriptions()
    setIsLoading(false)
    
    return () => {
      window.removeEventListener('storage', handleStorageChange)
    }
  }, [fetchSubscriptions])

  // Calendar generation
  const generateCalendarDates = () => {
    if (!isClient) return []
    
    const { 
      getYear, 
      getMonth, 
      getDate, 
      startOfMonth, 
      endOfMonth, 
      format, 
      getDay, 
      addDays 
    } = require('date-fns')
    
    const year = getYear(currentMonth)
    const month = getMonth(currentMonth)
    const firstDay = startOfMonth(currentMonth)
    const lastDay = endOfMonth(currentMonth)
    
    // Get day of week with Monday as 0, Sunday as 6
    const firstDayOfWeek = getDay(firstDay)
    const mondayFirstDay = firstDayOfWeek === 0 ? 6 : firstDayOfWeek - 1
    const totalDaysInMonth = getDate(lastDay)
    
    const dates = []
    
    // Add empty placeholders at the beginning
    for (let i = 0; i < mondayFirstDay; i++) {
      dates.push({ 
        date: null, 
        day: null, 
        isCurrentMonth: false, 
        isEmpty: true 
      })
    }
    
    // Add all days of the current month
    const today = new Date()
    const todayStr = format(today, 'yyyy-MM-dd')
    
    for (let day = 1; day <= totalDaysInMonth; day++) {
      const date = new Date(year, month, day)
      const dateStr = format(date, 'yyyy-MM-dd')
      dates.push({ 
        date: dateStr, 
        day: day, 
        isCurrentMonth: true, 
        isEmpty: false,
        isToday: dateStr === todayStr
      })
    }
    
    // Fill to complete the last week only (no extra weeks)
    const totalCells = dates.length;
    const remainder = totalCells % 7;
    if (remainder !== 0) {
      const cellsToAdd = 7 - remainder;
      for (let i = 0; i < cellsToAdd; i++) {
        dates.push({ 
          date: null, 
          day: null, 
          isCurrentMonth: false, 
          isEmpty: true 
        })
      }
    }
    
    return dates
  }

  const calendarDates = generateCalendarDates()

  // Event handlers
  const handleCellClick = (date) => {
    setSelectedDate(date)
    setEditSubscriptionId(null) // Reset edit mode
    setIsModalOpen(true)
  }

  const handleEditFromCalendar = (subscription, date) => {
    setSelectedDate(date)
    setEditSubscriptionId(subscription.id)
    setIsModalOpen(true)
  }

  // Simple mock save function
  const handleSaveSubscription = (subscription, isEditing, isDeleting) => {
    showToast('This is a demo - no data is actually saved', 'info')
    setIsModalOpen(false)
  }

  const handleStatsClick = (type) => {
    setDetailsType(type)
    setIsDetailsModalOpen(true)
  }

  // Simple calculations using real subscription data
  const totalMonthlyCost = subscriptions.reduce((sum, sub) => sum + getMonthlyCostFromDb(sub), 0)
  const totalAnnualCost = subscriptions.reduce((sum, sub) => sum + getAnnualCostFromDb(sub), 0)
  const upcomingPayments = subscriptions.filter(sub => {
    const today = new Date()
    const nextWeek = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000)
    const billingDate = new Date(sub.nextBillingDate)
    return billingDate >= today && billingDate <= nextWeek && sub.status === 'active'
    return sub.date >= todayStr && sub.date <= nextWeekStr
  }).length

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ]

  if (!isClient) {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p>Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background text-foreground transition-colors duration-300 flex">
      {/* Desktop Sidebar - Always visible on large screens */}
      <div className="hidden lg:block w-280 flex-shrink-0">
        <div className="fixed left-0 top-0 h-full w-280 bg-card border-r border-border" style={{ width: '280px' }}>
          <div className="flex flex-col h-full">
            {/* Header */}
            <div className="p-6 border-b border-border">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                  <DollarSign size={20} className="text-primary-foreground" />
                </div>
                <div>
                  <h2 className="font-semibold text-foreground">SubManager</h2>
                  <p className="text-xs text-muted-foreground">Track & Manage</p>
                </div>
              </div>
            </div>

            {/* Navigation */}
            <div className="flex-1 px-4 py-6 overflow-y-auto">
              <nav className="space-y-2">
                <button
                  onClick={() => handleNavigation('dashboard')}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-all duration-200 ${
                    activeView === 'dashboard'
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                  }`}
                >
                  <Home size={20} />
                  <div className="flex-1 min-w-0">
                    <div className="font-medium">Dashboard</div>
                    <div className="text-xs opacity-70">Overview & stats</div>
                  </div>
                </button>

                <button
                  onClick={() => handleNavigation('analytics')}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-all duration-200 ${
                    activeView === 'analytics'
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                  }`}
                >
                  <BarChart3 size={20} />
                  <div className="flex-1 min-w-0">
                    <div className="font-medium">Analytics</div>
                    <div className="text-xs opacity-70">Reports & insights</div>
                  </div>
                </button>

                <button
                  onClick={() => handleNavigation('billing')}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-all duration-200 ${
                    activeView === 'billing'
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                  }`}
                >
                  <CreditCard size={20} />
                  <div className="flex-1 min-w-0">
                    <div className="font-medium">Billing History</div>
                    <div className="text-xs opacity-70">Past payments</div>
                  </div>
                </button>

                <button
                  onClick={() => handleNavigation('archived')}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-all duration-200 ${
                    activeView === 'archived'
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                  }`}
                >
                  <Archive size={20} />
                  <div className="flex-1 min-w-0">
                    <div className="font-medium">Archived</div>
                    <div className="text-xs opacity-70">Cancelled subscriptions</div>
                  </div>
                </button>
              </nav>
            </div>

            {/* Bottom Section */}
            <div className="p-4 border-t border-border">
              <Link
                href="/settings"
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-all duration-200 text-muted-foreground hover:text-foreground hover:bg-muted"
              >
                <Settings size={20} />
                <div className="flex-1 min-w-0">
                  <div className="font-medium">Settings</div>
                  <div className="text-xs opacity-70">App preferences</div>
                </div>
              </Link>

              {/* Theme Toggle */}
              <button
                onClick={toggleTheme}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-all duration-200 text-muted-foreground hover:text-foreground hover:bg-muted mt-2"
              >
                {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
                <div className="flex-1 min-w-0">
                  <div className="font-medium">{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</div>
                  <div className="text-xs opacity-70">Switch theme</div>
                </div>
              </button>

              {/* Logout Button */}
              <button
                onClick={logout}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-all duration-200 text-muted-foreground hover:text-destructive hover:bg-destructive/10 mt-2"
              >
                <LogOut size={20} />
                <div className="flex-1 min-w-0">
                  <div className="font-medium">Logout</div>
                  <div className="text-xs opacity-70">Sign out</div>
                </div>
              </button>

              {/* User Profile */}
              <Link href="/profile" className="block mt-4">
                <div className="p-3 bg-muted/50 rounded-lg hover:bg-muted/70 transition-colors cursor-pointer">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                      <span className="text-sm font-medium text-primary-foreground">S</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-foreground">shehzen</div>
                      <div className="text-xs text-muted-foreground">Premium Plan</div>
                    </div>
                  </div>
                </div>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-h-screen lg:pl-280" style={{ paddingLeft: '280px' }}>
        {/* Mobile Header with Menu */}
        <div className="lg:hidden border-b border-border bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/60 sticky top-0 z-30">
          <div className="flex items-center justify-between p-4">
            <button
              onClick={() => setSidebarOpen(true)}
              className="p-2 hover:bg-muted rounded-md transition-colors"
            >
              <Menu size={20} />
            </button>
            <div className="flex items-center gap-3">
              <ThemeToggle theme={theme} onToggle={toggleTheme} />
            </div>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 p-4 sm:p-6 max-w-7xl mx-auto w-full">
          {/* Category Tags */}
          <div className="mb-6 sm:mb-8">
            {/* Category pills removed in favor of dropdown */}

          {/* Tag Filters */}
          {getAllUsedTags().length > 0 && (
            <div className="flex flex-wrap items-center gap-2 mb-4">
              <span className="text-sm font-medium text-muted-foreground">Tags:</span>
              {getAllUsedTags().map(tag => (
                <button
                  key={tag}
                  onClick={() => {
                    const newSelectedTags = new Set(selectedTags)
                    if (selectedTags.has(tag)) {
                      newSelectedTags.delete(tag)
                    } else {
                      newSelectedTags.add(tag)
                    }
                    setSelectedTags(newSelectedTags)
                  }}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                    selectedTags.has(tag)
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-muted-foreground hover:bg-muted/80'
                  }`}
                >
                  #{tag}
                </button>
              ))}
              {selectedTags.size > 0 && (
                <button
                  onClick={() => setSelectedTags(new Set())}
                  className="px-3 py-1 rounded-full text-xs font-medium bg-red-500/10 text-red-500 hover:bg-red-500/20 transition-colors"
                >
                  Clear Tags
                </button>
              )}
            </div>
          )}
        </div>

        {/* Active Filters Banner */}
        {(globalSearchTerm || selectedCategory !== 'all' || selectedTags.size > 0) && (
          <div className="mb-4 p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm">
                <Filter size={16} className="text-blue-500" />
                <span className="text-blue-500 font-medium">Active Filters:</span>
                {globalSearchTerm && (
                  <span className="px-2 py-1 bg-blue-500/20 text-blue-600 rounded-full text-xs">
                    Search: "{globalSearchTerm}"
                  </span>
                )}
                {selectedCategory !== 'all' && (
                  <span className="px-2 py-1 bg-blue-500/20 text-blue-600 rounded-full text-xs">
                    {selectedCategory.charAt(0).toUpperCase() + selectedCategory.slice(1)}
                  </span>
                )}
                {Array.from(selectedTags).map(tag => (
                  <span key={tag} className="px-2 py-1 bg-blue-500/20 text-blue-600 rounded-full text-xs">
                    #{tag}
                  </span>
                ))}
              </div>
              <button
                onClick={() => {
                  setGlobalSearchTerm('')
                  setSelectedCategory('all')
                  setSelectedTags(new Set())
                }}
                className="text-blue-500 hover:text-blue-600 transition-colors"
              >
                <X size={16} />
              </button>
            </div>
          </div>
        )}

        {/* Calendar Navigation with Monthly Cost - Only show on dashboard and calendar-related views */}
        {(activeView === 'dashboard' || activeView === 'calendar' || activeView === 'list' || activeView === 'heatmap') && (
          <div className="flex flex-col sm:flex-row items-center justify-between mb-6 sm:mb-8 gap-4">
            {/* Monthly Cost Card - Left Side */}
            <div className="w-full sm:w-auto" style={{ minWidth: 'calc((100% - 3 * 1.5rem) / 4)' }}>
              <StatsCard
                title={`${currentMonth.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })} Cost`}
                value={`$${stats.totalMonthlyCost}`}
                description="Cost for displayed month"
                icon={DollarSign}
                color="blue"
                onClick={() => handleStatsClick('monthly')}
                isLoading={isLoading}
                delay={0.1}
              />
            </div>
            
            {/* Month Navigation - Center */}
            <div className="flex flex-col items-center gap-2">
              <h2 
                className="text-xl sm:text-2xl font-bold text-center cursor-pointer hover:text-primary transition-colors"
                onClick={() => {
                  // Reset to current month when clicking on the month title
                  const bounds = getMonthNavigationBounds();
                  setCurrentMonth(bounds.currentMonth);
                }}
                title="Click to return to current month"
              >
                {monthNames[currentMonth.getMonth()]} {currentMonth.getFullYear()}
              </h2>
              
              {/* Month Navigation Indicators */}
              {(() => {
                const bounds = getMonthNavigationBounds();
                const relativePosition = getRelativeMonthPosition(currentMonth);
                
                return (
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <button
                      onClick={() => setCurrentMonth(bounds.minMonth)}
                      className={`px-2 py-1 rounded transition-colors ${
                        relativePosition === -1 
                          ? 'bg-primary text-primary-foreground' 
                          : 'hover:bg-muted hover:text-foreground'
                      }`}
                      title="Go to last month (Current - 1)"
                    >
                      {getMonthAbbreviation(bounds.minMonth)}
                    </button>
                    <span className="text-muted-foreground">•</span>
                    <button
                      onClick={() => setCurrentMonth(bounds.currentMonth)}
                      className={`px-2 py-1 rounded transition-colors ${
                        relativePosition === 0 
                          ? 'bg-primary text-primary-foreground' 
                          : 'hover:bg-muted hover:text-foreground'
                      }`}
                      title="Go to current month"
                    >
                      {getMonthAbbreviation(bounds.currentMonth)}
                    </button>
                    <span className="text-muted-foreground">•</span>
                    <button
                      onClick={() => setCurrentMonth(bounds.maxMonth)}
                      className={`px-2 py-1 rounded transition-colors ${
                        relativePosition === 1 
                          ? 'bg-primary text-primary-foreground' 
                          : 'hover:bg-muted hover:text-foreground'
                      }`}
                      title="Go to next month (Current + 1)"
                    >
                      {getMonthAbbreviation(bounds.maxMonth)}
                    </button>
                  </div>
                );
              })()}
              
              {/* Navigation Help */}
              <div className="text-xs text-muted-foreground/60 mt-1">
                {(() => {
                  const relativePosition = getRelativeMonthPosition(currentMonth);
                  const positionText = relativePosition === -1 ? "Last Month" : 
                                     relativePosition === 0 ? "Current Month" : "Next Month";
                  return (
                    <span title="Use Ctrl+← → to navigate months, Ctrl+Home for current month">
                      {positionText} • Ctrl+← → to navigate
                    </span>
                  );
                })()}
              </div>
            </div>
            
            {/* View Mode Toggle and Actions - Right Side */}
            <div className="flex items-center gap-3">
            {/* View Mode Toggle */}
            {(activeView === 'calendar' || activeView === 'list' || activeView === 'dashboard' || activeView === 'heatmap') && (
              <div className="flex items-center gap-1 p-1 bg-muted rounded-lg">
                <button
                  onClick={() => {
                    setViewMode('calendar')
                    setActiveView('calendar')
                  }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                    activeView === 'calendar' 
                      ? 'bg-background text-foreground shadow-sm' 
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <Calendar size={14} />
                  <span className="hidden sm:inline">Calendar</span>
                </button>
                <button
                  onClick={() => {
                    setViewMode('list')
                    setActiveView('list')
                  }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                    activeView === 'list' 
                      ? 'bg-background text-foreground shadow-sm' 
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <List size={14} />
                  <span className="hidden sm:inline">List</span>
                </button>
                <button
                  onClick={() => {
                    setViewMode('heatmap')
                    setActiveView('heatmap')
                  }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                    activeView === 'heatmap' 
                      ? 'bg-background text-foreground shadow-sm' 
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <LayoutGrid size={14} />
                  <span className="hidden sm:inline">Heatmap</span>
                </button>
              </div>
            )}
            
            {/* Category Filter Dropdown (replaces Today button) */}
            <div className="hidden sm:block">
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="px-3 py-2 bg-muted text-foreground border border-border rounded-lg text-sm font-medium hover:bg-muted/80 transition-colors"
                title="Filter by category"
              >
                {[{ id: 'all', label: 'All' }, { id: 'entertainment', label: 'Entertainment' }, { id: 'shopping', label: 'Shopping' }, { id: 'productivity', label: 'Productivity' }, { id: 'development', label: 'Development' }].map((cat) => {
                  const count = getUpcomingCount(cat.id)
                  const label = count > 0 ? `${cat.label} (${count})` : cat.label
                  return (
                    <option key={cat.id} value={cat.id}>
                      {label}
                    </option>
                  )
                })}
              </select>
            </div>

            {/* Export Button */}
            <div className="relative group">
              <button className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-muted text-foreground rounded-lg hover:bg-muted/80 transition-colors text-sm font-medium">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                  <polyline points="7,10 12,15 17,10"/>
                  <line x1="12" y1="15" x2="12" y2="3"/>
                </svg>
                Export
              </button>
              <div className="absolute right-0 top-full mt-1 w-48 bg-popover border border-border rounded-lg shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-10">
                <button
                  onClick={exportToCSV}
                  className="w-full px-3 py-2 text-left text-sm hover:bg-muted transition-colors flex items-center gap-2"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                    <polyline points="14,2 14,8 20,8"/>
                    <line x1="16" y1="13" x2="8" y2="13"/>
                    <line x1="16" y1="17" x2="8" y2="17"/>
                    <polyline points="10,9 9,9 8,9"/>
                  </svg>
                  Export as CSV
                </button>
                <button
                  onClick={exportToJSON}
                  className="w-full px-3 py-2 text-left text-sm hover:bg-muted transition-colors flex items-center gap-2"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                    <polyline points="14,2 14,8 20,8"/>
                    <line x1="12" y1="11" x2="12" y2="17"/>
                    <polyline points="9,14 12,17 15,14"/>
                  </svg>
                  Export as JSON
                </button>
                <hr className="border-border my-1" />
                <button
                  onClick={exportToEmail}
                  className="w-full px-3 py-2 text-left text-sm hover:bg-muted transition-colors flex items-center gap-2 rounded-b-lg"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                    <polyline points="22,6 12,13 2,6"/>
                  </svg>
                  Send via Email
                </button>
              </div>
            </div>
          </div>
        </div>
        )}

        {/* Main Content - Calendar or List View */}
        {isLoading ? (
          <div className="text-center py-8">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p>Loading...</p>
          </div>
        ) : activeView === 'dashboard' ? (
          <>
            {/* Default to Calendar View for Dashboard */}
            {viewMode === 'calendar' ? (
              <div className="mb-8">
                {/* Days of week header */}
                <div className="grid grid-cols-7 gap-2 sm:gap-4 mb-4">
                  {['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'].map(day => (
                    <div key={day} className="text-center">
                      <div className="bg-card text-muted-foreground py-2 px-2 sm:px-4 rounded-full text-xs sm:text-sm font-medium">
                        {day}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="calendar-container">
                  <div className="calendar-grid">
                    {calendarDates.map((dateObj, index) => (
                      <CalendarCell
                        key={index}
                        dateObj={dateObj}
                        subscriptions={subscriptions}
                        onClick={handleCellClick}
                        onEditSubscription={handleEditFromCalendar}
                        globalSearchTerm={globalSearchTerm}
                        selectedCategory={selectedCategory}
                      />
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              /* List View */
              <div className="mb-8">
                <SubscriptionListView 
                  subscriptions={subscriptionsForCurrentMonth} 
                  globalSearchTerm={globalSearchTerm}
                  selectedCategory={selectedCategory}
                  handleCancelConfirmation={handleCancelConfirmation}
                  markAsPaid={markAsPaid}
                  pauseSubscription={pauseSubscription}
                  unpauseSubscription={unpauseSubscription}
                  fetchSubscriptions={fetchSubscriptions}
                  showToast={showToast}
                />
              </div>
            )}
          </>
        ) : activeView === 'calendar' ? (
          <div className="mb-8">
            {/* Days of week header */}
            <div className="grid grid-cols-7 gap-2 sm:gap-4 mb-4">
              {['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'].map(day => (
                <div key={day} className="text-center">
                  <div className="bg-card text-muted-foreground py-2 px-2 sm:px-4 rounded-full text-xs sm:text-sm font-medium">
                    {day}
                  </div>
                </div>
              ))}
            </div>

            <div className="calendar-container">
              <div className="calendar-grid">
                {calendarDates.map((dateObj, index) => (
                  <CalendarCell
                    key={index}
                    dateObj={dateObj}
                    subscriptions={subscriptions}
                    onClick={handleCellClick}
                    onEditSubscription={handleEditFromCalendar}
                    globalSearchTerm={globalSearchTerm}
                    selectedCategory={selectedCategory}
                  />
                ))}
              </div>
            </div>
          </div>
        ) : activeView === 'heatmap' ? (
          /* Cost Heatmap View */
          <div className="mb-8">
            <SubscriptionTreemap 
              subscriptions={subscriptions}
              onCancelSubscription={handleCancelConfirmation}
              currency="USD"
              currentMonth={currentMonth}
              doesSubscriptionMatchDate={doesSubscriptionMatchDate}
            />
          </div>
        ) : activeView === 'list' ? (
          /* List View */
          <div className="mb-8">
            <SubscriptionListView 
              subscriptions={subscriptionsForCurrentMonth} 
              globalSearchTerm={globalSearchTerm}
              selectedCategory={selectedCategory}
              handleCancelConfirmation={handleCancelConfirmation}
              markAsPaid={markAsPaid}
              pauseSubscription={pauseSubscription}
              unpauseSubscription={unpauseSubscription}
              fetchSubscriptions={fetchSubscriptions}
              showToast={showToast}
            />
          </div>
        ) : activeView === 'analytics' ? (
          <AnalyticsView 
            subscriptions={subscriptions} 
            getMonthlyCostFromDb={getMonthlyCostFromDb}
            getAnnualCostFromDb={getAnnualCostFromDb}
          />
        ) : activeView === 'billing' ? (
          <BillingHistoryView />
        ) : activeView === 'archived' ? (
          <div className="mb-8">
            <div className="mb-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <Archive className="text-muted-foreground" size={32} />
                  <div>
                    <h2 className="text-2xl font-bold">Archived Subscriptions</h2>
                    <p className="text-sm text-muted-foreground">Cancelled subscriptions</p>
                  </div>
                </div>
                {selectedSubscriptions.size > 0 && (
                  <button
                    onClick={handleBulkDelete}
                    className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                  >
                    <Trash2 size={18} />
                    Delete Selected ({selectedSubscriptions.size})
                  </button>
                )}
              </div>
            </div>
            
            {(() => {
              const canceledSubs = subscriptions.filter(sub => sub.status === 'canceled')
              
              if (canceledSubs.length === 0) {
                return (
                  <div className="text-center py-12 bg-muted/30 rounded-lg">
                    <Archive className="mx-auto mb-4 text-muted-foreground" size={48} />
                    <h3 className="text-xl font-semibold mb-2">No Archived Subscriptions</h3>
                    <p className="text-muted-foreground">Cancelled subscriptions will appear here.</p>
                  </div>
                )
              }
              
              return (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="bg-card border border-border rounded-xl overflow-hidden"
                >
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-muted/50 border-b border-border">
                        <tr>
                          <th className="px-4 py-4 text-center">
                            <input
                              type="checkbox"
                              checked={selectedSubscriptions.size === canceledSubs.length && canceledSubs.length > 0}
                              onChange={() => toggleSelectAll(canceledSubs)}
                              className="w-4 h-4 rounded border-border"
                            />
                          </th>
                          <th className="px-6 py-4 text-left text-sm font-semibold text-foreground">
                            Service
                          </th>
                          <th className="px-6 py-4 text-left text-sm font-semibold text-foreground">
                            Category
                          </th>
                          <th className="px-6 py-4 text-left text-sm font-semibold text-foreground">
                            Cost
                          </th>
                          <th className="px-6 py-4 text-left text-sm font-semibold text-foreground">
                            Billing Cycle
                          </th>
                          <th className="px-6 py-4 text-left text-sm font-semibold text-foreground">
                            Started
                          </th>
                          <th className="px-6 py-4 text-left text-sm font-semibold text-foreground">
                            Cancelled On
                          </th>
                          <th className="px-6 py-4 text-center text-sm font-semibold text-foreground">
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {canceledSubs.map((subscription, index) => {
                          const cost = typeof subscription.cost === 'object' 
                            ? subscription.cost?.amount || 0 
                            : typeof subscription.cost === 'number' 
                              ? subscription.cost 
                              : 0

                          return (
                            <motion.tr
                              key={subscription._id || index}
                              initial={{ opacity: 0, y: 20 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: index * 0.02 }}
                              className="hover:bg-muted/50 transition-colors cursor-pointer"
                              onClick={() => handleArchivedSubscriptionClick(subscription)}
                            >
                              <td className="px-4 py-4 text-center" onClick={(e) => e.stopPropagation()}>
                                <input
                                  type="checkbox"
                                  checked={selectedSubscriptions.has(subscription._id)}
                                  onChange={() => toggleSubscriptionSelection(subscription._id)}
                                  className="w-4 h-4 rounded border-border"
                                />
                              </td>
                              <td className="px-6 py-4">
                                <div className="flex items-center gap-3">
                                  <ServiceIcon service={subscription.service} size={32} />
                                  <div className="font-medium">{subscription.service.name}</div>
                                </div>
                              </td>
                              <td className="px-6 py-4">
                                <span className="text-sm capitalize">{subscription.service.category}</span>
                              </td>
                              <td className="px-6 py-4">
                                <div className="font-semibold">
                                  ${cost.toFixed(2)}
                                </div>
                              </td>
                              <td className="px-6 py-4">
                                <span className="text-sm capitalize">{subscription.billingCycle}</span>
                              </td>
                              <td className="px-6 py-4">
                                <div className="text-sm">
                                  {subscription.startDate 
                                    ? formatBillingDate(subscription.startDate, 'MMM d, yyyy')
                                    : '-'}
                                </div>
                              </td>
                              <td className="px-6 py-4">
                                <div className="text-sm">
                                  {subscription.cancelEffectiveDate 
                                    ? formatBillingDate(subscription.cancelEffectiveDate, 'MMM d, yyyy')
                                    : '-'}
                                </div>
                              </td>
                              <td className="px-6 py-4">
                                <div className="flex items-center justify-center">
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      handleDeleteConfirmation(subscription)
                                    }}
                                    className="p-2 text-red-500 hover:bg-red-500/10 rounded-lg transition-colors"
                                    title="Delete subscription permanently"
                                  >
                                    <Trash2 size={18} />
                                  </button>
                                </div>
                              </td>
                            </motion.tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                </motion.div>
              )
            })()}
          </div>
        ) : null}

        {/* Floating Action Button for Mobile */}
        {!isLoading && (
          <motion.button
            initial={{ opacity: 0, scale: 0 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.5 }}
            className="fab md:hidden"
            onClick={() => {
              const today = new Date().toISOString().split('T')[0]
              setSelectedDate(today)
              setEditSubscriptionId(null)
              setIsModalOpen(true)
            }}
          >
            <Plus size={24} />
          </motion.button>
        )}

        {/* Modals */}
        <AnimatePresence>
          {isModalOpen && (
            <SubscriptionModal
              key="subscription-modal"
              isOpen={isModalOpen}
              onClose={() => {
                setIsModalOpen(false)
                setEditSubscriptionId(null)
              }}
              selectedDate={selectedDate}
              editSubscriptionId={editSubscriptionId}
              createSubscription={createSubscription}
              updateSubscription={updateSubscription}
              subscriptions={subscriptions}
              handleCancelConfirmation={handleCancelConfirmation}
            />
          )}
          
          {isDetailsModalOpen && (
            <SubscriptionBreakdownModal
              key="breakdown-modal"
              isOpen={isDetailsModalOpen}
              onClose={() => setIsDetailsModalOpen(false)}
              type={detailsType}
              subscriptions={subscriptions}
              globalSearchTerm={globalSearchTerm}
              selectedCategory={selectedCategory}
              getMonthlyCostFromDb={getMonthlyCostFromDb}
              getAnnualCostFromDb={getAnnualCostFromDb}
            />
          )}
          
          {cancelConfirmationOpen && (
            <CancelConfirmationModal
              key="cancel-modal"
              isOpen={cancelConfirmationOpen}
              onClose={() => {
                setCancelConfirmationOpen(false)
                setSubscriptionToCancel(null)
              }}
              onConfirm={confirmCancel}
              subscription={subscriptionToCancel}
            />
          )}
          
          {deleteConfirmationOpen && (
            <DeleteConfirmationModal
              key="delete-modal"
              isOpen={deleteConfirmationOpen}
              onClose={() => {
                setDeleteConfirmationOpen(false)
                setSubscriptionToDelete(null)
              }}
              onConfirm={confirmDelete}
              subscription={subscriptionToDelete}
            />
          )}
          
          {bulkDeleteConfirmationOpen && (
            <BulkDeleteConfirmationModal
              key="bulk-delete-modal"
              isOpen={bulkDeleteConfirmationOpen}
              onClose={() => setBulkDeleteConfirmationOpen(false)}
              onConfirm={confirmBulkDelete}
              count={selectedSubscriptions.size}
            />
          )}

          {archivedModalOpen && (
            <ArchivedSubscriptionModal
              key="archived-modal"
              isOpen={archivedModalOpen}
              onClose={() => {
                setArchivedModalOpen(false)
                setSelectedArchivedSubscription(null)
              }}
              subscription={selectedArchivedSubscription}
            />
          )}

          {toast && (
            <Toast
              key="toast"
              message={toast.message}
              type={toast.type}
              onClose={hideToast}
            />
          )}
        </AnimatePresence>
        </div>
      </div>
    </div>
  )
}

// CancelConfirmationModal Component
const CancelConfirmationModal = ({ isOpen, onClose, onConfirm, subscription }) => {
  if (!isOpen || !subscription) return null
  
  return (
    <motion.div
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-[2000] p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div 
        className="bg-card w-full max-w-md rounded-lg shadow-lg overflow-hidden"
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        onClick={e => e.stopPropagation()}
      >
        <div className="p-6">
          <h3 className="text-xl font-semibold text-orange-600 mb-2">Cancel Subscription</h3>
          <p className="text-card-foreground mb-6">
            Are you sure you want to cancel the subscription to{' '}
            <span className="font-semibold">{subscription.service?.name || 'this service'}</span>?
            The subscription will be marked as canceled and will stop appearing in future months. Your payment history will be preserved.
          </p>
          
          <div className="flex items-center justify-end space-x-4">
            <button
              className="px-4 py-2 rounded bg-secondary text-secondary-foreground hover:bg-secondary/80 transition-colors"
              onClick={onClose}
            >
              Keep Subscription
            </button>
            <button
              className="px-4 py-2 rounded bg-orange-600 text-white hover:bg-orange-700 transition-colors"
              onClick={onConfirm}
            >
              Cancel Subscription
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}

// DeleteConfirmationModal Component
const DeleteConfirmationModal = ({ isOpen, onClose, onConfirm, subscription }) => {
  if (!isOpen || !subscription) return null
  
  return (
    <motion.div
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-[2000] p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div 
        className="bg-card w-full max-w-md rounded-lg shadow-lg overflow-hidden"
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        onClick={e => e.stopPropagation()}
      >
        <div className="p-6">
          <h3 className="text-xl font-semibold text-red-600 mb-2">Delete Subscription</h3>
          <p className="text-card-foreground mb-6">
            Are you sure you want to permanently delete{' '}
            <span className="font-semibold">{subscription.service?.name || 'this subscription'}</span>?
            This action cannot be undone. All data including payment history will be permanently removed.
          </p>
          
          <div className="flex items-center justify-end space-x-4">
            <button
              className="px-4 py-2 rounded bg-secondary text-secondary-foreground hover:bg-secondary/80 transition-colors"
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              className="px-4 py-2 rounded bg-red-600 text-white hover:bg-red-700 transition-colors"
              onClick={onConfirm}
            >
              Delete Permanently
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}

// BulkDeleteConfirmationModal Component
const BulkDeleteConfirmationModal = ({ isOpen, onClose, onConfirm, count }) => {
  if (!isOpen) return null
  
  return (
    <motion.div
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-[2000] p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div 
        className="bg-card w-full max-w-md rounded-lg shadow-lg overflow-hidden"
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        onClick={e => e.stopPropagation()}
      >
        <div className="p-6">
          <h3 className="text-xl font-semibold text-red-600 mb-2">Delete Multiple Subscriptions</h3>
          <p className="text-card-foreground mb-6">
            Are you sure you want to permanently delete{' '}
            <span className="font-semibold">{count} subscription{count !== 1 ? 's' : ''}</span>?
            This action cannot be undone. All data including payment history will be permanently removed.
          </p>
          
          <div className="flex items-center justify-end space-x-4">
            <button
              className="px-4 py-2 rounded bg-secondary text-secondary-foreground hover:bg-secondary/80 transition-colors"
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              className="px-4 py-2 rounded bg-red-600 text-white hover:bg-red-700 transition-colors"
              onClick={onConfirm}
            >
              Delete {count} Subscription{count !== 1 ? 's' : ''}
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}

// Simple export without complex router
export default function App() {
  return (
    <ProtectedRoute>
      <AppLayout>
        <SubscriptionManager />
      </AppLayout>
    </ProtectedRoute>
  )
}