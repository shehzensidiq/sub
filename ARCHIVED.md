# ARCHIVED SUBSCRIPTIONS DOCUMENTATION

**Last Updated:** January 29, 2026  
**Project:** Subscription Manager  
**Purpose:** Complete documentation of the Archived Subscriptions feature

---

## TABLE OF CONTENTS

1. [Overview](#overview)
2. [Purpose & Use Case](#purpose--use-case)
3. [Navigation & Access](#navigation--access)
4. [Main View Layout](#main-view-layout)
5. [Data Table Structure](#data-table-structure)
6. [Action Buttons & Interactions](#action-buttons--interactions)
7. [Archived Subscription Modal](#archived-subscription-modal)
8. [Delete Functionality](#delete-functionality)
9. [State Management](#state-management)
10. [Styling & Animations](#styling--animations)
11. [Code Implementation](#code-implementation)

---

## OVERVIEW

The Archived Subscriptions view provides users with a dedicated interface to manage their cancelled subscriptions. This view acts as a historical record, allowing users to review past subscription details, see total spending history, and permanently delete subscriptions when needed.

### Key Features

- **Historical Record**: View all cancelled subscriptions in one place
- **Detailed Information**: Access comprehensive subscription history including total spent
- **Bulk Operations**: Select multiple subscriptions for batch deletion
- **Payment History**: View all payments made during the subscription's lifetime
- **Permanent Deletion**: Remove subscriptions completely from the system
- **Responsive Design**: Works on both desktop and mobile devices

---

## PURPOSE & USE CASE

### Why Archived View Exists

1. **Data Retention**: Cancelled subscriptions aren't deleted immediately; they're archived for reference
2. **Financial Tracking**: Users can see total spending history on cancelled services
3. **Audit Trail**: Maintains a record of past subscription decisions
4. **Clean Dashboard**: Keeps cancelled items separate from active subscriptions
5. **Selective Cleanup**: Users can delete archived subscriptions when no longer needed

### When Subscriptions Appear Here

Subscriptions appear in the Archived view when:
- User cancels an active subscription
- Subscription status is set to `'canceled'`
- The `cancelEffectiveDate` or `canceledAt` timestamp is recorded

---

## NAVIGATION & ACCESS

### Sidebar Navigation

**Location:** Left sidebar in the dashboard

**Navigation Item:**
```
┌─────────────────────────────┐
│  📦 Archived                │
│  Cancelled subscriptions    │
└─────────────────────────────┘
```

### Navigation Button Styling

```jsx
<button
  onClick={() => handleNavigation('archived')}
  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-all duration-200 ${
    activeView === 'archived'
      ? 'bg-primary text-primary-foreground shadow-sm'  // Active state
      : 'text-muted-foreground hover:text-foreground hover:bg-muted'  // Inactive state
  }`}
>
  <Archive size={20} />
  <div className="flex-1 min-w-0">
    <div className="font-medium">Archived</div>
    <div className="text-xs opacity-70">Cancelled subscriptions</div>
  </div>
</button>
```

### Visual States

| State | Background | Text Color | Icon |
|-------|------------|------------|------|
| **Active** | `bg-primary` | `text-primary-foreground` | Archive (20px) |
| **Inactive** | Transparent | `text-muted-foreground` | Archive (20px) |
| **Hover** | `bg-muted` | `text-foreground` | Archive (20px) |

---

## MAIN VIEW LAYOUT

### Header Section

When the Archived view is active, it displays:

```
┌─────────────────────────────────────────────────────────────┐
│  📦  Archived Subscriptions                   [Delete (n)]  │
│      Cancelled subscriptions                                │
└─────────────────────────────────────────────────────────────┘
```

**Components:**
1. **Archive Icon**: Large 32px Archive icon in muted color
2. **Title**: "Archived Subscriptions" in bold 2xl font
3. **Subtitle**: "Cancelled subscriptions" in muted text
4. **Bulk Delete Button**: Appears when subscriptions are selected (conditional)

### Header Implementation

```jsx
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
```

### Empty State

When no cancelled subscriptions exist:

```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│                         📦                                  │
│                                                             │
│              No Archived Subscriptions                      │
│       Cancelled subscriptions will appear here.             │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

**Styling:**
- Background: `bg-muted/30`
- Icon: Archive icon (48px) in muted color
- Title: 21px semi-bold
- Description: Muted foreground color

---

## DATA TABLE STRUCTURE

### Table Layout

The archived subscriptions are displayed in a responsive table format:

```
┌────┬──────────────┬───────────┬─────────┬──────────────┬───────────┬──────────────┬─────────┐
│ ☐  │ Service      │ Category  │ Cost    │ Billing Cycle│ Started   │ Cancelled On │ Actions │
├────┼──────────────┼───────────┼─────────┼──────────────┼───────────┼──────────────┼─────────┤
│ ☐  │ 🎵 Spotify   │ Music     │ $9.99   │ monthly      │ Jan 1,2024│ Dec 15, 2025 │ 🗑️      │
│ ☐  │ 📺 Netflix   │ Streaming │ $15.99  │ monthly      │ Mar 5,2023│ Nov 30, 2025 │ 🗑️      │
│ ☐  │ 💪 Gym Plus  │ Fitness   │ $29.99  │ monthly      │ Jun 1,2024│ Jan 15, 2026 │ 🗑️      │
└────┴──────────────┴───────────┴─────────┴──────────────┴───────────┴──────────────┴─────────┘
```

### Table Columns

| Column | Description | Width | Alignment |
|--------|-------------|-------|-----------|
| **Checkbox** | Selection checkbox | Auto | Center |
| **Service** | Service icon + name | Flexible | Left |
| **Category** | Service category | Auto | Left |
| **Cost** | Subscription cost amount | Auto | Left |
| **Billing Cycle** | weekly/monthly/quarterly/yearly | Auto | Left |
| **Started** | Subscription start date | Auto | Left |
| **Cancelled On** | Cancellation effective date | Auto | Left |
| **Actions** | Delete button | Auto | Center |

### Table Header

```jsx
<thead className="bg-muted/50 border-b border-border">
  <tr>
    <th className="px-4 py-4 text-center">
      <input type="checkbox" ... />  {/* Select All */}
    </th>
    <th className="px-6 py-4 text-left text-sm font-semibold text-foreground">Service</th>
    <th className="px-6 py-4 text-left text-sm font-semibold text-foreground">Category</th>
    <th className="px-6 py-4 text-left text-sm font-semibold text-foreground">Cost</th>
    <th className="px-6 py-4 text-left text-sm font-semibold text-foreground">Billing Cycle</th>
    <th className="px-6 py-4 text-left text-sm font-semibold text-foreground">Started</th>
    <th className="px-6 py-4 text-left text-sm font-semibold text-foreground">Cancelled On</th>
    <th className="px-6 py-4 text-center text-sm font-semibold text-foreground">Actions</th>
  </tr>
</thead>
```

### Table Row Structure

Each row displays a cancelled subscription with the following data:

```jsx
<motion.tr
  key={subscription._id || index}
  initial={{ opacity: 0, y: 20 }}
  animate={{ opacity: 1, y: 0 }}
  transition={{ delay: index * 0.02 }}
  className="hover:bg-muted/50 transition-colors cursor-pointer"
  onClick={() => handleArchivedSubscriptionClick(subscription)}
>
  {/* Checkbox cell */}
  <td className="px-4 py-4 text-center">
    <input
      type="checkbox"
      checked={selectedSubscriptions.has(subscription._id)}
      onChange={() => toggleSubscriptionSelection(subscription._id)}
      className="w-4 h-4 rounded border-border"
    />
  </td>
  
  {/* Service cell */}
  <td className="px-6 py-4">
    <div className="flex items-center gap-3">
      <ServiceIcon service={subscription.service} size={32} />
      <div className="font-medium">{subscription.service.name}</div>
    </div>
  </td>
  
  {/* Category cell */}
  <td className="px-6 py-4">
    <span className="text-sm capitalize">{subscription.service.category}</span>
  </td>
  
  {/* Cost cell */}
  <td className="px-6 py-4">
    <div className="font-semibold">${cost.toFixed(2)}</div>
  </td>
  
  {/* Billing Cycle cell */}
  <td className="px-6 py-4">
    <span className="text-sm capitalize">{subscription.billingCycle}</span>
  </td>
  
  {/* Started date cell */}
  <td className="px-6 py-4">
    <div className="text-sm">
      {formatBillingDate(subscription.startDate, 'MMM d, yyyy')}
    </div>
  </td>
  
  {/* Cancelled date cell */}
  <td className="px-6 py-4">
    <div className="text-sm">
      {formatBillingDate(subscription.cancelEffectiveDate, 'MMM d, yyyy')}
    </div>
  </td>
  
  {/* Actions cell */}
  <td className="px-6 py-4">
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
  </td>
</motion.tr>
```

### Row Interactions

| Action | Behavior |
|--------|----------|
| **Row Click** | Opens the Archived Subscription Modal with detailed info |
| **Checkbox Click** | Toggles selection for bulk operations (stops propagation) |
| **Delete Button Click** | Opens Delete Confirmation Modal (stops propagation) |
| **Row Hover** | Background changes to `bg-muted/50` |

---

## ACTION BUTTONS & INTERACTIONS

### 1. Select All Checkbox

**Location:** Table header, first column

**Behavior:**
- When clicked: Toggles between selecting all / deselecting all
- Visual: Checked when all subscriptions are selected

```jsx
<input
  type="checkbox"
  checked={selectedSubscriptions.size === canceledSubs.length && canceledSubs.length > 0}
  onChange={() => toggleSelectAll(canceledSubs)}
  className="w-4 h-4 rounded border-border"
/>
```

### 2. Individual Row Checkbox

**Location:** Each table row, first column

**Behavior:**
- Toggles individual subscription selection
- Adds/removes subscription ID from `selectedSubscriptions` Set
- Does not trigger row click (stopPropagation)

### 3. Bulk Delete Button

**Location:** Header section (conditional)

**Visibility:** Only shows when `selectedSubscriptions.size > 0`

**Styling:**
```
┌─────────────────────────────────┐
│  🗑️ Delete Selected (3)        │
└─────────────────────────────────┘
```

**Properties:**
- Background: `bg-red-600`
- Hover: `bg-red-700`
- Text: White
- Icon: Trash2 (18px)
- Padding: `px-4 py-2`
- Border Radius: `rounded-lg`

### 4. Individual Delete Button

**Location:** Actions column in each row

**Styling:**
```
┌─────┐
│ 🗑️  │
└─────┘
```

**Properties:**
- Text Color: `text-red-500`
- Hover Background: `bg-red-500/10`
- Padding: `p-2`
- Border Radius: `rounded-lg`
- Title tooltip: "Delete subscription permanently"

### 5. Row Click Action

**Behavior:** Opens the Archived Subscription Modal

```jsx
onClick={() => handleArchivedSubscriptionClick(subscription)}
```

---

## ARCHIVED SUBSCRIPTION MODAL

### Overview

A detailed modal that appears when clicking on a cancelled subscription row. Displays comprehensive information about the archived subscription.

**Component:** `ArchivedSubscriptionModal`  
**Location:** `components/ArchivedSubscriptionModal.jsx`

### Modal Structure

```
┌─────────────────────────────────────────────────────────────┐
│  ╳                                                          │
│  🎵 Spotify                                                 │
│  Archived Subscription Details                              │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │  📈 Total Amount Spent                               │   │
│  │  $119.88                                             │   │
│  │  Over 12 billing cycles                              │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  ┌────────────────────┐  ┌────────────────────┐            │
│  │ ⏱️ Duration         │  │ 💰 Cost/Cycle       │            │
│  │ 1 year 2 months    │  │ $9.99               │            │
│  │ 395 days           │  │ monthly             │            │
│  └────────────────────┘  └────────────────────┘            │
│                                                             │
│  ┌────────────────────┐  ┌────────────────────┐            │
│  │ 🏷️ Category         │  │ 💳 Cycles           │            │
│  │ Music              │  │ 12                  │            │
│  │                    │  │ Payments            │            │
│  └────────────────────┘  └────────────────────┘            │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ 📅 Important Dates                                   │   │
│  │ ─────────────────────────────────────────────────── │   │
│  │ Started On                         Jan 15, 2024     │   │
│  │ Cancelled On                       Jan 20, 2026     │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ 💳 Payment History                                   │   │
│  │ ─────────────────────────────────────────────────── │   │
│  │ Jan 15, 2026     completed               $9.99      │   │
│  │ Dec 15, 2025     completed               $9.99      │   │
│  │ Nov 15, 2025     completed               $9.99      │   │
│  │ ...                                                 │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### Modal Sections

#### 1. Header

**Background:** Gradient from `red-500/10` to `orange-500/10`  
**Border:** Bottom border `border-border`

**Contents:**
- Close button (X) - top right
- Service Icon (40px)
- Service Name (xl bold)
- Subtitle: "Archived Subscription Details"

#### 2. Total Amount Spent Card

**Styling:** Gradient background (`green-500/10` to `emerald-500/10`)  
**Border:** `border-green-500/20`

**Contents:**
- TrendingUp icon in green background circle
- Title: "Total Amount Spent"
- Large amount: `$XX.XX` in green color (3xl bold)
- Subtitle: "Over X billing cycle(s)"

**Data Calculation:**
```javascript
// Fetches payment history from API
const response = await fetch(`/api/payments?subscriptionId=${subscription._id}`)

// Calculates total from completed payments
const completedPayments = payments.filter(p => p.status === 'completed')
const totalSpent = completedPayments.reduce((sum, p) => sum + p.amount, 0)
```

#### 3. Info Grid (2x2)

Four stat cards in a 2-column grid:

| Card | Icon | Title | Primary Value | Secondary Value |
|------|------|-------|---------------|-----------------|
| Duration | Clock (blue) | Duration | "1 year 2 months" | "395 days" |
| Cost/Cycle | DollarSign (purple) | Cost/Cycle | "$9.99" | "monthly" |
| Category | Tag (orange) | Category | "Music" | - |
| Cycles | CreditCard (cyan) | Cycles | "12" | "Payments" |

**Styling:** `bg-muted/50 rounded-lg p-3`

#### 4. Important Dates Section

**Styling:** `border border-border rounded-lg p-4`

**Contents:**
| Date Type | Alignment | Color |
|-----------|-----------|-------|
| Started On | Left label, right value | Normal text |
| Cancelled On | Left label, right value | `text-red-600 dark:text-red-400` |

**Date Format:** `MMM d, yyyy` (e.g., "Jan 15, 2026")

#### 5. Payment History Section

**Visibility:** Only shows if `paymentHistory.length > 0`

**Styling:** `border border-border rounded-lg p-4`  
**Max Height:** `max-h-48` with overflow scroll

**Each Payment Entry:**
```jsx
<div className="flex justify-between items-center py-1.5 px-2.5 bg-muted/30 rounded">
  <div>
    <p className="text-xs font-medium">Jan 15, 2026</p>
    <p className="text-[10px] text-muted-foreground capitalize">completed</p>
  </div>
  <p className="text-xs font-semibold text-green-600">$9.99</p>
</div>
```

**Payment Status Coloring:**
- `completed`: Green (`text-green-600 dark:text-green-400`)
- Other statuses: Muted (`text-muted-foreground`)

### Modal Props

```typescript
interface ArchivedSubscriptionModalProps {
  isOpen: boolean;           // Controls modal visibility
  onClose: () => void;       // Close handler
  subscription: {            // Subscription data
    _id: string;
    service: {
      name: string;
      icon: string;
      category: string;
    };
    cost: number | { amount: number };
    billingCycle: string;
    startDate: string;
    cancelEffectiveDate?: string;
    canceledAt?: string;
  };
}
```

### Modal Animations

**Entrance:**
```javascript
initial={{ scale: 0.9, opacity: 0, y: 20 }}
animate={{ scale: 1, opacity: 1, y: 0 }}
```

**Exit:**
```javascript
exit={{ scale: 0.9, opacity: 0, y: 20 }}
```

**Section Stagger:**
- Total Spent: delay 0.1s
- Duration: delay 0.2s
- Cost/Cycle: delay 0.25s
- Category: delay 0.3s
- Cycles: delay 0.35s
- Dates: delay 0.4s
- Payment History: delay 0.5s

---

## DELETE FUNCTIONALITY

### Single Delete

#### Trigger
Delete button click in table row actions column

#### Flow
1. User clicks delete button (🗑️)
2. `handleDeleteConfirmation(subscription)` called
3. Sets `subscriptionToDelete` state
4. Opens `DeleteConfirmationModal`
5. User confirms or cancels
6. If confirmed: `confirmDelete()` executes deletion

### Delete Confirmation Modal

```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│  Delete Subscription                                        │
│                                                             │
│  Are you sure you want to permanently delete               │
│  **Spotify**?                                               │
│  This action cannot be undone. All data including          │
│  payment history will be permanently removed.               │
│                                                             │
│                          [Cancel]  [Delete Permanently]     │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

**Properties:**
- Title: "Delete Subscription" in `text-red-600`
- Cancel Button: `bg-secondary` with hover state
- Delete Button: `bg-red-600` with `hover:bg-red-700`

### Bulk Delete

#### Trigger
Bulk delete button in header (when selections exist)

#### Flow
1. User selects multiple subscriptions via checkboxes
2. "Delete Selected (n)" button appears
3. User clicks bulk delete button
4. Opens `BulkDeleteConfirmationModal`
5. User confirms or cancels
6. If confirmed: All selected subscriptions deleted via `Promise.all`

### Bulk Delete Confirmation Modal

```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│  Delete Multiple Subscriptions                              │
│                                                             │
│  Are you sure you want to permanently delete               │
│  **3 subscriptions**?                                       │
│  This action cannot be undone. All data including          │
│  payment history will be permanently removed.               │
│                                                             │
│                          [Cancel]  [Delete 3 Subscriptions] │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### API Delete Endpoint

**Method:** `DELETE`  
**Endpoint:** `/api/subscriptions/{subscriptionId}`

```javascript
const deleteSubscription = async (subscriptionId) => {
  const response = await fetch(`/api/subscriptions/${subscriptionId}`, {
    method: 'DELETE',
    credentials: 'include'
  })
  
  const data = await response.json()
  
  if (data.success) {
    showToast('Subscription permanently deleted', 'success')
    await fetchSubscriptions() // Refresh list
  }
}
```

---

## STATE MANAGEMENT

### Related State Variables

```javascript
// Modal states
const [archivedModalOpen, setArchivedModalOpen] = useState(false)
const [selectedArchivedSubscription, setSelectedArchivedSubscription] = useState(null)

// Delete confirmation states
const [deleteConfirmationOpen, setDeleteConfirmationOpen] = useState(false)
const [subscriptionToDelete, setSubscriptionToDelete] = useState(null)
const [bulkDeleteConfirmationOpen, setBulkDeleteConfirmationOpen] = useState(false)

// Selection state
const [selectedSubscriptions, setSelectedSubscriptions] = useState(new Set())
```

### Key Functions

#### toggleSubscriptionSelection
```javascript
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
```

#### toggleSelectAll
```javascript
const toggleSelectAll = useCallback((canceledSubs) => {
  if (selectedSubscriptions.size === canceledSubs.length) {
    setSelectedSubscriptions(new Set())
  } else {
    setSelectedSubscriptions(new Set(canceledSubs.map(sub => sub._id)))
  }
}, [selectedSubscriptions])
```

#### handleArchivedSubscriptionClick
```javascript
const handleArchivedSubscriptionClick = useCallback((subscription) => {
  setSelectedArchivedSubscription(subscription)
  setArchivedModalOpen(true)
}, [])
```

---

## STYLING & ANIMATIONS

### Table Container

```jsx
<motion.div
  initial={{ opacity: 0 }}
  animate={{ opacity: 1 }}
  className="bg-card border border-border rounded-xl overflow-hidden"
>
  <div className="overflow-x-auto">
    <table className="w-full">
      ...
    </table>
  </div>
</motion.div>
```

### Row Animation

**Each row has staggered entrance:**
```javascript
initial={{ opacity: 0, y: 20 }}
animate={{ opacity: 1, y: 0 }}
transition={{ delay: index * 0.02 }}
```

- Row 0: 0ms delay
- Row 1: 20ms delay
- Row 2: 40ms delay
- ...and so on

### Modal Backdrop

```jsx
<div 
  className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
  onClick={onClose}
>
```

### Color Palette

| Element | Light Mode | Dark Mode |
|---------|------------|-----------|
| Table Header BG | `bg-muted/50` | `bg-muted/50` |
| Row Hover | `bg-muted/50` | `bg-muted/50` |
| Delete Button | `text-red-500` | `text-red-500` |
| Bulk Delete BG | `bg-red-600` | `bg-red-600` |
| Total Spent | `text-green-600` | `text-green-400` |
| Cancelled Date | `text-red-600` | `text-red-400` |

---

## CODE IMPLEMENTATION

### Filtering Cancelled Subscriptions

```javascript
const canceledSubs = subscriptions.filter(sub => sub.status === 'canceled')
```

### Cost Extraction

```javascript
const cost = typeof subscription.cost === 'object' 
  ? subscription.cost?.amount || 0 
  : typeof subscription.cost === 'number' 
    ? subscription.cost 
    : 0
```

### Date Formatting

```javascript
import { formatBillingDate } from '@/lib/dateUtils'

// Format: 'MMM d, yyyy' (e.g., "Jan 15, 2026")
formatBillingDate(subscription.startDate, 'MMM d, yyyy')
formatBillingDate(subscription.cancelEffectiveDate, 'MMM d, yyyy')
```

### Duration Calculation

```javascript
import { calculateSubscriptionDuration } from '@/lib/dateUtils'

const duration = calculateSubscriptionDuration(
  subscription.startDate, 
  subscription.cancelEffectiveDate || subscription.canceledAt || new Date()
)

// Returns: { duration: "1 year 2 months", days: 395 }
```

### ServiceIcon Component

```javascript
import { ServiceIcon } from './StackedSubscriptionTiles'

// Usage in table
<ServiceIcon service={subscription.service} size={32} />

// Usage in modal
<ServiceIcon service={subscription.service} size={40} />
```

**ServiceIcon Behavior:**
- Displays icon from URL if available
- Falls back to colored circle with first letter
- Generates consistent color from service name

---

## ACCESSIBILITY

### Keyboard Navigation

- Tab: Navigate between interactive elements
- Enter/Space: Activate buttons and checkboxes
- Escape: Close modals

### ARIA Attributes

- Table uses semantic HTML (`<table>`, `<thead>`, `<tbody>`, `<tr>`, `<th>`, `<td>`)
- Buttons have `title` attributes for tooltips
- Modals trap focus and have close functionality

### Screen Reader Support

- Modal titles announce on open
- Status messages via toast notifications
- Checkbox states properly communicated

---

## SUMMARY

The Archived Subscriptions view provides a comprehensive interface for managing cancelled subscriptions with:

1. **Table View**: Organized display of all cancelled subscriptions with key information
2. **Selection System**: Individual and bulk selection via checkboxes
3. **Detail Modal**: Comprehensive view of subscription history and spending
4. **Delete Operations**: Single and bulk deletion with confirmation dialogs
5. **Animations**: Smooth transitions for better UX
6. **Responsive Design**: Works across all device sizes

### Key Components

| Component | Purpose |
|-----------|---------|
| Archived View (inline) | Main table display in dashboard |
| `ArchivedSubscriptionModal` | Detailed subscription information |
| `DeleteConfirmationModal` | Single delete confirmation |
| `BulkDeleteConfirmationModal` | Bulk delete confirmation |
| `ServiceIcon` | Service logo/icon display |

### Data Flow

```
User clicks "Archived" in sidebar
         ↓
Dashboard filters subscriptions (status === 'canceled')
         ↓
Table renders with cancelled subscriptions
         ↓
User clicks row → Opens ArchivedSubscriptionModal
         ↓
Modal fetches payment history from API
         ↓
Displays comprehensive subscription details
```

---

**Last Updated:** January 29, 2026  
**Maintained By:** Development Team  
**Version:** 1.0.0
