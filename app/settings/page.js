'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Settings, Bell, Shield, Download, Upload, RefreshCw, Trash2, Sun, Moon, ArrowLeft } from 'lucide-react'
import Link from 'next/link'

export default function SettingsPage() {
  const [theme, setTheme] = useState('dark')
  const [toast, setToast] = useState(null)
  
  // Load theme from localStorage on mount
  useEffect(() => {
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
    
    return () => {
      window.removeEventListener('storage', handleStorageChange)
    }
  }, [])
  
  // Update theme and persist to localStorage
  const handleThemeChange = () => {
    const newTheme = theme === 'dark' ? 'light' : 'dark'
    setTheme(newTheme)
    localStorage.setItem('theme', newTheme)
    document.documentElement.className = newTheme
    
    // Trigger storage event manually for same-window communication
    window.dispatchEvent(new StorageEvent('storage', {
      key: 'theme',
      newValue: newTheme,
      oldValue: theme
    }))
    
    setToast({ message: `Switched to ${newTheme} mode`, type: 'success' })
    setTimeout(() => setToast(null), 3000)
  }
  
  const [settings, setSettings] = useState({
    currency: 'USD',
    currencySymbol: '$',
    notifications: {
      emailReminders: true,
      pushNotifications: true,
      weeklyReports: false,
      paymentAlerts: true
    },
    privacy: {
      dataCollection: true,
      analyticsSharing: false
    },
    display: {
      compactView: false,
      showCosts: true,
      defaultView: 'dashboard'
    },
    backup: {
      autoBackup: false,
      lastBackup: null
    }
  })

  // Toast component
  const Toast = ({ message, type, onClose }) => (
    <motion.div
      initial={{ opacity: 0, y: -50 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -50 }}
      className={`fixed top-4 right-4 z-50 px-6 py-3 rounded-lg shadow-lg ${
        type === 'success' ? 'bg-green-500 text-white' : 'bg-red-500 text-white'
      }`}
    >
      {message}
    </motion.div>
  )

  return (
    <div className={`min-h-screen ${theme === 'dark' ? 'dark' : ''}`}>
      <div className="bg-background text-foreground min-h-screen">
        {/* Toast */}
        {toast && (
          <Toast 
            message={toast.message} 
            type={toast.type} 
            onClose={() => setToast(null)} 
          />
        )}

        <div className="max-w-4xl mx-auto p-6 lg:p-8">
          {/* Header */}
          <div className="flex items-center gap-4 mb-8">
            <Link 
              href="/"
              className="p-2 rounded-lg hover:bg-muted transition-colors"
            >
              <ArrowLeft size={20} />
            </Link>
            <div>
              <h1 className="text-3xl font-bold mb-2">Settings</h1>
              <p className="text-muted-foreground">Customize your subscription manager experience</p>
            </div>
          </div>
          
          <div className="space-y-8">
            {/* General Settings */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-card rounded-xl border border-border p-6"
            >
              <div className="flex items-center gap-3 mb-6">
                <Settings className="text-primary" size={24} />
                <h2 className="text-xl font-semibold">General</h2>
              </div>
              
              <div className="space-y-6">
                {/* Theme */}
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-medium mb-1">Theme</h3>
                    <p className="text-sm text-muted-foreground">Choose your preferred color scheme</p>
                  </div>
                  <button
                    onClick={handleThemeChange}
                    className="flex items-center gap-2 px-4 py-2 bg-muted rounded-lg hover:bg-muted/80 transition-colors"
                  >
                    {theme === 'dark' ? <Moon size={16} /> : <Sun size={16} />}
                    {theme === 'dark' ? 'Dark' : 'Light'}
                  </button>
                </div>
                
                {/* Currency */}
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-medium mb-1">Currency</h3>
                    <p className="text-sm text-muted-foreground">Default currency for new subscriptions</p>
                  </div>
                  <select 
                    value={settings.currency}
                    onChange={(e) => {
                      const currency = e.target.value;
                      const symbols = { USD: '$', EUR: '€', GBP: '£', JPY: '¥', CAD: 'C$' };
                      setSettings(prev => ({
                        ...prev,
                        currency,
                        currencySymbol: symbols[currency] || '$'
                      }));
                    }}
                    className="px-3 py-2 bg-muted rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="GBP">GBP (£)</option>
                    <option value="JPY">JPY (¥)</option>
                    <option value="CAD">CAD (C$)</option>
                  </select>
                </div>
                
                {/* Default View */}
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-medium mb-1">Default View</h3>
                    <p className="text-sm text-muted-foreground">Page to show when app opens</p>
                  </div>
                  <select 
                    value={settings.display.defaultView}
                    onChange={(e) => setSettings(prev => ({
                      ...prev,
                      display: { ...prev.display, defaultView: e.target.value }
                    }))}
                    className="px-3 py-2 bg-muted rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="dashboard">Dashboard</option>
                    <option value="list">All Subscriptions</option>
                    <option value="analytics">Analytics</option>
                  </select>
                </div>
              </div>
            </motion.div>

            {/* Notifications */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-card rounded-xl border border-border p-6"
            >
              <div className="flex items-center gap-3 mb-6">
                <Bell className="text-primary" size={24} />
                <h2 className="text-xl font-semibold">Notifications</h2>
              </div>
              
              <div className="space-y-4">
                {Object.entries({
                  emailReminders: { label: 'Email Reminders', desc: 'Get notified before payments are due' },
                  pushNotifications: { label: 'Push Notifications', desc: 'Browser notifications for important updates' },
                  weeklyReports: { label: 'Weekly Reports', desc: 'Summary of your subscription activity' },
                  paymentAlerts: { label: 'Payment Alerts', desc: 'Immediate alerts for successful payments' }
                }).map(([key, { label, desc }]) => (
                  <div key={key} className="flex items-center justify-between">
                    <div>
                      <h3 className="font-medium mb-1">{label}</h3>
                      <p className="text-sm text-muted-foreground">{desc}</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.notifications[key]}
                        onChange={(e) => setSettings(prev => ({
                          ...prev,
                          notifications: { ...prev.notifications, [key]: e.target.checked }
                        }))}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-muted peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-primary rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                    </label>
                  </div>
                ))}
              </div>
            </motion.div>

            {/* Privacy & Security */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="bg-card rounded-xl border border-border p-6"
            >
              <div className="flex items-center gap-3 mb-6">
                <Shield className="text-primary" size={24} />
                <h2 className="text-xl font-semibold">Privacy & Security</h2>
              </div>
              
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-medium mb-1">Data Collection</h3>
                    <p className="text-sm text-muted-foreground">Allow anonymous usage data collection</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.privacy.dataCollection}
                      onChange={(e) => setSettings(prev => ({
                        ...prev,
                        privacy: { ...prev.privacy, dataCollection: e.target.checked }
                      }))}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-muted peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-primary rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                  </label>
                </div>
                
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-medium mb-1">Analytics Sharing</h3>
                    <p className="text-sm text-muted-foreground">Share anonymized analytics for product improvement</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.privacy.analyticsSharing}
                      onChange={(e) => setSettings(prev => ({
                        ...prev,
                        privacy: { ...prev.privacy, analyticsSharing: e.target.checked }
                      }))}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-muted peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-primary rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                  </label>
                </div>
                
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-medium mb-1">Show Subscription Costs</h3>
                    <p className="text-sm text-muted-foreground">Display monetary values throughout the app</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.display.showCosts}
                      onChange={(e) => setSettings(prev => ({
                        ...prev,
                        display: { ...prev.display, showCosts: e.target.checked }
                      }))}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-muted peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-primary rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                  </label>
                </div>
              </div>
            </motion.div>

            {/* Data Management */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="bg-card rounded-xl border border-border p-6"
            >
              <div className="flex items-center gap-3 mb-6">
                <Download className="text-primary" size={24} />
                <h2 className="text-xl font-semibold">Data Management</h2>
              </div>
              
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-medium mb-1">Auto Backup</h3>
                    <p className="text-sm text-muted-foreground">Automatically backup your data weekly</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.backup.autoBackup}
                      onChange={(e) => setSettings(prev => ({
                        ...prev,
                        backup: { ...prev.backup, autoBackup: e.target.checked }
                      }))}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-muted peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-primary rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                  </label>
                </div>
                
                <div className="flex flex-col sm:flex-row gap-3">
                  <button 
                    onClick={() => {
                      setToast({ message: 'Data exported successfully!', type: 'success' });
                      setTimeout(() => setToast(null), 3000);
                    }}
                    className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
                  >
                    <Download size={16} />
                    Export Data
                  </button>
                  <button 
                    onClick={() => {
                      setToast({ message: 'Data import started!', type: 'success' });
                      setTimeout(() => setToast(null), 3000);
                    }}
                    className="flex items-center gap-2 px-4 py-2 bg-muted text-foreground rounded-lg hover:bg-muted/80 transition-colors"
                  >
                    <Upload size={16} />
                    Import Data
                  </button>
                  <button 
                    onClick={() => {
                      setToast({ message: 'Sync completed!', type: 'success' });
                      setTimeout(() => setToast(null), 3000);
                    }}
                    className="flex items-center gap-2 px-4 py-2 bg-muted text-foreground rounded-lg hover:bg-muted/80 transition-colors"
                  >
                    <RefreshCw size={16} />
                    Sync Now
                  </button>
                </div>
                
                {settings.backup.lastBackup && (
                  <p className="text-sm text-muted-foreground">
                    Last backup: {settings.backup.lastBackup}
                  </p>
                )}
              </div>
            </motion.div>

            {/* Danger Zone */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="bg-card rounded-xl border border-destructive/20 p-6"
            >
              <div className="flex items-center gap-3 mb-6">
                <Trash2 className="text-destructive" size={24} />
                <h2 className="text-xl font-semibold text-destructive">Danger Zone</h2>
              </div>
              
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div>
                    <h3 className="font-medium mb-1">Reset All Settings</h3>
                    <p className="text-sm text-muted-foreground">Reset all preferences to default values</p>
                  </div>
                  <button 
                    onClick={() => {
                      setToast({ message: 'Settings reset to defaults!', type: 'success' });
                      setTimeout(() => setToast(null), 3000);
                    }}
                    className="px-4 py-2 bg-destructive/10 text-destructive rounded-lg hover:bg-destructive/20 transition-colors border border-destructive/20"
                  >
                    Reset Settings
                  </button>
                </div>
                
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div>
                    <h3 className="font-medium mb-1">Clear All Data</h3>
                    <p className="text-sm text-muted-foreground">Permanently delete all your subscription data</p>
                  </div>
                  <button 
                    onClick={() => {
                      if (confirm('Are you sure? This action cannot be undone.')) {
                        setToast({ message: 'All data cleared!', type: 'success' });
                        setTimeout(() => setToast(null), 3000);
                      }
                    }}
                    className="px-4 py-2 bg-destructive text-destructive-foreground rounded-lg hover:bg-destructive/90 transition-colors"
                  >
                    Clear Data
                  </button>
                </div>
              </div>
            </motion.div>

            {/* Save Button */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
              className="flex justify-end pt-6 border-t border-border"
            >
              <button 
                onClick={() => {
                  setToast({ message: 'Settings saved successfully!', type: 'success' });
                  setTimeout(() => setToast(null), 3000);
                }}
                className="px-6 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-medium"
              >
                Save Changes
              </button>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  )
}
