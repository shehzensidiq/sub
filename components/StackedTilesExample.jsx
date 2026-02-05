'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import StackedSubscriptionTiles, { SubscriptionDetailCard } from './StackedSubscriptionTiles'

/**
 * Example component demonstrating the Stacked Subscription Tiles
 * This can be used for testing or as a style guide reference
 */
export default function StackedTilesExample() {
  const [showDetails, setShowDetails] = useState(false)
  
  // Sample subscription data
  const sampleSubscriptions = [
    {
      _id: '1',
      service: {
        name: 'Netflix',
        icon: 'netflix',
        color: '#E50914',
        category: 'Entertainment'
      },
      cost: 15.99,
      billingCycle: 'monthly',
      status: 'active',
      nextBillingDate: '2026-02-15'
    },
    {
      _id: '2',
      service: {
        name: 'Spotify',
        icon: 'spotify',
        color: '#1DB954',
        category: 'Music'
      },
      cost: 9.99,
      billingCycle: 'monthly',
      status: 'active',
      nextBillingDate: '2026-02-15'
    },
    {
      _id: '3',
      service: {
        name: 'Adobe',
        icon: 'adobe',
        color: '#FF0000',
        category: 'Design'
      },
      cost: 52.99,
      billingCycle: 'monthly',
      status: 'active',
      nextBillingDate: '2026-02-15'
    },
    {
      _id: '4',
      service: {
        name: 'GitHub',
        icon: 'github',
        color: '#181717',
        category: 'Development'
      },
      cost: 4.00,
      billingCycle: 'monthly',
      status: 'paused'
    },
    {
      _id: '5',
      service: {
        name: 'Dropbox',
        icon: 'dropbox',
        color: '#0061FF',
        category: 'Storage'
      },
      cost: 11.99,
      billingCycle: 'monthly',
      status: 'canceled',
      cancelEffectiveDate: '2026-01-10'
    }
  ]

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="max-w-6xl mx-auto space-y-12">
        {/* Header */}
        <div className="text-center space-y-4">
          <h1 className="text-4xl font-bold text-foreground">
            Stacked Subscription Tiles
          </h1>
          <p className="text-muted-foreground text-lg">
            A modern, elegant way to display subscriptions in your calendar
          </p>
        </div>

        {/* Examples Grid */}
        <div className="grid md:grid-cols-2 gap-8">
          
          {/* Example 1: Standard View */}
          <div className="bg-card border border-border rounded-2xl p-8 space-y-6">
            <div>
              <h2 className="text-xl font-semibold mb-2">Standard View</h2>
              <p className="text-sm text-muted-foreground">
                Default stacking with 3 visible subscriptions
              </p>
            </div>
            
            <div className="flex items-center justify-center min-h-[120px] bg-accent/30 rounded-xl">
              <StackedSubscriptionTiles
                subscriptions={sampleSubscriptions}
                maxVisible={3}
                size={48}
                onTileClick={(sub) => console.log('Clicked:', sub.service.name)}
              />
            </div>
            
            <div className="text-xs text-muted-foreground space-y-1">
              <p>• 5 total subscriptions</p>
              <p>• Shows 3 tiles + counter</p>
              <p>• 48px tile size</p>
            </div>
          </div>

          {/* Example 2: Compact View */}
          <div className="bg-card border border-border rounded-2xl p-8 space-y-6">
            <div>
              <h2 className="text-xl font-semibold mb-2">Compact View</h2>
              <p className="text-sm text-muted-foreground">
                Smaller tiles with reduced spacing for mobile
              </p>
            </div>
            
            <div className="flex items-center justify-center min-h-[120px] bg-accent/30 rounded-xl">
              <StackedSubscriptionTiles
                subscriptions={sampleSubscriptions}
                maxVisible={3}
                size={32}
                compact={true}
                onTileClick={(sub) => console.log('Clicked:', sub.service.name)}
              />
            </div>
            
            <div className="text-xs text-muted-foreground space-y-1">
              <p>• Compact spacing enabled</p>
              <p>• 32px tile size</p>
              <p>• Ideal for mobile devices</p>
            </div>
          </div>

          {/* Example 3: Few Subscriptions */}
          <div className="bg-card border border-border rounded-2xl p-8 space-y-6">
            <div>
              <h2 className="text-xl font-semibold mb-2">Few Subscriptions</h2>
              <p className="text-sm text-muted-foreground">
                Display when only 1-2 subscriptions exist
              </p>
            </div>
            
            <div className="flex items-center justify-center min-h-[120px] bg-accent/30 rounded-xl">
              <StackedSubscriptionTiles
                subscriptions={sampleSubscriptions.slice(0, 2)}
                maxVisible={3}
                size={48}
                onTileClick={(sub) => console.log('Clicked:', sub.service.name)}
              />
            </div>
            
            <div className="text-xs text-muted-foreground space-y-1">
              <p>• 2 subscriptions</p>
              <p>• No overflow counter</p>
              <p>• Clean, minimal display</p>
            </div>
          </div>

          {/* Example 4: Status Indicators */}
          <div className="bg-card border border-border rounded-2xl p-8 space-y-6">
            <div>
              <h2 className="text-xl font-semibold mb-2">With Status Badges</h2>
              <p className="text-sm text-muted-foreground">
                Paused and canceled subscription indicators
              </p>
            </div>
            
            <div className="flex items-center justify-center min-h-[120px] bg-accent/30 rounded-xl">
              <StackedSubscriptionTiles
                subscriptions={[sampleSubscriptions[0], sampleSubscriptions[3], sampleSubscriptions[4]]}
                maxVisible={3}
                size={48}
                onTileClick={(sub) => console.log('Clicked:', sub.service.name)}
              />
            </div>
            
            <div className="text-xs text-muted-foreground space-y-1">
              <p>• Yellow badge = Paused</p>
              <p>• Red badge = Canceled</p>
              <p>• Visual status indicators</p>
            </div>
          </div>
        </div>

        {/* Detail Card Example */}
        <div className="bg-card border border-border rounded-2xl p-8 space-y-6">
          <div>
            <h2 className="text-xl font-semibold mb-2">Detail Card on Hover</h2>
            <p className="text-sm text-muted-foreground">
              Hover over the calendar cell to see subscription details
            </p>
          </div>
          
          <div className="flex items-center justify-center min-h-[400px] bg-accent/30 rounded-xl relative">
            <div 
              className="relative"
              onMouseEnter={() => setShowDetails(true)}
              onMouseLeave={() => setShowDetails(false)}
            >
              <div className="bg-card border-2 border-primary rounded-xl p-6 cursor-pointer hover:shadow-lg transition-shadow">
                <div className="text-sm font-medium text-muted-foreground mb-4">January 15</div>
                <StackedSubscriptionTiles
                  subscriptions={sampleSubscriptions.slice(0, 3)}
                  maxVisible={3}
                  size={48}
                />
              </div>
              
              {showDetails && (
                <SubscriptionDetailCard
                  subscriptions={sampleSubscriptions.slice(0, 3)}
                  date="2026-01-15"
                  position="top"
                  onEditSubscription={(sub) => console.log('Edit:', sub.service.name)}
                />
              )}
            </div>
          </div>
          
          <div className="text-xs text-muted-foreground space-y-1">
            <p>• Shows service icon, name, and price</p>
            <p>• Status badges for paused/canceled</p>
            <p>• Next billing date information</p>
            <p>• Edit button on row hover</p>
            <p>• Daily total for multiple subscriptions</p>
          </div>
        </div>

        {/* Size Comparison */}
        <div className="bg-card border border-border rounded-2xl p-8 space-y-6">
          <div>
            <h2 className="text-xl font-semibold mb-2">Responsive Sizes</h2>
            <p className="text-sm text-muted-foreground">
              Different tile sizes for various screen sizes
            </p>
          </div>
          
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: 'Mobile', size: 28, screen: '< 640px' },
              { label: 'Tablet', size: 36, screen: '640-768px' },
              { label: 'Desktop', size: 44, screen: '> 768px' }
            ].map((config) => (
              <div key={config.label} className="text-center space-y-4">
                <div className="text-sm font-medium">{config.label}</div>
                <div className="flex items-center justify-center min-h-[100px] bg-accent/30 rounded-xl">
                  <StackedSubscriptionTiles
                    subscriptions={sampleSubscriptions.slice(0, 3)}
                    maxVisible={3}
                    size={config.size}
                    compact={config.size < 36}
                  />
                </div>
                <div className="text-xs text-muted-foreground space-y-1">
                  <p>{config.size}px tiles</p>
                  <p>{config.screen}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Features List */}
        <div className="bg-card border border-border rounded-2xl p-8">
          <h2 className="text-xl font-semibold mb-6">Key Features</h2>
          <div className="grid md:grid-cols-2 gap-6">
            {[
              {
                title: 'Stacked Layout',
                description: 'Icons overlap elegantly with configurable spacing'
              },
              {
                title: 'Hover Animations',
                description: 'Tiles spread out and lift on hover for better visibility'
              },
              {
                title: 'Status Indicators',
                description: 'Visual badges show paused and canceled subscriptions'
              },
              {
                title: 'Detail Cards',
                description: 'Rich information cards appear on hover with smooth animations'
              },
              {
                title: 'Responsive Design',
                description: 'Automatically adapts to mobile, tablet, and desktop screens'
              },
              {
                title: 'Accessibility',
                description: 'Supports keyboard navigation and reduced motion preferences'
              }
            ].map((feature) => (
              <motion.div
                key={feature.title}
                whileHover={{ scale: 1.02 }}
                className="space-y-2 p-4 rounded-lg bg-accent/30"
              >
                <h3 className="font-medium">{feature.title}</h3>
                <p className="text-sm text-muted-foreground">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Code Example */}
        <div className="bg-card border border-border rounded-2xl p-8 space-y-6">
          <div>
            <h2 className="text-xl font-semibold mb-2">Usage Example</h2>
            <p className="text-sm text-muted-foreground">
              Simple code to integrate stacked tiles
            </p>
          </div>
          
          <pre className="bg-accent/50 rounded-lg p-4 overflow-x-auto text-sm">
            <code>{`import StackedSubscriptionTiles from '@/components/StackedSubscriptionTiles'

<StackedSubscriptionTiles
  subscriptions={daySubscriptions}
  maxVisible={3}
  size={44}
  compact={false}
  onTileClick={(subscription) => {
    console.log('Clicked:', subscription.service.name)
  }}
/>`}</code>
          </pre>
        </div>
      </div>
    </div>
  )
}
