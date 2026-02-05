# Stacked Subscription Tiles Design

## Overview
The calendar now displays subscriptions as beautiful stacked tiles with a modern, minimal design that emphasizes usability and visual appeal.

## Key Features

### 1. **Stacked/Overlapping Layout**
- Multiple subscription icons appear one on top of another within a single date cell
- Icons are offset horizontally to create a stacked effect
- Dynamic spacing adjusts based on screen size (compact on mobile)
- Smooth spread animation on hover for better visibility

### 2. **Visual Design**
- **Rounded corners**: All tiles have circular shape (rounded-full)
- **Soft shadows**: Multi-layered shadows create depth
  - Default: `0 4px 12px rgba(0, 0, 0, 0.15), 0 1px 4px rgba(0, 0, 0, 0.1)`
  - Hover: `0 8px 24px rgba(0, 0, 0, 0.2), 0 2px 8px rgba(0, 0, 0, 0.1)`
- **Minimal spacing**: Tiles overlap by 25-30% for compact display
- **Border**: 2px white border around each tile for separation

### 3. **Interactive Features**

#### Hover Interactions
- Tiles spread out more (1.4x spacing) on hover
- Individual tiles scale up (1.15x) when hovered
- Tiles lift up slightly (y: -4px to -6px)
- Z-index increases on individual tile hover

#### Detail Card
- Beautiful detail card appears above the calendar cell on hover
- Shows comprehensive subscription information:
  - Service icon (32px)
  - Service name with status badges
  - Price and billing cycle
  - Next billing date
  - Edit button (appears on row hover)
  - Total for the day (when multiple subscriptions)
- Smooth spring animations
- Arrow pointer for visual connection

### 4. **Status Indicators**
- **Paused**: Yellow badge with pause icon
- **Canceled**: Red badge with X icon
- Badges appear on top-right corner of tile
- Status affects tile appearance (grayscale, opacity)

### 5. **Responsive Design**
- Mobile (< 640px): 28px tiles, more compact spacing
- Tablet (640-768px): 36px tiles
- Desktop (> 768px): 44px tiles
- Adaptive max visible tiles (3 by default)

### 6. **Counter Badge**
- Shows "+N" for overflow subscriptions
- Appears after the last visible tile
- Smaller size (70% of tile size)
- Primary color background

## Component Architecture

### `StackedSubscriptionTiles.jsx`
Main component file containing:

1. **ServiceIcon**: Displays subscription service icons
   - Handles icon loading from CDN
   - Fallback to colored initials
   - Paused/canceled states

2. **StackedSubscriptionTiles**: Main stacking component
   - Props:
     - `subscriptions`: Array of subscription objects
     - `maxVisible`: Max number of visible tiles (default: 3)
     - `size`: Tile size in pixels (default: 40)
     - `compact`: Enable compact mode (default: false)
     - `onTileClick`: Callback for tile clicks

3. **SubscriptionDetailCard**: Detail hover card
   - Props:
     - `subscriptions`: Array of subscriptions to display
     - `date`: Date for the card header
     - `position`: Card position ('top', 'bottom', 'left', 'right')
     - `onEditSubscription`: Edit callback

### Integration in `dashboard/page.js`
- CalendarCell component updated to use StackedSubscriptionTiles
- Removed old vertical icon layout
- Enhanced hover state management
- Better responsive handling

## CSS Enhancements (`globals.css`)

```css
.subscription-tile {
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.subscription-tile-wrapper {
  /* Circular tiles with gradients */
  /* Smooth transitions for all properties */
}

.subscription-tile-wrapper::before {
  /* Subtle highlight gradient on hover */
}
```

## Animation Details

### Tile Entrance
- Scale from 0.5 to 1.0
- Fade from 0 to 1
- Staggered delay (0.05s between tiles)

### Hover State
- Scale individual tile to 1.15
- Lift tile by 6px
- Increase shadow intensity
- Spread tiles by 1.4x spacing

### Detail Card
- Spring animation (stiffness: 400, damping: 30)
- Fade in with scale (0.95 to 1.0)
- Vertical offset animation

## Usage Example

```jsx
<StackedSubscriptionTiles
  subscriptions={daySubscriptions}
  maxVisible={3}
  size={44}
  compact={false}
  onTileClick={(subscription) => {
    console.log('Clicked:', subscription.service.name)
  }}
/>
```

## Benefits

1. **Visual Clarity**: Easy to see multiple subscriptions at a glance
2. **Space Efficiency**: Overlapping design saves calendar space
3. **Modern Aesthetics**: Rounded tiles with shadows create premium feel
4. **Interactive**: Smooth animations provide engaging user experience
5. **Informative**: Hover details show all necessary information
6. **Accessible**: Clear status indicators and readable text

## Future Enhancements

- Drag and drop to reorder tiles
- Color coding by category
- Quick actions on tile hover (pause, cancel)
- Touch gestures for mobile (swipe to see more)
- Animation presets (fade, slide, bounce)
- Customizable tile shapes (square, rounded square, circle)
