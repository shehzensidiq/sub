'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, Loader2, Check, Sparkles, ExternalLink } from 'lucide-react'

/**
 * SmartServiceInput Component
 * Auto-complete input with smart service detection
 * 
 * Features:
 * - Real-time search with debouncing
 * - Displays service icons, categories, and colors
 * - Auto-fills form data on selection
 * - Keyboard navigation support
 * - Loading states and error handling
 */
export default function SmartServiceInput({
  value = '',
  onChange,
  onSelect,
  onEnrich,
  placeholder = 'Search or enter service name...',
  disabled = false,
  className = '',
  autoFocus = false
}) {
  const [inputValue, setInputValue] = useState(value)
  const [suggestions, setSuggestions] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [isOpen, setIsOpen] = useState(false)
  const [selectedIndex, setSelectedIndex] = useState(-1)
  const [enrichingService, setEnrichingService] = useState(null)
  
  const inputRef = useRef(null)
  const dropdownRef = useRef(null)
  const debounceRef = useRef(null)
  
  // Sync with external value
  useEffect(() => {
    setInputValue(value)
  }, [value])
  
  // Search for services
  const searchServices = useCallback(async (query) => {
    if (!query || query.length < 2) {
      setSuggestions([])
      setIsOpen(false)
      return
    }
    
    setIsLoading(true)
    
    try {
      const response = await fetch(`/api/services/search?q=${encodeURIComponent(query)}&limit=8`)
      const data = await response.json()
      
      if (data.success && data.data.length > 0) {
        setSuggestions(data.data)
        setIsOpen(true)
        setSelectedIndex(-1)
      } else {
        // No results - show option to add as custom
        setSuggestions([{
          name: query,
          isCustom: true,
          category: 'Other',
          color: '#6B7280'
        }])
        setIsOpen(true)
      }
    } catch (error) {
      console.error('Error searching services:', error)
      setSuggestions([])
    } finally {
      setIsLoading(false)
    }
  }, [])
  
  // Debounced search
  const handleInputChange = useCallback((e) => {
    const newValue = e.target.value
    setInputValue(newValue)
    onChange?.(newValue)
    
    // Clear previous debounce
    if (debounceRef.current) {
      clearTimeout(debounceRef.current)
    }
    
    // Debounce search
    debounceRef.current = setTimeout(() => {
      searchServices(newValue)
    }, 300)
  }, [onChange, searchServices])
  
  // Handle selection
  const handleSelect = useCallback(async (service) => {
    setInputValue(service.name)
    onChange?.(service.name)
    setIsOpen(false)
    setSuggestions([])
    
    // If it's a custom service, enrich it
    if (service.isCustom) {
      setEnrichingService(service.name)
      try {
        const response = await fetch('/api/services/enrich', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ serviceName: service.name })
        })
        const data = await response.json()
        
        if (data.success) {
          onEnrich?.(data.data)
          onSelect?.({
            name: service.name,
            icon: data.data.icon,
            logoUrl: data.data.logoUrl,
            category: data.data.category,
            color: data.data.color
          })
        } else {
          onSelect?.(service)
        }
      } catch (error) {
        console.error('Error enriching service:', error)
        onSelect?.(service)
      } finally {
        setEnrichingService(null)
      }
    } else {
      onSelect?.(service)
    }
  }, [onChange, onSelect, onEnrich])
  
  // Keyboard navigation
  const handleKeyDown = useCallback((e) => {
    if (!isOpen || suggestions.length === 0) return
    
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault()
        setSelectedIndex(prev => 
          prev < suggestions.length - 1 ? prev + 1 : prev
        )
        break
      case 'ArrowUp':
        e.preventDefault()
        setSelectedIndex(prev => prev > 0 ? prev - 1 : -1)
        break
      case 'Enter':
        e.preventDefault()
        if (selectedIndex >= 0 && selectedIndex < suggestions.length) {
          handleSelect(suggestions[selectedIndex])
        } else if (suggestions.length > 0) {
          handleSelect(suggestions[0])
        }
        break
      case 'Escape':
        setIsOpen(false)
        setSelectedIndex(-1)
        break
    }
  }, [isOpen, suggestions, selectedIndex, handleSelect])
  
  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        dropdownRef.current && 
        !dropdownRef.current.contains(e.target) &&
        inputRef.current &&
        !inputRef.current.contains(e.target)
      ) {
        setIsOpen(false)
      }
    }
    
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])
  
  // Cleanup debounce on unmount
  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current)
      }
    }
  }, [])
  
  return (
    <div className={`relative ${className}`}>
      {/* Input Field */}
      <div className="relative">
        <Search 
          className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" 
          size={18} 
        />
        <input
          ref={inputRef}
          type="text"
          value={inputValue}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onFocus={() => inputValue.length >= 2 && suggestions.length > 0 && setIsOpen(true)}
          placeholder={placeholder}
          disabled={disabled || enrichingService}
          autoFocus={autoFocus}
          className={`
            w-full pl-10 pr-10 py-2.5 
            bg-background border border-border rounded-lg
            text-foreground placeholder-muted-foreground
            focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent
            disabled:opacity-50 disabled:cursor-not-allowed
            transition-all duration-200
          `}
        />
        {/* Loading/Enriching indicator */}
        {(isLoading || enrichingService) && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2">
            <Loader2 className="animate-spin text-primary" size={18} />
          </div>
        )}
        {/* Smart detection indicator */}
        {!isLoading && !enrichingService && inputValue.length >= 2 && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2">
            <Sparkles className="text-primary/50" size={16} />
          </div>
        )}
      </div>
      
      {/* Dropdown Suggestions */}
      <AnimatePresence>
        {isOpen && suggestions.length > 0 && (
          <motion.div
            ref={dropdownRef}
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.15 }}
            className="absolute z-50 w-full mt-1 bg-card border border-border rounded-lg shadow-lg overflow-hidden"
          >
            <div className="max-h-80 overflow-y-auto">
              {suggestions.map((service, index) => (
                <motion.div
                  key={service.name + index}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: index * 0.03 }}
                  onClick={() => handleSelect(service)}
                  className={`
                    flex items-center gap-3 px-4 py-3 cursor-pointer
                    transition-colors duration-150
                    ${selectedIndex === index 
                      ? 'bg-primary/10' 
                      : 'hover:bg-muted/50'
                    }
                    ${index !== suggestions.length - 1 ? 'border-b border-border/50' : ''}
                  `}
                >
                  {/* Service Icon */}
                  <div 
                    className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 overflow-hidden"
                  >
                    {service.logoUrl && !service.isCustom ? (
                      <img 
                        src={service.logoUrl} 
                        alt={service.name}
                        className="w-8 h-8 object-contain"
                        onError={(e) => {
                          e.target.style.display = 'none'
                          e.target.nextSibling.style.display = 'flex'
                        }}
                      />
                    ) : null}
                    <div 
                      className={`w-10 h-10 rounded-lg flex items-center justify-center ${service.logoUrl && !service.isCustom ? 'hidden' : 'flex'}`}
                      style={{ backgroundColor: service.color + '20' }}
                    >
                      <span 
                        className="text-sm font-bold"
                        style={{ color: service.color }}
                      >
                        {service.name.charAt(0).toUpperCase()}
                      </span>
                    </div>
                  </div>
                  
                  {/* Service Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-foreground truncate">
                        {service.name}
                      </span>
                      {service.isKnownService && (
                        <Check className="text-green-500 flex-shrink-0" size={14} />
                      )}
                      {service.isCustom && (
                        <span className="text-xs px-2 py-0.5 bg-primary/10 text-primary rounded-full">
                          New
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span 
                        className="px-1.5 py-0.5 rounded text-xs"
                        style={{ 
                          backgroundColor: service.color + '15',
                          color: service.color 
                        }}
                      >
                        {service.category}
                      </span>
                      {service.domain && (
                        <span className="flex items-center gap-1 truncate">
                          <ExternalLink size={10} />
                          {service.domain}
                        </span>
                      )}
                    </div>
                  </div>
                  
                  {/* Score indicator for search results */}
                  {service.score && !service.isCustom && (
                    <div className="flex-shrink-0">
                      <div 
                        className="w-2 h-2 rounded-full"
                        style={{ 
                          backgroundColor: service.score > 0.8 
                            ? '#22C55E' 
                            : service.score > 0.5 
                              ? '#F59E0B' 
                              : '#6B7280'
                        }}
                        title={`Match score: ${Math.round(service.score * 100)}%`}
                      />
                    </div>
                  )}
                </motion.div>
              ))}
            </div>
            
            {/* Footer hint */}
            <div className="px-4 py-2 bg-muted/30 border-t border-border/50 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <Sparkles size={12} />
                {suggestions.some(s => s.isCustom) 
                  ? 'Press Enter to add this new service'
                  : 'Smart detection • Type to search 150+ services'
                }
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      
      {/* Enriching overlay */}
      {enrichingService && (
        <div className="absolute inset-0 flex items-center justify-center bg-background/80 rounded-lg">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="animate-spin" size={16} />
            <span>Enriching "{enrichingService}"...</span>
          </div>
        </div>
      )}
    </div>
  )
}

/**
 * Compact version for inline use
 */
export function SmartServiceInputCompact({
  value,
  onChange,
  onSelect,
  placeholder = 'Service name...',
  disabled = false
}) {
  return (
    <SmartServiceInput
      value={value}
      onChange={onChange}
      onSelect={onSelect}
      placeholder={placeholder}
      disabled={disabled}
      className="text-sm"
    />
  )
}
