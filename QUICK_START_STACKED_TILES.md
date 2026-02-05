# Quick Start Guide: Stacked Subscription Tiles

## 🎨 What You Get

Your subscription manager now features a beautiful, modern calendar with **stacked subscription tiles**:

- **Overlapping circular icons** that stack elegantly within each date cell
- **Smooth hover animations** that spread tiles apart for better visibility
- **Detailed info cards** showing subscription details on hover
- **Status indicators** (paused, canceled) as small badges on tiles
- **Responsive design** that adapts to mobile, tablet, and desktop

## 🚀 Usage

The new design is automatically integrated into your dashboard. Simply:

1. Navigate to the Dashboard
2. Look at your calendar - subscriptions now appear as stacked circular tiles
3. Hover over any date with subscriptions to see details
4. Click on individual tiles or the cell to interact

## 📱 Responsive Behavior

### Mobile (< 640px)
- Tiles: 28px
- Max visible: 3 tiles
- Compact spacing

### Tablet (640-768px)
- Tiles: 36px
- Max visible: 3 tiles
- Standard spacing

### Desktop (> 768px)
- Tiles: 44px
- Max visible: 3 tiles
- Comfortable spacing

## 🎯 Key Features

### 1. Stacked Layout
```
[🎵] [📺] [☁️] +2
  ↑    ↑    ↑   ↑
 Tile Tile Tile Counter
```

### 2. Hover Interaction
- Tiles spread out (1.4x spacing)
- Individual tiles lift and scale
- Detail card appears above the cell

### 3. Status Badges
- **Yellow badge** with pause icon = Paused
- **Red badge** with X = Canceled
- Badges appear on top-right of tile

### 4. Detail Card Shows
- Service icon (32px)
- Service name
- Price per billing cycle
- Status badges
- Next billing date
- Edit button (on row hover)
- Daily total (for multiple subscriptions)

## 🎨 Customization Options

### Change Max Visible Tiles
In [dashboard/page.js](app/dashboard/page.js#L195), modify:
```jsx
<StackedSubscriptionTiles
  maxVisible={3}  // Change this number
  ...
/>
```

### Adjust Tile Size
Sizes are automatically responsive, but you can override in the component:
```jsx
<StackedSubscriptionTiles
  size={50}  // Custom size in pixels
  ...
/>
```

### Enable/Disable Compact Mode
```jsx
<StackedSubscriptionTiles
  compact={true}  // Force compact spacing
  ...
/>
```

## 🔧 Component API

### StackedSubscriptionTiles Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `subscriptions` | Array | `[]` | Array of subscription objects |
| `maxVisible` | Number | `3` | Max tiles to show before counter |
| `size` | Number | `40` | Tile size in pixels |
| `compact` | Boolean | `false` | Enable compact spacing |
| `onTileClick` | Function | `undefined` | Callback when tile is clicked |

### SubscriptionDetailCard Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `subscriptions` | Array | `[]` | Subscriptions to display |
| `date` | String | - | Date for card header |
| `position` | String | `'top'` | Card position: 'top', 'bottom', 'left', 'right' |
| `onEditSubscription` | Function | `undefined` | Edit callback |

## 🎭 Animation Details

### Tile Entrance
- Duration: 300ms
- Spring physics (stiffness: 300, damping: 25)
- Staggered by 50ms per tile

### Hover State
- Duration: 200ms
- Individual tile scale: 1.15
- Lift: -6px
- Spread multiplier: 1.4x

### Detail Card
- Duration: 200ms
- Spring physics (stiffness: 400, damping: 30)
- Fade + scale animation

## 🌈 Styling

All styles are in:
- Main: [globals.css](app/globals.css)
- Enhanced: [calendar-stacked-tiles.css](app/calendar-stacked-tiles.css)

Key CSS classes:
- `.subscription-tile` - Individual tile wrapper
- `.subscription-tile-wrapper` - Tile with styling
- `.calendar-cell` - Date cell container

## 🐛 Troubleshooting

### Tiles not appearing
- Check console for errors
- Verify subscriptions have `service.icon` property
- Ensure date matching is working

### Hover card not showing
- Check z-index of parent containers
- Verify `showHover` state is toggling
- Check for CSS overflow: hidden on parents

### Performance issues
- Reduce `maxVisible` count
- Disable animations with `prefers-reduced-motion`
- Check for memory leaks in useEffect

## 📚 Files Modified

1. **New Components**
   - [components/StackedSubscriptionTiles.jsx](components/StackedSubscriptionTiles.jsx)

2. **Updated Files**
   - [app/dashboard/page.js](app/dashboard/page.js) - Integrated component
   - [app/globals.css](app/globals.css) - Added tile styles
   - [app/layout.js](app/layout.js) - Imported new CSS

3. **New CSS**
   - [app/calendar-stacked-tiles.css](app/calendar-stacked-tiles.css)

4. **Documentation**
   - [STACKED_TILES_DESIGN.md](STACKED_TILES_DESIGN.md)
   - This file!

## 🎉 What's Next

Consider these enhancements:
- Drag and drop to reorder tiles
- Color coding by subscription category
- Quick actions on tile hover (pause, cancel)
- Touch gestures for mobile
- Customizable tile shapes
- Animation presets

## 💡 Tips

1. **Performance**: For many subscriptions, keep `maxVisible` at 3-4
2. **Mobile**: Test touch interactions thoroughly
3. **Accessibility**: Maintain keyboard navigation support
4. **Dark Mode**: All styles support dark mode automatically
5. **Print**: Styles include print optimization

---

**Enjoy your beautiful new calendar! 🎨✨**

For questions or issues, refer to [STACKED_TILES_DESIGN.md](STACKED_TILES_DESIGN.md) for detailed architecture information.
